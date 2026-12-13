#include <metal_stdlib>
using namespace metal;

// ---------------------------------------------------------------------------
// Shared Uniforms & Hardware-Accelerated Noise LUT Helpers
// (Three.js world space: X=East, Y=Up, Z=South, metres)
// ---------------------------------------------------------------------------
struct FrameUniforms {
    float4x4 viewProj;
    float4x4 shadowViewProj;
    float4 cameraPos;      // xyz = eye pos (m), w = time (sec)
    float4 sunDir;         // xyz = normalized direction TO sun, w = mood (0=day,1=eve,2=night,3=cloud)
    float4 sunColor;       // rgb * intensity
    float4 fillDir;        // xyz = normalized direction TO fill light
    float4 fillColor;      // rgb * intensity
    float4 bounceDir;      // xyz = normalized direction TO bounce light
    float4 bounceColor;    // rgb * intensity
    float4 ambientColor;   // rgb = YardAmbient(mood)
    float4 fogColor;       // rgb = inscattering, w = density
    float4 fogParams;      // x = startDistance, y = heightFalloff, z = maxOpacity, w = hasValley (0 or 1)
    float4 dirFogColor;    // rgb = directional inscattering, w = shadowBias
    float4 skyZenith;      // rgb
    float4 skyHorizon;     // rgb
    float4 waterParams;    // reserved
    float4 waterAxis;      // reserved
    float4 localLights[28];// xyz = pos (m), w = intensity
    int localLightCount;
    int _pad0;
    int _pad1;
    int _pad2;
};

struct BatchUniforms {
    float4 color;       // linear rgb, a = roughness
    float4 params;      // x = metallic, y = age/variation, z = materialKind, w = selected/extra
    float4 waterOrigin; // xy = origin xz, z = cos, w = sin
    float4 waterState;  // x = kind, y = active, z = phase, w = pipe
};

// Compact 64-byte instance transform:
// Bottom row is implicit (0,0,0,1); model[0].w packs uint32 materialIndex via bit-cast!
struct InstanceData {
    float4x4 model;
};

struct TreeCullInput {
    float4x4 model;
    float4 sphere; // xyz = world center, w = radius
};

struct IndirectArgs {
    uint indexCount;
    atomic_uint instanceCount;
    uint indexStart;
    int baseVertex;
    uint baseInstance;
};

struct CullParams {
    float4 planes[6];
    float4 cameraPos;  // xyz = eye, w = lodDistSq
    float4 distParams; // x = maxDistSq, y = totalCount, z = hasFarLOD, w = 0
};

kernel void resetIndirectArgs(device IndirectArgs* args [[buffer(0)]],
                              constant uint2& indexCounts [[buffer(1)]],
                              uint tid [[thread_position_in_grid]]) {
    if (tid > 0) return;
    args[0].indexCount = indexCounts.x;
    atomic_store_explicit(&args[0].instanceCount, 0u, memory_order_relaxed);
    args[0].indexStart = 0;
    args[0].baseVertex = 0;
    args[0].baseInstance = 0;

    args[1].indexCount = indexCounts.y;
    atomic_store_explicit(&args[1].instanceCount, 0u, memory_order_relaxed);
    args[1].indexStart = 0;
    args[1].baseVertex = 0;
    args[1].baseInstance = 0;
}

// GPU Compute Shader: Per-instance exact frustum + distance + 2-tier LOD culling (< 0.05 ms for 60k trees!)
kernel void cullTreeInstances(const device TreeCullInput* inTrees [[buffer(0)]],
                              device InstanceData* nearOut        [[buffer(1)]],
                              device InstanceData* farOut         [[buffer(2)]],
                              device IndirectArgs* indirectArgs   [[buffer(3)]],
                              constant CullParams& p              [[buffer(4)]],
                              uint tid [[thread_position_in_grid]]) {
    if (tid >= uint(p.distParams.y)) return;
    float4 sp = inTrees[tid].sphere;
    float3 d = sp.xyz - p.cameraPos.xyz;
    float dSq = dot(d, d);
    if (dSq > p.distParams.x) return;
    for (int i = 0; i < 6; ++i) {
        if (dot(p.planes[i].xyz, sp.xyz) + p.planes[i].w < -sp.w) return;
    }
    if (p.distParams.z > 0.5 && dSq > p.cameraPos.w) {
        uint idx = atomic_fetch_add_explicit(&indirectArgs[1].instanceCount, 1u, memory_order_relaxed);
        farOut[idx].model = inTrees[tid].model;
    } else {
        uint idx = atomic_fetch_add_explicit(&indirectArgs[0].instanceCount, 1u, memory_order_relaxed);
        nearOut[idx].model = inTrees[tid].model;
    }
}

// GPU Compute Shader: Per-instance frustum + sub-pixel screen-size culling for large equipment/station/district batches
kernel void cullEquipmentInstances(const device TreeCullInput* inInst [[buffer(0)]],
                                   device InstanceData* visOut        [[buffer(1)]],
                                   device IndirectArgs* indirectArgs  [[buffer(2)]],
                                   constant CullParams& p             [[buffer(3)]],
                                   uint tid [[thread_position_in_grid]]) {
    if (tid >= uint(p.distParams.y)) return;
    float4 sp = inInst[tid].sphere;
    float3 d = sp.xyz - p.cameraPos.xyz;
    float dSq = dot(d, d);
    // Screen-size cull: skip sub-pixel micro-details (bolts, nuts, rivets < ~0.5 px)
    if (p.cameraPos.w > 0.0 && (sp.w * sp.w) < (dSq * p.cameraPos.w)) return;
    for (int i = 0; i < 6; ++i) {
        if (dot(p.planes[i].xyz, sp.xyz) + p.planes[i].w < -sp.w) return;
    }
    uint idx = atomic_fetch_add_explicit(&indirectArgs[0].instanceCount, 1u, memory_order_relaxed);
    visOut[idx].model = inInst[tid].model;
}

inline float4x4 unpackAffine(float4x4 raw) {
    return float4x4(float4(raw[0].xyz, 0.0),
                    float4(raw[1].xyz, 0.0),
                    float4(raw[2].xyz, 0.0),
                    float4(raw[3].xyz, 1.0));
}

inline float3 transformNormalTRS(float4x4 m, float3 n) {
    float3 c0 = m[0].xyz;
    float3 c1 = m[1].xyz;
    float3 c2 = m[2].xyz;
    float3 invSq = float3(1.0 / max(dot(c0, c0), 1e-10),
                          1.0 / max(dot(c1, c1), 1e-10),
                          1.0 / max(dot(c2, c2), 1e-10));
    return normalize(c0 * (n.x * invSq.x) + c1 * (n.y * invSq.y) + c2 * (n.z * invSq.z));
}

// Fast 1-fetch LUT noise: R = smooth 2D noise, G = pre-baked 4-octave FBM
// Replaces 16-64 procedural hash ALU ops per sample with 1 hardware bilinear fetch!
inline float lutNoise(texture2d<half> lut, sampler s, float2 p) {
    return float(lut.sample(s, p * (1.0 / 64.0)).r);
}
inline float lutFbm(texture2d<half> lut, sampler s, float2 p) {
    return float(lut.sample(s, p * (1.0 / 16.0)).g);
}
inline float lutNoise3(texture2d<half> lut, sampler s, float3 p) {
    float2 uv = (p.xz + float2(p.y * 17.3, p.y * 31.7)) * (1.0 / 64.0);
    return float(lut.sample(s, uv).r);
}
inline float2 spin2(float2 p) {
    return float2(0.8 * p.x - 0.6 * p.y, 0.6 * p.x + 0.8 * p.y);
}
inline float hash21(float2 p) {
    float3 p3 = fract(float3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}

// ACES Filmic Tone Mapping + Atmospheric Height Fog
inline float3 acesFilm(float3 x) {
    float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

inline float3 applyHeightFog(float3 color, float3 worldPos, constant FrameUniforms& u) {
    if (u.fogParams.w < 0.5) return color;
    float3 toFrag = worldPos - u.cameraPos.xyz;
    float distSq = dot(toFrag, toFrag);
    float startD = u.fogParams.x;
    if (distSq <= startD * startD) return color;
    float dist = sqrt(distSq);
    float effDist = dist - startD;
    float avgH = max(0.0, 0.5 * (worldPos.y + u.cameraPos.y));
    float fogFactor = min(1.0 - exp(-effDist * u.fogColor.w * exp(-u.fogParams.y * avgH)), u.fogParams.z);
    float sunDot = max(0.0, dot(toFrag / dist, u.sunDir.xyz));
    float s2 = sunDot * sunDot;
    float3 inscatter = u.fogColor.rgb + u.dirFogColor.rgb * (s2 * s2 * sunDot);
    return mix(color, inscatter, fogFactor);
}

// Fast 4-tap rotated PCF shadow sampling (2.25x fewer texture fetches than 3x3)
inline float sampleShadow(float3 worldPos, float3 N, constant FrameUniforms& u,
                          depth2d<float> shadowMap, sampler shadowSamp) {
    float4 sc = u.shadowViewProj * float4(worldPos + N * 0.18, 1.0);
    float invW = 1.0 / max(sc.w, 0.0001);
    float2 uv = float2(sc.x * invW * 0.5 + 0.5, 0.5 - sc.y * invW * 0.5);
    float z = sc.z * invW;
    if (uv.x < 0.01 || uv.x > 0.99 || uv.y < 0.01 || uv.y > 0.99 || z <= 0.0 || z >= 1.0) {
        return 1.0;
    }
    float bias = u.dirFogColor.w;
    constexpr float t = 0.75 / 2048.0;
    float lit = shadowMap.sample_compare(shadowSamp, uv + float2(-t, -t * 0.5), z - bias)
              + shadowMap.sample_compare(shadowSamp, uv + float2( t,  t * 0.5), z - bias)
              + shadowMap.sample_compare(shadowSamp, uv + float2(-t * 0.5,  t), z - bias)
              + shadowMap.sample_compare(shadowSamp, uv + float2( t * 0.5, -t), z - bias);
    return lit * 0.25;
}

inline float3 pbrDirectional(float3 N, float3 V, float3 L, float3 lightCol,
                             float3 albedo, float roughness, float metallic) {
    float NdotL = max(dot(N, L), 0.0);
    if (NdotL <= 0.0) return float3(0.0);
    float3 H = normalize(V + L);
    float NdotV = max(dot(N, V), 0.001);
    float NdotH = max(dot(N, H), 0.0);
    float HdotV = max(dot(H, V), 0.0);

    float3 F0 = mix(float3(0.04), albedo, metallic);
    float omH = 1.0 - HdotV;
    float omH2 = omH * omH;
    float3 F = F0 + (1.0 - F0) * (omH2 * omH2 * omH);

    float r = max(roughness, 0.08);
    float a2 = (r * r) * (r * r);
    float denom = NdotH * NdotH * (a2 - 1.0) + 1.0;
    float D = a2 / max(3.14159265 * denom * denom, 0.0001);

    float k = (r + 1.0) * (r + 1.0) * 0.125;
    float G = (NdotV / (NdotV * (1.0 - k) + k)) * (NdotL / (NdotL * (1.0 - k) + k));

    float3 spec = (D * G * F) / max(4.0 * NdotV * NdotL, 0.001);
    float3 kD = (1.0 - F) * (1.0 - metallic);
    return (kD * albedo * 0.31830989 + spec) * lightCol * NdotL;
}

inline float3 evalLighting(float3 worldPos, float3 N, float3 V,
                           float3 albedo, float roughness, float metallic,
                           float shadow, constant FrameUniforms& u) {
    float3 col = pbrDirectional(N, V, u.sunDir.xyz, u.sunColor.rgb, albedo, roughness, metallic) * shadow;
    // Diffuse-dominated fill & bounce lights skip expensive GGX microfacet division
    float fillNL = max(dot(N, u.fillDir.xyz), 0.0);
    float bounceNL = max(dot(N, u.bounceDir.xyz), 0.0);
    col += albedo * ((1.0 - metallic * 0.6) * 0.31830989) * (u.fillColor.rgb * fillNL + u.bounceColor.rgb * bounceNL);

    float hemi = N.y * 0.5 + 0.5;
    float3 skyAmb = mix(u.skyHorizon.rgb * 0.42, u.skyZenith.rgb * 0.65, hemi) * u.ambientColor.rgb;
    float3 groundAmb = u.ambientColor.rgb * float3(0.18, 0.19, 0.17);
    float3 envDiff = mix(groundAmb, skyAmb, hemi);
    float3 R = reflect(-V, N);
    float rHemi = saturate(R.y * 0.5 + 0.5);
    float3 envSpec = mix(u.skyHorizon.rgb * 0.5, u.skyZenith.rgb * 0.9, rHemi) * u.ambientColor.rgb;
    float3 F0 = mix(float3(0.04), albedo, metallic);
    float omV = 1.0 - max(dot(N, V), 0.0);
    float omV2 = omV * omV;
    float3 Fenv = F0 + (max(float3(1.0 - roughness), F0) - F0) * (omV2 * omV2);
    col += (1.0 - metallic) * albedo * envDiff * 0.52 + envSpec * Fenv * (1.0 - roughness * 0.65) * 0.55;

    if (u.localLightCount > 0) {
        for (int i = 0; i < u.localLightCount; ++i) {
            float4 lp = u.localLights[i];
            float3 toL = lp.xyz - worldPos;
            float dSq = dot(toL, toL);
            if (dSq > 275.56) continue; // 16.6^2
            float d = sqrt(dSq);
            float t = saturate(1.0 - d * (1.0 / 16.6));
            float att = (t * t * sqrt(t)) * lp.w;
            float nl = max(dot(N, toL / max(d, 0.001)), 0.0);
            col += albedo * float3(1.0, 0.728, 0.46) * (nl * att * 0.95);
        }
    }
    return col;
}

// ---------------------------------------------------------------------------
// 1. Sky Fullscreen Pass
// ---------------------------------------------------------------------------
struct SkyOut {
    float4 position [[position]];
    float2 ndc;
};

vertex SkyOut skyVertex(uint vid [[vertex_id]]) {
    float2 pos[3] = { float2(-1.0, -1.0), float2(3.0, -1.0), float2(-1.0, 3.0) };
    SkyOut o;
    o.position = float4(pos[vid], 0.99999, 1.0);
    o.ndc = pos[vid];
    return o;
}

fragment float4 skyFragment(SkyOut in [[stage_in]],
                            constant FrameUniforms& u [[buffer(0)]],
                            constant float4x4& invViewProj [[buffer(1)]],
                            texture2d<float> skyPhoto [[texture(0)]],
                            sampler linClamp [[sampler(0)]]) {
    if (u.fogParams.w < 0.5) {
        float t = saturate(in.ndc.y * 0.5 + 0.5);
        return float4(mix(float3(0.68, 0.78, 0.85), float3(0.48, 0.65, 0.79), t), 1.0);
    }
    float4 pNear = invViewProj * float4(in.ndc, 0.0, 1.0);
    float4 pFar  = invViewProj * float4(in.ndc, 1.0, 1.0);
    float3 d = normalize(pFar.xyz / pFar.w - pNear.xyz / pNear.w);

    float up = saturate(d.y);
    float3 grad = mix(u.skyHorizon.rgb, u.skyZenith.rgb, sqrt(up));
    float sunDot = max(0.0, dot(d, u.sunDir.xyz));
    float mood = u.sunDir.w;
    float3 sunHalo = u.sunColor.rgb * (0.04 * pow(sunDot, 12.0) + 0.35 * pow(sunDot, 220.0));
    if (mood > 1.5 && mood < 2.5) {
        sunHalo = float3(0.28, 0.38, 0.65) * (0.08 * pow(sunDot, 36.0) + 0.5 * pow(sunDot, 600.0));
    }

    float uCoord = fract(atan2(d.x, -d.z) * 0.15915494 + 0.34 + u.cameraPos.w * 0.000043);
    float vCoord = acos(clamp(d.y, -1.0, 1.0)) * 0.31830989;
    float3 photo = skyPhoto.sample(linClamp, float2(uCoord, vCoord)).rgb;
    float cloudFade = smoothstep(0.02, 0.20, d.y);
    float3 cloudTint = (mood > 0.5 && mood < 1.5) ? float3(1.15, 0.78, 0.56) :
                       (mood > 1.5 && mood < 2.5) ? float3(0.07, 0.10, 0.18) :
                       (mood > 2.5)               ? float3(0.84, 0.88, 0.93) :
                                                    float3(0.86, 0.91, 0.98);
    float3 skyCol = mix(grad, photo * cloudTint + 0.015 * u.ambientColor.rgb, cloudFade * 0.72) + sunHalo;

    float horizonHaze = pow(1.0 - up, 5.5);
    skyCol = mix(skyCol, u.fogColor.rgb * 1.12 + u.dirFogColor.rgb * pow(sunDot, 4.0) * 0.6, horizonHaze * 0.82);

    return float4(acesFilm(skyCol), 1.0);
}

// ---------------------------------------------------------------------------
// 2. Valley Terrain Shader (LUT-accelerated port of Valley.usf)
// ---------------------------------------------------------------------------
struct TerrainVertex {
    float3 pos [[attribute(0)]];
    float3 normal [[attribute(1)]];
    float4 color [[attribute(2)]];
};

struct TerrainOut {
    float4 position [[position]];
    float3 worldPos;
    float3 normal;
    float4 color;
};

vertex TerrainOut terrainVertex(TerrainVertex in [[stage_in]],
                                constant FrameUniforms& u [[buffer(0)]]) {
    TerrainOut o;
    o.worldPos = in.pos;
    o.normal = in.normal;
    o.color = in.color;
    o.position = u.viewProj * float4(in.pos, 1.0);
    return o;
}

fragment float4 terrainFragment(TerrainOut in [[stage_in]],
                                constant FrameUniforms& u [[buffer(0)]],
                                texture2d<float> sodTex [[texture(0)]],
                                texture2d<float> meadowTex [[texture(1)]],
                                texture2d<float> cragTex [[texture(2)]],
                                texture2d<float> sodNormTex [[texture(3)]],
                                depth2d<float> shadowMap [[texture(4)]],
                                texture2d<half> noiseLUT [[texture(5)]],
                                sampler repSamp [[sampler(0)]],
                                sampler shadowSamp [[sampler(1)]]) {
    float2 uv = in.worldPos.xz;
    float3 site = float3(in.worldPos.x, in.worldPos.z, in.worldPos.y);
    float2 uCoord = uv + site.z * float2(0.76, 0.32);
    float pixel = max(length(dfdx(uCoord)), length(dfdy(uCoord)));

    float large = lutFbm(noiseLUT, repSamp, uCoord * 0.023);
    float broad = lutFbm(noiseLUT, repSamp, spin2(uCoord * 0.098));
    float detail = lutNoise(noiseLUT, repSamp, spin2(uCoord * 0.85)) - 0.5;
    float edge = max(abs(uv.x + 600.0) - 900.0, abs(uv.y) - 600.0);
    float yard = 1.0 - smoothstep(0.0, 2.5, edge);
    float mow = sin(uv.y * 0.596 + 0.25 * sin(uv.x * 0.021)) * 0.021 * yard;

    float3 base = in.color.rgb;
    float dry = saturate((large * 0.57 + broad * 0.43 - 0.5) * 2.7);
    float grass = saturate((base.g - base.r) * 16.0);
    base = mix(base, float3(0.265, 0.216, 0.086), grass * dry * 0.51);

    float3 N = normalize(in.normal);
    float rock = smoothstep(0.17, 0.52, 1.0 - abs(N.y) + 0.28 * (broad - 0.46));
    if (rock > 0.01) {
        float contour = lutFbm(noiseLUT, repSamp, float2(dot(site.xy, float2(0.6, 0.8)) * 0.09, site.z * 0.29 + site.x * 0.037) + large * 3.0);
        base = mix(base, mix(float3(0.09, 0.096, 0.093), float3(0.345, 0.306, 0.251), contour), rock);
    }

    float variation = 0.98 + (large - 0.5) * 0.36 + (broad - 0.5) * 0.38 + detail * 0.22 + mow;
    float detailStrength = 1.0 - smoothstep(0.035, 0.92, pixel);
    float3 ground = base * max(0.42, variation);

    // Distance-gated high-frequency textures (skip close-up sod & normal fetch on far mountains!)
    float3 meadow = meadowTex.sample(repSamp, uCoord * 0.036).rgb;
    float3 textureTone = meadow;
    if (detailStrength > 0.02) {
        float3 sod = sodTex.sample(repSamp, uCoord * 0.27).rgb;
        textureTone = mix(sod, meadow, 0.14 + 0.64 * smoothstep(0.025, 0.49, pixel));
        float2 gn = sodNormTex.sample(repSamp, uv * 0.27).rg * 2.0 - 1.0;
        N = normalize(N + float3(gn.x * 0.16, 0.0, gn.y * 0.16) * detailStrength);
    }
    float3 mottled = ground * (0.60 + min(textureTone * 3.4, 1.54));
    ground = mix(ground, mottled, 0.37 + 0.59 * detailStrength);
    float rockMask = max(rock, 1.0 - grass) * 0.78;
    if (rockMask > 0.02) {
        float3 stone = cragTex.sample(repSamp, float2(site.x + 0.7 * site.y, site.z + 0.23 * site.y) * 0.081).rgb;
        ground = mix(ground, ground * (0.54 + stone * 2.18), rockMask);
    }
    float3 albedo = ground * float3(0.78, 0.85, 0.89);

    float3 V = normalize(u.cameraPos.xyz - in.worldPos);
    float shadow = sampleShadow(in.worldPos, N, u, shadowMap, shadowSamp);
    float3 lit = evalLighting(in.worldPos, N, V, albedo, 0.87, 0.0, shadow, u);
    lit = applyHeightFog(lit, in.worldPos, u);
    return float4(acesFilm(lit), 1.0);
}

// ---------------------------------------------------------------------------
// 3. River Water Shader (LUT-accelerated port of Current.usf)
// ---------------------------------------------------------------------------
fragment float4 riverFragment(TerrainOut in [[stage_in]],
                              constant FrameUniforms& u [[buffer(0)]],
                              texture2d<half> noiseLUT [[texture(0)]],
                              sampler repSamp [[sampler(0)]]) {
    float2 uv = in.worldPos.xz;
    float clock = u.cameraPos.w;
    float2 q = float2(uv.x + lutNoise(noiseLUT, repSamp, uv * 0.024) * 4.0, uv.y - clock * 0.79);
    float shear = lutNoise(noiseLUT, repSamp, spin2(q * 0.071) + clock * 0.01) - 0.5;
    float pixel = max(length(dfdx(q)), length(dfdy(q)));
    float a = lutNoise(noiseLUT, repSamp, q * float2(1.3, 4.4) + shear * 3.0 + clock * 0.12) - 0.5;
    float b = lutNoise(noiseLUT, repSamp, spin2(q * float2(3.7, 11.1)) + clock * 0.43) - 0.5;
    float c = lutNoise(noiseLUT, repSamp, q * float2(0.24, 0.88) + shear * 2.0 + clock * 0.17) - 0.5;
    float ripples = (a + 0.53 * b) * (1.0 - smoothstep(0.09, 1.6, pixel)) + 0.45 * c;

    float3 Eye = normalize(u.cameraPos.xyz - in.worldPos);
    float nd = saturate(abs(Eye.y) + 0.16 * ripples);
    float omNd = 1.0 - nd;
    float fres = 0.055 + 0.56 * (omNd * omNd * omNd * omNd * omNd);
    float bank = 1.0 - smoothstep(0.0, 0.66, in.color.r + 0.058 * ripples);
    float3 water = mix(float3(0.024, 0.115, 0.141), float3(0.092, 0.233, 0.207), bank);
    float3 skyRef = mix(u.skyZenith.rgb * 0.52, u.skyHorizon.rgb * 0.92, fres);
    float reflections = smoothstep(0.6, 0.92, bank) * (1.0 - smoothstep(0.20, 0.67, nd));
    float3 col = mix(water, skyRef, fres) + shear * 0.052 + float3(0.24, 0.29, 0.32) * ripples * 0.35;
    col *= 1.0 - reflections * 0.42;

    float3 nrm = normalize(float3(0.115 * ripples, 1.0, 0.046 * a));
    float3 H = normalize(Eye + u.sunDir.xyz);
    float sparkle = pow(saturate(dot(nrm, H)), 640.0) * 1.4;
    col += u.sunColor.rgb * 0.42 * sparkle;
    col += smoothstep(0.925, 1.0, bank) * (0.10 + 0.085 * c);
    float shoreShadow = 1.0 - smoothstep(0.2, 0.69, in.color.r + 0.08 * ripples);
    if (shoreShadow > 0.01) {
        float rippledShade = lutFbm(noiseLUT, repSamp, float2(uv.y * 0.183 + shear, 0.032 * uv.x) + ripples * 0.57);
        col *= 1.0 - shoreShadow * 0.46 * saturate(rippledShade * 2.1);
    }

    float mood = u.sunDir.w;
    float3 moodTint = (mood > 0.5 && mood < 1.5) ? float3(1.12, 0.85, 0.66) :
                      (mood > 1.5 && mood < 2.5) ? float3(0.22, 0.30, 0.48) :
                                                   float3(0.84, 0.96, 1.00);
    col = applyHeightFog(col * moodTint * 0.92, in.worldPos, u);
    return float4(acesFilm(col), 1.0);
}

// ---------------------------------------------------------------------------
// 4. Instanced Standard / Equipment / Building / Scenery Shader
// ---------------------------------------------------------------------------
struct MeshVertex {
    float3 pos [[attribute(0)]];
    float3 normal [[attribute(1)]];
    float2 uv [[attribute(2)]];
};

struct InstOut {
    float4 position [[position]];
    float3 worldPos;
    float3 normal;
    float2 uv;
    uint matIdx [[flat]];
};

vertex InstOut instVertex(MeshVertex in [[stage_in]],
                          constant FrameUniforms& u [[buffer(0)]],
                          const device InstanceData* instances [[buffer(1)]],
                          uint iid [[instance_id]]) {
    float4x4 raw = instances[iid].model;
    uint matIdx = as_type<uint>(raw[0].w);
    float4x4 m = unpackAffine(raw);
    float4 wp = m * float4(in.pos, 1.0);
    InstOut o;
    o.worldPos = wp.xyz;
    o.normal = transformNormalTRS(m, in.normal);
    o.uv = in.uv;
    o.matIdx = matIdx;
    o.position = u.viewProj * wp;
    return o;
}

vertex float4 instShadowVertex(MeshVertex in [[stage_in]],
                               constant FrameUniforms& u [[buffer(0)]],
                               const device InstanceData* instances [[buffer(1)]],
                               uint iid [[instance_id]]) {
    float4x4 m = unpackAffine(instances[iid].model);
    float4 wp = m * float4(in.pos, 1.0);
    return u.shadowViewProj * wp;
}

fragment float4 instFragment(InstOut in [[stage_in]],
                             constant FrameUniforms& u [[buffer(0)]],
                             const device BatchUniforms* materials [[buffer(1)]],
                             texture2d<float> concreteDiff [[texture(0)]],
                             texture2d<float> concreteRough [[texture(1)]],
                             texture2d<float> asphaltDiff [[texture(2)]],
                             depth2d<float> shadowMap [[texture(3)]],
                             texture2d<half> noiseLUT [[texture(4)]],
                             sampler repSamp [[sampler(0)]],
                             sampler shadowSamp [[sampler(1)]]) {
    BatchUniforms b = materials[in.matIdx];
    float3 N = normalize(in.normal);
    float3 V = normalize(u.cameraPos.xyz - in.worldPos);
    float3 albedo = b.color.rgb;
    float roughness = b.color.a;
    float metallic = b.params.x;
    float age = b.params.y;
    int kind = int(b.params.z + 0.5);
    float3 wp = in.worldPos;
    float clock = u.cameraPos.w;

    if (kind == 1) {
        // EquipmentFinish (LUT-accelerated metal.usf)
        float runoff = lutNoise3(noiseLUT, repSamp, wp * float3(12.0, 1.25, 12.0)) - 0.5;
        float clouds = lutNoise3(noiseLUT, repSamp, wp * 1.26) - 0.5;
        float up = saturate(N.y);
        float pattern = clouds * 0.7 + runoff * (1.0 - up) * 0.48;
        float dust = age * saturate(up + clouds) * 0.07;
        albedo = mix(albedo * (1.0 + age * pattern), float3(0.54, 0.48, 0.39), dust);
        roughness = clamp(roughness + age * (pattern * 0.44 + up * 0.24), 0.12, 0.97);
    } else if (kind == 2) {
        // ReactorFinish / Concrete & Cladding (LUT-accelerated reactor.usf)
        float2 wall = abs(N.y) > 0.7 ? wp.xz : float2(abs(N.x) > abs(N.z) ? wp.z : wp.x, wp.y);
        if (abs(age - 6.0) < 0.1) wall = float2(in.uv.x * 185.0, in.uv.y * 116.0);
        float2 stoneUV = wall * 0.125;
        float3 rock = concreteDiff.sample(repSamp, stoneUV).rgb;
        float grit = concreteRough.sample(repSamp, stoneUV).g;
        float large = lutFbm(noiseLUT, repSamp, wall * 0.13) - 0.5;
        float streak = lutFbm(noiseLUT, repSamp, wall * float2(3.3, 0.21)) - 0.5;
        float rain = lutFbm(noiseLUT, repSamp, wall * float2(1.13, 0.074)) - 0.5;
        float pixel = max(length(dfdx(wall)), length(dfdy(wall)));
        if (abs(age - 6.0) < 0.1) {
            float2 form = wall / float2(2.0, 1.52);
            float2 edgeDist = abs(fract(form + 0.5) - 0.5) * float2(2.0, 1.52);
            float2 cellID = floor(form);
            float vertical = lutNoise(noiseLUT, repSamp, wall * float2(0.93, 0.039) + 17.0) - 0.5;
            float cloud = lutFbm(noiseLUT, repSamp, wall * 0.054) - 0.5;
            float seam = 1.0 - smoothstep(0.008, 0.032 + pixel * 0.26, min(edgeDist.x, edgeDist.y));
            float liftTone = hash21(float2(3.0, cellID.y)) - 0.5;
            float mottling = dot(rock, float3(0.25, 0.59, 0.16)) - 0.22;
            float bottom = 1.0 - smoothstep(8.0, 27.0, wall.y + rain * 6.0);
            float upper = smoothstep(98.0, 116.0, wall.y);
            float stain = saturate(0.27 + vertical + 0.72 * rain + 0.34 * streak);
            float val = 0.92 + 0.27 * large + 0.42 * cloud + 0.18 * liftTone + 0.22 * (hash21(cellID) - 0.5) + 0.36 * streak + 0.94 * mottling;
            val -= seam * 0.36 * (1.0 - smoothstep(0.06, 0.29, pixel));
            val -= (0.18 + 0.45 * stain) * bottom + (0.095 + 0.29 * stain) * upper;
            albedo *= max(0.26, val) * mix(float3(1.0), float3(0.88, 0.94, 0.77), bottom * 0.85);
            roughness = saturate(0.72 + 0.23 * grit - 0.16 * bottom);
        } else if (abs(age - 7.0) < 0.1) {
            float ripple = lutNoise(noiseLUT, repSamp, wp.xz * float2(3.6, 12.0) + clock * 1.6);
            float eddy = lutFbm(noiseLUT, repSamp, wp.xz * 0.6 + clock * 0.22);
            albedo = mix(albedo, float3(0.43, 0.54, 0.52), smoothstep(0.52, 0.84, ripple * 0.33 + eddy * 0.67));
            roughness = 0.28;
        } else if (abs(age - 8.0) < 0.1) {
            float bars = abs(fract(wall.x * 14.5) - 0.5);
            float narrow = abs(fract(wall.y * 12.0) - 0.5);
            float shade = max(smoothstep(0.36, 0.46, bars), smoothstep(0.38, 0.46, narrow));
            albedo *= 0.7 + 0.6 * large + 0.24 * streak + mix(0.75 * shade, 0.24, smoothstep(0.012, 0.12, pixel));
            roughness = 0.63;
        } else if (age < 3.5) {
            float tone = dot(rock, float3(0.31, 0.54, 0.15));
            float detail = clamp(0.55 + tone * 2.0, 0.58, 1.45);
            float dark = pow(saturate(0.32 + rain * 1.5 + streak * 0.7), 2.0);
            float luma = 0.95 + 0.45 * large + 0.35 * streak - 0.28 * dark;
            albedo *= max(0.24, luma) * detail;
            roughness = saturate(roughness + 0.22 * (grit - 0.5));
        } else {
            float flute = fract(wall.x * 3.8);
            float lip = smoothstep(0.19, 0.26, flute) - smoothstep(0.7, 0.77, flute);
            albedo *= 0.96 + 0.26 * large + 0.2 * streak + (0.5 - lip) * 0.16 * (1.0 - smoothstep(0.04, 0.25, pixel));
        }
    } else if (kind == 3) {
        float3 tar = asphaltDiff.sample(repSamp, wp.xz * 0.09).rgb;
        float grain = lutFbm(noiseLUT, repSamp, wp.xz * 0.18) - 0.5;
        albedo *= (0.72 + tar * 1.15) * (0.95 + 0.18 * grain);
        roughness = 0.88;
    } else if (kind == 4) {
        float3 rock = concreteDiff.sample(repSamp, (wp.xz + wp.y) * 0.11).rgb;
        albedo *= 0.78 + dot(rock, float3(0.3, 0.55, 0.15)) * 0.72;
        roughness = 0.86;
    } else if (kind == 5) {
        float mood = u.sunDir.w;
        float pwr = (mood > 1.5 && mood < 2.5) ? 5.2 : (mood > 0.5 && mood < 1.5) ? 2.4 : 1.1;
        return float4(acesFilm(applyHeightFog(albedo * pwr, wp, u)), 1.0);
    } else if (kind == 6) {
        float2 delta = wp.xz - b.waterOrigin.xy;
        float2 ax = b.waterOrigin.zw;
        float2 local = float2(dot(delta, ax), dot(delta, float2(-ax.y, ax.x)));
        float wKind = b.waterState.x, active = b.waterState.y, phase = b.waterState.z;
        float2 dir = float2(-1.0, 0.0);
        float foam = 0.0;
        if (wKind > 3.5) {
            bool intake = local.y > 0.0;
            dir.x = intake ? -1.0 : 1.0;
            float x = local.x, z = abs(local.y) - 3.83;
            foam = intake ? 0.73 * exp(-abs(x - 3.34) * 1.04)
                          : 0.29 * exp(-abs(x + 1.0) * 0.27) + 0.57 * exp(-abs(x - 5.1) * 0.6) * (0.65 + 0.35 * cos(z * 2.87));
            foam += 0.32 * smoothstep(3.06, 3.5, abs(z));
        } else if (wKind < 1.5) {
            dir = normalize(float2(-40.0, 3.0) - local + float2(0.001, 0.001));
            foam = exp(-abs(length(local) - 33.19) * 0.81);
        } else {
            dir = normalize(float2(-50.0, 3.0) - local + float2(0.001, 0.001));
            foam = exp(-abs(abs(local.y) - 6.23) * 1.93);
        }
        float2 stream = local - dir * phase * (wKind > 3.5 ? 0.45 : 0.18);
        float edge = lutFbm(noiseLUT, repSamp, stream * 0.69);
        float rip = lutNoise(noiseLUT, repSamp, stream * float2(4.1, 1.9) + edge * 2.0) - 0.5;
        float detail = lutNoise(noiseLUT, repSamp, stream * float2(11.1, 4.7) + rip * 0.67) - 0.5;
        float wave = (0.32 + 0.68 * active) * (rip + 0.61 * detail);
        float3 water = mix(float3(0.016, 0.115, 0.126), float3(0.041, 0.24, 0.237), edge) + wave * 0.065;
        float patches = smoothstep(0.46, 0.72, edge + 0.36 * rip + 0.14 * detail);
        float white = saturate((foam * (0.49 + 0.83 * patches + 0.43 * detail) + 0.29 * patches) * active);
        water = mix(water, float3(0.57, 0.73, 0.714), white);
        water += float3(0.24, 0.38, 0.48) * pow(1.0 - saturate(abs(V.y)), 3.0);
        albedo = water; roughness = 0.22 + 0.21 * white; metallic = 0.08;
    } else if (kind == 7) {
        metallic = 0.92; roughness = 0.09;
    } else if (kind == 8) {
        float3 glow = albedo * (u.sunDir.w > 1.5 && u.sunDir.w < 2.5 ? 0.35 : 2.1);
        return float4(acesFilm(applyHeightFog(glow, wp, u)), 1.0);
    } else if (kind == 9) {
        float2 g = fract(wp.xz * 7.5);
        float hole = step(0.18, g.x) * step(0.18, g.y);
        albedo = mix(albedo * 0.55, albedo * 1.1, hole);
        roughness = 0.52; metallic = 0.45;
    }

    float shadow = sampleShadow(wp, N, u, shadowMap, shadowSamp);
    float3 lit = evalLighting(wp, N, V, albedo, roughness, metallic, shadow, u);
    return float4(acesFilm(applyHeightFog(lit, wp, u)), 1.0);
}

// ---------------------------------------------------------------------------
// 5. Foliage / Woodland Tree Shader (Fast Alpha-Tested Near + Opaque Far LOD)
// ---------------------------------------------------------------------------
struct TreeVertex {
    float3 pos [[attribute(0)]];
    float3 normal [[attribute(1)]];
    float2 uv [[attribute(2)]];
    float4 color [[attribute(3)]];
};

struct TreeOut {
    float4 position [[position]];
    float3 worldPos;
    float3 normal;
    float2 uv;
    float4 color;
    float seed;
};

vertex TreeOut treeVertex(TreeVertex in [[stage_in]],
                          constant FrameUniforms& u [[buffer(0)]],
                          const device InstanceData* instances [[buffer(1)]],
                          uint iid [[instance_id]]) {
    float4x4 m = unpackAffine(instances[iid].model);
    float3 localPos = in.pos;
    float sway = max(0.0, localPos.y - 0.18);
    float phase = u.cameraPos.w * 1.35 + float(iid % 97) * 0.73;
    localPos.x += sin(phase) * sway * 0.012;
    localPos.z += cos(phase * 0.83) * sway * 0.010;
    float4 wp = m * float4(localPos, 1.0);
    TreeOut o;
    o.worldPos = wp.xyz;
    o.normal = transformNormalTRS(m, in.normal);
    o.uv = in.uv;
    o.color = in.color;
    o.seed = fract(float(iid) * 0.61803398875);
    o.position = u.viewProj * wp;
    return o;
}

// Fast opaque variant for distant ridge trees / rocks / bushes (no discard_fragment -> full Early-Z!)
fragment float4 treeOpaqueFragment(TreeOut in [[stage_in]],
                                   bool frontFace [[front_facing]],
                                   constant FrameUniforms& u [[buffer(0)]],
                                   constant int& treeMode [[buffer(1)]],
                                   depth2d<float> shadowMap [[texture(4)]],
                                   texture2d<half> noiseLUT [[texture(5)]],
                                   sampler repSamp [[sampler(0)]],
                                   sampler shadowSamp [[sampler(1)]]) {
    float3 col = in.color.rgb;
    if (treeMode == 1) {
        float m = lutNoise(noiseLUT, repSamp, float2(in.worldPos.x - in.worldPos.z * 0.51, in.worldPos.y + 0.34 * in.worldPos.z) * 0.69);
        float3 hue = mix(float3(0.76, 0.90, 0.86), float3(1.08, 0.96, 0.68), in.seed);
        col = col * hue * (0.64 + 0.24 * m + 0.22 * in.seed);
    } else if (treeMode == 2) {
        float n = lutFbm(noiseLUT, repSamp, in.worldPos.xz * 0.25 + in.worldPos.y * 0.35);
        col *= 0.72 + 0.56 * n;
    }

    float3 N = normalize(frontFace ? in.normal : -in.normal);
    float shadow = sampleShadow(in.worldPos, N, u, shadowMap, shadowSamp);
    float wrapNL = saturate((dot(N, u.sunDir.xyz) + 0.42) * 0.704225);
    float3 lit = col * (u.sunColor.rgb * wrapNL * shadow * 0.48 + u.fillColor.rgb * 0.24 +
                        mix(u.skyHorizon.rgb * 0.36, u.skyZenith.rgb * 0.54, N.y * 0.5 + 0.5) * u.ambientColor.rgb * 0.56);
    return float4(acesFilm(applyHeightFog(lit, in.worldPos, u)), 1.0);
}

// Alpha-tested variant ONLY for near botanical trees (< 720 m)
fragment float4 treeAlphaFragment(TreeOut in [[stage_in]],
                                  bool frontFace [[front_facing]],
                                  constant FrameUniforms& u [[buffer(0)]],
                                  constant int& treeMode [[buffer(1)]],
                                  texture2d<float> leafDiff [[texture(0)]],
                                  texture2d<float> leafAlpha [[texture(1)]],
                                  texture2d<float> needleDiff [[texture(2)]],
                                  texture2d<float> needleAlpha [[texture(3)]],
                                  depth2d<float> shadowMap [[texture(4)]],
                                  texture2d<half> noiseLUT [[texture(5)]],
                                  sampler clampSamp [[sampler(0)]],
                                  sampler shadowSamp [[sampler(1)]]) {
    float3 col = in.color.rgb;
    float2 uv = in.uv;
    if (uv.x > 1.5) {
        bool fir = uv.x > 3.5;
        float2 coord = float2(fract(uv.x), uv.y);
        float a = fir ? needleAlpha.sample(clampSamp, coord).r : leafAlpha.sample(clampSamp, coord).r;
        float dist = saturate(26.0 * max(length(dfdx(coord)), length(dfdy(coord))));
        float mask = a * (fir ? 2.6 : 1.35) + dist * (fir ? 0.18 : 0.105);
        if (mask < 0.30) discard_fragment();
        float3 photo = fir ? needleDiff.sample(clampSamp, coord).rgb : leafDiff.sample(clampSamp, coord).rgb;
        float3 hue = mix(float3(0.64, 0.89, 0.91), float3(1.15, 1.06, 0.67), in.seed);
        col = col * hue * mix(0.86, 1.17, in.seed) * (0.66 + min(photo * 2.55, 0.83));
    }

    float3 N = normalize(frontFace ? in.normal : -in.normal);
    float shadow = sampleShadow(in.worldPos, N, u, shadowMap, shadowSamp);
    float wrapNL = saturate((dot(N, u.sunDir.xyz) + 0.42) * 0.704225);
    float3 lit = col * (u.sunColor.rgb * wrapNL * shadow * 0.48 + u.fillColor.rgb * 0.24 +
                        mix(u.skyHorizon.rgb * 0.36, u.skyZenith.rgb * 0.54, N.y * 0.5 + 0.5) * u.ambientColor.rgb * 0.56);
    return float4(acesFilm(applyHeightFog(lit, in.worldPos, u)), 1.0);
}

// ---------------------------------------------------------------------------
// 6. Swept Pipework Shader
// ---------------------------------------------------------------------------
struct PipeVertex {
    float3 pos [[attribute(0)]];
    float3 normal [[attribute(1)]];
    float2 uv [[attribute(2)]];
    float2 meta [[attribute(3)]];
};

struct PipeOut {
    float4 position [[position]];
    float3 worldPos;
    float3 normal;
    float2 uv;
    float2 meta;
};

vertex PipeOut pipeVertex(PipeVertex in [[stage_in]],
                          constant FrameUniforms& u [[buffer(0)]]) {
    PipeOut o;
    o.worldPos = in.pos;
    o.normal = in.normal;
    o.uv = in.uv;
    o.meta = in.meta;
    o.position = u.viewProj * float4(in.pos, 1.0);
    return o;
}

vertex float4 pipeShadowVertex(PipeVertex in [[stage_in]],
                               constant FrameUniforms& u [[buffer(0)]]) {
    return u.shadowViewProj * float4(in.pos, 1.0);
}

fragment float4 pipeFragment(PipeOut in [[stage_in]],
                             constant FrameUniforms& u [[buffer(0)]],
                             constant BatchUniforms& b [[buffer(1)]],
                             depth2d<float> shadowMap [[texture(0)]],
                             texture2d<half> noiseLUT [[texture(1)]],
                             sampler shadowSamp [[sampler(0)]],
                             sampler repSamp [[sampler(1)]]) {
    float3 N = normalize(in.normal);
    float3 V = normalize(u.cameraPos.xyz - in.worldPos);
    float3 albedo = b.color.rgb;
    float roughness = 0.38;
    float metallic = 0.22;

    if (b.waterState.w > 0.5) {
        float active = b.waterState.y;
        float phase = b.waterState.z;
        float d = in.uv.x - phase;
        float cycle = fract(d * (1.0 / 9.0));
        float front = 0.5 - abs(cycle - 0.5);
        float pulse = (1.0 - smoothstep(0.026, 0.065, front)) + 0.42 * (1.0 - smoothstep(0.025, 0.20, front));
        float strand = lutNoise(noiseLUT, repSamp, float2(d * 0.79, sin(in.uv.y * 6.28318) * 3.4));
        float3 paint = albedo * (1.0 - active * (0.22 - 0.25 * strand));
        float3 glint = mix(albedo, float3(0.85, 0.97, 0.98), 0.63);
        albedo = paint + active * glint * pulse * 0.85;
        roughness = 0.36 - 0.14 * active;
    } else {
        float seam = 1.0 - smoothstep(0.015, 0.04, abs(fract(in.uv.x * (1.0 / 1.2) + 0.5) - 0.5));
        albedo *= (1.0 - seam * 0.12);
    }

    float shadow = sampleShadow(in.worldPos, N, u, shadowMap, shadowSamp);
    float3 lit = evalLighting(in.worldPos, N, V, albedo, roughness, metallic, shadow, u);
    if (b.params.w > 0.5) lit += albedo * 0.45;
    return float4(acesFilm(applyHeightFog(lit, in.worldPos, u)), 1.0);
}

// ---------------------------------------------------------------------------
// 7. Process Flow Streamlines Shader
// ---------------------------------------------------------------------------
struct StreamVertex {
    float3 pos [[attribute(0)]];
    float2 uv [[attribute(1)]];
    float2 progress [[attribute(2)]];
    float4 dye [[attribute(3)]];
};

struct StreamOut {
    float4 position [[position]];
    float3 worldPos;
    float2 uv;
    float2 progress;
    float4 dye;
};

vertex StreamOut streamVertex(StreamVertex in [[stage_in]],
                              constant FrameUniforms& u [[buffer(0)]]) {
    StreamOut o;
    o.worldPos = in.pos;
    o.uv = in.uv;
    o.progress = in.progress;
    o.dye = in.dye;
    o.position = u.viewProj * float4(in.pos, 1.0);
    return o;
}

fragment float4 streamFragment(StreamOut in [[stage_in]],
                               constant FrameUniforms& u [[buffer(0)]],
                               texture2d<half> noiseLUT [[texture(0)]],
                               sampler repSamp [[sampler(0)]]) {
    float service = floor(in.dye.r * 10.0 + 0.5);
    float mode = floor(in.dye.g * 10.0 + 0.5);
    float flux = saturate(in.dye.b);
    float progress = in.progress.x, seed = in.progress.y;
    float clock = u.cameraPos.w;

    float3 tint = (service < 0.5) ? float3(1.0, 0.431, 0.043) :
                  (service < 1.5) ? float3(0.018, 0.47, 1.02) :
                  (service < 2.5) ? float3(1.0, 0.103, 0.12) :
                                    float3(0.56, 0.20, 1.0);
    float3 head = mix(tint, float3(1.0, 1.0, 0.95), 0.70);
    float hot = (service < 0.5 || abs(service - 2.0) < 0.5) ? 1.0 : 0.0;
    float speed = (0.46 + 0.54 * flux) * mix(1.0, 1.33, hot);
    float stepM = (mode < 0.5) ? 7.2 : (mode < 1.5) ? 1.77 : (mode < 2.5) ? 2.15 : (mode < 3.5) ? 0.23 : 1.45;
    float t = clock * speed * ((mode < 0.5) ? 0.83 : (mode < 2.5) ? 1.04 : (mode < 3.5) ? 3.1 : 0.73) + seed * 5.67;
    float path = in.uv.x / stepM;
    float age = fract(t - path + 0.038);
    float trail = smoothstep(0.0, 0.045, age) * (1.0 - smoothstep(0.045, 0.71, age));
    float peak = smoothstep(0.0, 0.045, age) * (1.0 - smoothstep(0.045, 0.14, age));
    float fade = smoothstep(0.1, 0.54, fwidth(path));
    float alpha = 0.0;
    float3 color = mix(tint * 1.12, head * 1.48, peak);

    if (mode < 0.5) {
        float ridge = 1.0 - smoothstep(0.022, 0.067, abs(age - 0.077));
        alpha = mix(0.026 + 0.51 * trail * trail + 0.51 * ridge, 0.18, fade);
        color = mix(tint * 0.96, head * 1.7, ridge);
    } else if (mode < 1.5) {
        alpha = 0.19 + 0.57 * trail + 0.24 * peak;
        color += tint * 0.38 * trail;
    } else if (mode < 2.5) {
        alpha = 0.33 + 0.49 * trail + 0.17 * peak;
    } else if (mode < 3.5) {
        float bead = 1.0 - smoothstep(0.025, 0.24, abs(age - 0.31));
        alpha = 0.11 + 0.89 * bead;
        color = mix(tint, head, bead);
    } else {
        float a = in.uv.y * 6.283185;
        float2 ripple = float2(in.uv.x * 2.7 - clock * speed * 2.4, seed * 53.0) + float2(cos(a), sin(a)) * 0.73;
        float f = lutFbm(noiseLUT, repSamp, ripple + spin2(ripple) * 0.53);
        alpha = (0.07 + 0.27 * smoothstep(0.24, 0.82, f)) * (0.52 + 0.48 * trail);
        color = mix(tint, head, 0.27 + 0.53 * f);
    }
    if (mode > 0.5) alpha *= smoothstep(0.0, 0.035, progress) * (1.0 - smoothstep(0.93, 1.0, progress));
    float finalAlpha = saturate(alpha) * (0.65 + 0.35 * flux);
    if (finalAlpha < 0.01) discard_fragment();
    return float4(acesFilm(applyHeightFog(color, in.worldPos, u)), finalAlpha);
}

// ---------------------------------------------------------------------------
// 8. Cooling Plume & Falling Rain Curtain Shader (LUT-accelerated CoolingMist.usf)
// ---------------------------------------------------------------------------
struct MistVertex {
    float3 pos [[attribute(0)]];
    float2 uv [[attribute(1)]];
    float4 color [[attribute(2)]];
};

struct MistOut {
    float4 position [[position]];
    float3 worldPos;
    float2 uv;
    float4 color;
};

vertex MistOut mistVertex(MistVertex in [[stage_in]],
                          constant FrameUniforms& u [[buffer(0)]]) {
    MistOut o;
    o.worldPos = in.pos;
    o.uv = in.uv;
    o.color = in.color;
    o.position = u.viewProj * float4(in.pos, 1.0);
    return o;
}

fragment float4 mistFragment(MistOut in [[stage_in]],
                             constant FrameUniforms& u [[buffer(0)]],
                             texture2d<half> noiseLUT [[texture(0)]],
                             sampler repSamp [[sampler(0)]]) {
    float2 p = in.uv;
    float seed = in.color.g * 73.0;
    float clock = u.cameraPos.w;

    if (in.color.b > 0.5) {
        float drop = sqrt(saturate(1.0 - p.y) + 0.07);
        float dist = p.x + seed;
        float spread = lutNoise(noiseLUT, repSamp, float2(dist * 2.0, clock * 0.52)) - 0.5;
        float2 rain = float2(dist * 10.0 + 0.35 * spread, drop * 7.0 - clock * 6.8);
        float streak = lutNoise(noiseLUT, repSamp, rain) + 0.49 * lutNoise(noiseLUT, repSamp, rain * float2(2.37, 1.39) + 18.0);
        float sheet = lutNoise(noiseLUT, repSamp, float2(dist * 1.04, drop * 2.0 - clock * 2.1));
        float splash = 1.0 - smoothstep(0.04, 0.29, p.y + 0.1 * spread);
        float alpha = (smoothstep(0.27, 1.38, streak) * (0.29 + 0.57 * sheet) + splash * 0.26) * in.color.r;
        if (alpha < 0.01) discard_fragment();
        float3 water = mix(float3(0.083, 0.23, 0.245), float3(0.68, 0.79, 0.77), saturate(0.58 * streak + 0.42 * splash)) * u.ambientColor.rgb;
        return float4(acesFilm(applyHeightFog(water, in.worldPos, u)), saturate(alpha));
    }

    float2 q = p * 2.0 - 1.0;
    float qLen = length(q);
    if (qLen >= 1.0) discard_fragment();
    float t = clock * 0.17;
    float2 a = q * 1.88 + float2(seed, t);
    float2 bend = float2(lutNoise(noiseLUT, repSamp, a + 3.1), lutNoise(noiseLUT, repSamp, spin2(a) + 13.0)) - 0.5;
    float billow = lutFbm(noiseLUT, repSamp, a + 1.43 * bend + float2(0.0, t * 0.68));
    float detail = lutNoise(noiseLUT, repSamp, a * 5.4 + 3.8 * bend + seed);
    float r = length(q + bend * 0.23);
    float alpha = (1.0 - smoothstep(0.09, 1.0, r + 0.46 * (0.49 - billow))) * (1.0 - smoothstep(0.83, 1.0, qLen));
    alpha *= saturate(0.12 + 0.94 * billow + 0.20 * detail) * in.color.r;
    if (alpha < 0.008) discard_fragment();

    float lit = saturate(0.39 + 0.50 * billow - 0.21 * q.y - 0.12 * q.x + 0.12 * detail);
    float3 shadowTint = mix(float3(0.33, 0.403, 0.484), u.skyHorizon.rgb * 0.55, 0.35);
    float3 sunTint = mix(float3(1.15, 1.16, 1.13), u.sunColor.rgb * 0.42 + float3(0.65), 0.45);
    float3 cloud = mix(shadowTint, sunTint, lit) * u.ambientColor.rgb;
    return float4(acesFilm(applyHeightFog(cloud, in.worldPos, u)), saturate(alpha));
}
