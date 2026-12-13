#include <metal_stdlib>
using namespace metal;

// ---------------------------------------------------------------------------
// Shared Uniforms & Noise Helpers (Three.js world space: X=East, Y=Up, Z=South, metres)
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
    float4 waterParams;    // x = active (loop 0), y = phase (loop 0), z = origin.x, w = origin.z
    float4 waterAxis;      // x = cos, y = sin, z = kind, w = pipeFlag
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

// Hash & 2D/3D Value Noise matching valleyNoise.usf & metal.usf
inline float hash21(float2 p) {
    float3 p3 = fract(float3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}

inline float noise2(float2 p) {
    float2 i = floor(p);
    float2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + float2(1.0, 0.0));
    float c = hash21(i + float2(0.0, 1.0));
    float d = hash21(i + float2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

inline float2 spin2(float2 p) {
    return float2(0.8 * p.x - 0.6 * p.y, 0.6 * p.x + 0.8 * p.y);
}

inline float fbm2(float2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; ++i) {
        v += a * noise2(p);
        p = spin2(p) * 2.03 + float2(17.1, 31.7);
        a *= 0.5;
    }
    return v;
}

inline float hash31(float3 q) {
    q = fract(q * float3(0.1031, 0.1030, 0.0973));
    q += dot(q, q.yxz + 33.33);
    return fract((q.x + q.y) * q.z);
}

inline float noise3(float3 p) {
    float3 b = floor(p);
    float3 t = fract(p);
    t = t * t * (3.0 - 2.0 * t);
    float2 ix = float2(0.0, 1.0);
    float top = mix(mix(hash31(b), hash31(b + ix.yxx), t.x),
                    mix(hash31(b + ix.xyx), hash31(b + ix.yyx), t.x), t.y);
    float low = mix(mix(hash31(b + ix.xxy), hash31(b + ix.yxy), t.x),
                    mix(hash31(b + ix.xyy), hash31(b + float3(1.0)), t.x), t.y);
    return mix(top, low, t.z);
}

// ACES Filmic Tone Mapping + Atmospheric Height Fog
inline float3 acesFilm(float3 x) {
    float a = 2.51;
    float b = 0.03;
    float c = 2.43;
    float d = 0.59;
    float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

inline float3 applyHeightFog(float3 color, float3 worldPos, constant FrameUniforms& u) {
    if (u.fogParams.w < 0.5) return color;
    float3 toFrag = worldPos - u.cameraPos.xyz;
    float dist = length(toFrag);
    float startD = u.fogParams.x;
    float effDist = max(0.0, dist - startD);
    if (effDist <= 0.0) return color;
    float density = u.fogColor.w;
    float hFall = u.fogParams.y;
    float avgH = max(0.0, 0.5 * (worldPos.y + u.cameraPos.y));
    float heightAtten = exp(-hFall * avgH);
    float fogFactor = 1.0 - exp(-effDist * density * heightAtten);
    fogFactor = min(fogFactor, u.fogParams.z);
    float3 viewDir = toFrag / max(dist, 0.0001);
    float sunDot = max(0.0, dot(viewDir, u.sunDir.xyz));
    float3 inscatter = u.fogColor.rgb + u.dirFogColor.rgb * pow(sunDot, 5.0);
    return mix(color, inscatter, fogFactor);
}

inline float sampleShadow(float3 worldPos, float3 N, constant FrameUniforms& u,
                          depth2d<float> shadowMap, sampler shadowSamp) {
    float4 sc = u.shadowViewProj * float4(worldPos + N * 0.18, 1.0);
    float3 ndc = sc.xyz / max(sc.w, 0.0001);
    float2 uv = float2(ndc.x * 0.5 + 0.5, 0.5 - ndc.y * 0.5);
    if (uv.x < 0.01 || uv.x > 0.99 || uv.y < 0.01 || uv.y > 0.99 || ndc.z <= 0.0 || ndc.z >= 1.0) {
        return 1.0;
    }
    float bias = u.dirFogColor.w;
    float2 texel = float2(1.0 / 2048.0);
    float lit = 0.0;
    for (int dx = -1; dx <= 1; ++dx) {
        for (int dy = -1; dy <= 1; ++dy) {
            lit += shadowMap.sample_compare(shadowSamp, uv + float2(dx, dy) * texel, ndc.z - bias);
        }
    }
    return lit / 9.0;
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
    float3 F = F0 + (1.0 - F0) * pow(1.0 - HdotV, 5.0);

    float r = max(roughness, 0.08);
    float a = r * r;
    float a2 = a * a;
    float denom = NdotH * NdotH * (a2 - 1.0) + 1.0;
    float D = a2 / max(3.14159265 * denom * denom, 0.0001);

    float k = (r + 1.0);
    k = (k * k) / 8.0;
    float G1V = NdotV / (NdotV * (1.0 - k) + k);
    float G1L = NdotL / (NdotL * (1.0 - k) + k);
    float G = G1V * G1L;

    float3 spec = (D * G * F) / max(4.0 * NdotV * NdotL, 0.001);
    float3 kD = (1.0 - F) * (1.0 - metallic);
    return (kD * albedo / 3.14159265 + spec) * lightCol * NdotL;
}

inline float3 evalLighting(float3 worldPos, float3 N, float3 V,
                           float3 albedo, float roughness, float metallic,
                           float shadow, constant FrameUniforms& u) {
    float3 col = float3(0.0);
    col += pbrDirectional(N, V, u.sunDir.xyz, u.sunColor.rgb, albedo, roughness, metallic) * shadow;
    col += pbrDirectional(N, V, u.fillDir.xyz, u.fillColor.rgb, albedo, roughness, metallic);
    col += pbrDirectional(N, V, u.bounceDir.xyz, u.bounceColor.rgb, albedo, roughness, metallic);

    // Hemisphere ambient sky/ground fill + specular sky reflection approximation
    float hemi = N.y * 0.5 + 0.5;
    float3 skyAmb = mix(u.skyHorizon.rgb * 0.42, u.skyZenith.rgb * 0.65, hemi) * u.ambientColor.rgb;
    float3 groundAmb = u.ambientColor.rgb * float3(0.18, 0.19, 0.17);
    float3 envDiff = mix(groundAmb, skyAmb, hemi);
    float3 R = reflect(-V, N);
    float rHemi = saturate(R.y * 0.5 + 0.5);
    float3 envSpec = mix(u.skyHorizon.rgb * 0.5, u.skyZenith.rgb * 0.9, rHemi) * u.ambientColor.rgb;
    float3 F0 = mix(float3(0.04), albedo, metallic);
    float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0);
    float3 Fenv = F0 + (max(float3(1.0 - roughness), F0) - F0) * fres;
    col += (1.0 - metallic) * albedo * envDiff * 0.52 + envSpec * Fenv * (1.0 - roughness * 0.65) * 0.55;

    // Local night/evening work lamps
    if (u.localLightCount > 0) {
        for (int i = 0; i < u.localLightCount; ++i) {
            float4 lp = u.localLights[i];
            if (lp.w <= 0.001) continue;
            float3 toL = lp.xyz - worldPos;
            float d = length(toL);
            if (d > 16.6) continue;
            float att = pow(saturate(1.0 - d / 16.6), 2.4) * lp.w;
            float3 L = toL / max(d, 0.001);
            float nl = max(dot(N, L), 0.0);
            col += albedo * float3(1.0, 0.728, 0.46) * (nl * att * 0.95);
        }
    }
    return col;
}

// ---------------------------------------------------------------------------
// 1. Sky Fullscreen Pass (Equirectangular sky photo + atmospheric scattering)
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
        // Indoor/site fallback sky
        float t = saturate(in.ndc.y * 0.5 + 0.5);
        float3 c = mix(float3(0.68, 0.78, 0.85), float3(0.48, 0.65, 0.79), t);
        return float4(c, 1.0);
    }
    float4 pNear = invViewProj * float4(in.ndc, 0.0, 1.0);
    float4 pFar  = invViewProj * float4(in.ndc, 1.0, 1.0);
    float3 d = normalize(pFar.xyz / pFar.w - pNear.xyz / pNear.w);

    // Atmospheric sky gradient + sun glow
    float up = saturate(d.y);
    float3 grad = mix(u.skyHorizon.rgb, u.skyZenith.rgb, pow(up, 0.48));
    float sunDot = max(0.0, dot(d, u.sunDir.xyz));
    float mood = u.sunDir.w;
    float3 sunHalo = u.sunColor.rgb * (0.04 * pow(sunDot, 12.0) + 0.35 * pow(sunDot, 220.0));
    if (mood > 1.5 && mood < 2.5) {
        // Night moon halo
        sunHalo = float3(0.28, 0.38, 0.65) * (0.08 * pow(sunDot, 36.0) + 0.5 * pow(sunDot, 600.0));
    }

    // Equirectangular sky clouds (matching Cirrus.usf)
    float uCoord = fract(atan2(d.x, -d.z) * 0.15915494 + 0.34 + u.cameraPos.w * 0.000043);
    float vCoord = acos(clamp(d.y, -1.0, 1.0)) * 0.31830989;
    float3 photo = skyPhoto.sample(linClamp, float2(uCoord, vCoord)).rgb;
    float cloudFade = smoothstep(0.02, 0.20, d.y);
    float3 cloudTint = (mood > 0.5 && mood < 1.5) ? float3(1.15, 0.78, 0.56) :
                       (mood > 1.5 && mood < 2.5) ? float3(0.07, 0.10, 0.18) :
                       (mood > 2.5)               ? float3(0.84, 0.88, 0.93) :
                                                    float3(0.86, 0.91, 0.98);
    float3 skyCol = mix(grad, photo * cloudTint + 0.015 * u.ambientColor.rgb, cloudFade * 0.72) + sunHalo;

    // Horizon haze band blending smoothly into terrain height fog
    float horizonHaze = pow(1.0 - up, 5.5);
    skyCol = mix(skyCol, u.fogColor.rgb * 1.12 + u.dirFogColor.rgb * pow(sunDot, 4.0) * 0.6, horizonHaze * 0.82);

    return float4(acesFilm(skyCol), 1.0);
}

// ---------------------------------------------------------------------------
// 2. Valley Terrain Shader (port of Valley.usf)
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
                                sampler repSamp [[sampler(0)]],
                                sampler shadowSamp [[sampler(1)]]) {
    // World space: Three.js (x, y=height, z) -> Valley.usf uv=(x, z), site=(x, z, y)
    float2 uv = float2(in.worldPos.x, in.worldPos.z);
    float3 site = float3(in.worldPos.x, in.worldPos.z, in.worldPos.y);
    float2 uCoord = uv + site.z * float2(0.76, 0.32);
    float pixel = max(length(dfdx(uCoord)), length(dfdy(uCoord)));
    float fine = 1.0 - smoothstep(0.015, 0.3, pixel);
    float large = fbm2(uCoord * 0.023);
    float broad = fbm2(spin2(uCoord * 0.098));
    float detail = noise2(spin2(uCoord * 0.85)) - 0.5;
    float grain = noise2(uCoord * 19.0) - 0.5;
    float edge = max(abs(uv.x + 600.0) - 900.0, abs(uv.y) - 600.0);
    float yard = 1.0 - smoothstep(0.0, 2.5, edge);
    float mow = sin(uv.y * 0.596 + 0.25 * sin(uv.x * 0.021)) * 0.021 * yard;

    float3 base = in.color.rgb;
    float dry = saturate((large * 0.57 + broad * 0.43 - 0.5) * 2.7);
    float3 straw = float3(0.265, 0.216, 0.086);
    float grass = saturate((base.g - base.r) * 16.0);
    base = mix(base, straw, grass * dry * 0.51);

    float3 N = normalize(in.normal);
    float contour = fbm2(float2(dot(site.xy, float2(0.6, 0.8)) * 0.09, site.z * 0.29 + site.x * 0.037) + large * 3.0);
    float rock = smoothstep(0.17, 0.52, 1.0 - abs(N.y) + 0.28 * (broad - 0.46));
    float3 scree = mix(float3(0.09, 0.096, 0.093), float3(0.345, 0.306, 0.251), contour);
    base = mix(base, scree, rock);

    float shortBlades = noise2(uCoord * float2(43.0, 12.0)) - 0.5;
    float variation = 0.98 + (large - 0.5) * 0.36 + (broad - 0.5) * 0.38 + detail * 0.22 + mow;
    variation += fine * (grain * 0.48 + shortBlades * 0.45);
    variation += 0.19 * (noise2(uCoord * 4.3) - 0.5) * (1.0 - smoothstep(0.08, 0.67, pixel));
    float pale = 1.0 - smoothstep(2.0, 7.0, min(abs(uv.y - 34.0) - 4.0, abs(uv.x + 89.0) - 4.0));
    base = mix(base, float3(0.21, 0.18, 0.108), yard * pale * 0.50);

    float3 sod = sodTex.sample(repSamp, uCoord * 0.27).rgb;
    float3 meadow = meadowTex.sample(repSamp, uCoord * 0.036).rgb;
    float3 stone = cragTex.sample(repSamp, float2(site.x + 0.7 * site.y, site.z + 0.23 * site.y) * 0.081).rgb;
    float detailStrength = 1.0 - smoothstep(0.035, 0.92, pixel);
    float3 ground = base * max(0.42, variation);
    float3 textureTone = mix(sod, meadow, 0.14 + 0.64 * smoothstep(0.025, 0.49, pixel));
    float3 mottled = ground * (0.60 + min(textureTone * 3.4, 1.54));
    ground = mix(ground, mottled, 0.37 + 0.59 * detailStrength);
    ground = mix(ground, ground * (0.54 + stone * 2.18), max(rock, 1.0 - grass) * 0.78);
    float3 albedo = ground * float3(0.78, 0.85, 0.89);

    // Subtle ground normal perturbation
    float2 gn = sodNormTex.sample(repSamp, uv * 0.27).rg * 2.0 - 1.0;
    N = normalize(N + float3(gn.x * 0.16, 0.0, gn.y * 0.16) * detailStrength);

    float3 V = normalize(u.cameraPos.xyz - in.worldPos);
    float shadow = sampleShadow(in.worldPos, N, u, shadowMap, shadowSamp);
    float3 lit = evalLighting(in.worldPos, N, V, albedo, 0.87, 0.0, shadow, u);
    lit = applyHeightFog(lit, in.worldPos, u);
    return float4(acesFilm(lit), 1.0);
}

// ---------------------------------------------------------------------------
// 3. River Water Shader (port of Current.usf)
// ---------------------------------------------------------------------------
fragment float4 riverFragment(TerrainOut in [[stage_in]],
                              constant FrameUniforms& u [[buffer(0)]]) {
    float2 uv = float2(in.worldPos.x, in.worldPos.z);
    float clock = u.cameraPos.w;
    float2 q = float2(uv.x + noise2(uv * 0.024) * 4.0, uv.y - clock * 0.79);
    float2 w = spin2(q * 0.071);
    float shear = noise2(w + clock * 0.01) - 0.5;
    float pixel = max(length(dfdx(q)), length(dfdy(q)));
    float a = noise2(q * float2(1.3, 4.4) + shear * 3.0 + clock * 0.12) - 0.5;
    float b = noise2(spin2(q * float2(3.7, 11.1)) + clock * 0.43) - 0.5;
    float c = noise2(q * float2(0.24, 0.88) + shear * 2.0 + clock * 0.17) - 0.5;
    float ripples = (a + 0.53 * b) * (1.0 - smoothstep(0.09, 1.6, pixel)) + 0.45 * c;

    float3 Eye = normalize(u.cameraPos.xyz - in.worldPos);
    float nd = saturate(abs(Eye.y) + 0.16 * ripples);
    float fres = 0.055 + 0.56 * pow(1.0 - nd, 5.1);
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
    float rippledShade = fbm2(float2(uv.y * 0.183 + shear, 0.032 * uv.x) + ripples * 0.57);
    col *= 1.0 - shoreShadow * 0.46 * saturate(rippledShade * 2.1);

    float mood = u.sunDir.w;
    float3 moodTint = (mood > 0.5 && mood < 1.5) ? float3(1.12, 0.85, 0.66) :
                      (mood > 1.5 && mood < 2.5) ? float3(0.22, 0.30, 0.48) :
                                                   float3(0.84, 0.96, 1.00);
    col *= moodTint * 0.92;
    col = applyHeightFog(col, in.worldPos, u);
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

struct InstanceData {
    float4x4 model;
    float4x4 normalMat;
};

struct InstOut {
    float4 position [[position]];
    float3 worldPos;
    float3 normal;
    float2 uv;
};

vertex InstOut instVertex(MeshVertex in [[stage_in]],
                          constant FrameUniforms& u [[buffer(0)]],
                          const device InstanceData* instances [[buffer(1)]],
                          uint iid [[instance_id]]) {
    InstanceData inst = instances[iid];
    float4 wp = inst.model * float4(in.pos, 1.0);
    InstOut o;
    o.worldPos = wp.xyz;
    o.normal = normalize((inst.normalMat * float4(in.normal, 0.0)).xyz);
    o.uv = in.uv;
    o.position = u.viewProj * wp;
    return o;
}

vertex float4 instShadowVertex(MeshVertex in [[stage_in]],
                               constant FrameUniforms& u [[buffer(0)]],
                               const device InstanceData* instances [[buffer(1)]],
                               uint iid [[instance_id]]) {
    float4 wp = instances[iid].model * float4(in.pos, 1.0);
    return u.shadowViewProj * wp;
}

fragment float4 instFragment(InstOut in [[stage_in]],
                             constant FrameUniforms& u [[buffer(0)]],
                             constant BatchUniforms& b [[buffer(1)]],
                             texture2d<float> concreteDiff [[texture(0)]],
                             texture2d<float> concreteRough [[texture(1)]],
                             texture2d<float> asphaltDiff [[texture(2)]],
                             depth2d<float> shadowMap [[texture(3)]],
                             sampler repSamp [[sampler(0)]],
                             sampler shadowSamp [[sampler(1)]]) {
    float3 N = normalize(in.normal);
    float3 V = normalize(u.cameraPos.xyz - in.worldPos);
    float3 albedo = b.color.rgb;
    float roughness = b.color.a;
    float metallic = b.params.x;
    float age = b.params.y;
    int kind = int(b.params.z + 0.5);
    float3 wp = in.worldPos;
    float clock = u.cameraPos.w;

    // Kind 1: EquipmentFinish (port of metal.usf)
    if (kind == 1) {
        float pixel = max(length(dfdx(wp)), length(dfdy(wp)));
        float runoff = noise3(wp * float3(12.0, 1.25, 12.0)) - 0.5;
        float clouds = noise3(wp * 1.26) - 0.5;
        float speckle = (noise3(wp * 58.0) - 0.5) * (1.0 - smoothstep(0.006, 0.044, pixel));
        float up = saturate(N.y);
        float pattern = clouds * 0.7 + runoff * (1.0 - up) * 0.48 + speckle * 0.92;
        float dust = age * saturate(up + clouds) * 0.07;
        albedo = mix(albedo * (1.0 + age * pattern), float3(0.54, 0.48, 0.39), dust);
        roughness = clamp(roughness + age * (pattern * 0.44 + up * 0.24), 0.12, 0.97);
    }
    // Kind 2: ReactorFinish / Architectural Concrete & Cladding (port of reactor.usf)
    else if (kind == 2) {
        float2 wall = abs(N.y) > 0.7 ? wp.xz : float2(abs(N.x) > abs(N.z) ? wp.z : wp.x, wp.y);
        if (abs(age - 6.0) < 0.1) {
            // Natural draft cooling tower continuous hyperboloid circumference
            wall = float2(in.uv.x * 185.0, in.uv.y * 116.0);
        }
        float2 stoneUV = wall * 0.125;
        float3 rock = concreteDiff.sample(repSamp, stoneUV).rgb;
        float grit = concreteRough.sample(repSamp, stoneUV).g;
        float large = fbm2(wall * 0.13) - 0.5;
        float streak = fbm2(wall * float2(3.3, 0.21)) - 0.5;
        float rain = fbm2(wall * float2(1.13, 0.074)) - 0.5;
        float pixel = max(length(dfdx(wall)), length(dfdy(wall)));
        if (abs(age - 6.0) < 0.1) {
            float2 form = wall / float2(2.0, 1.52);
            float2 edgeDist = abs(fract(form + 0.5) - 0.5) * float2(2.0, 1.52);
            float2 cellID = floor(form);
            float vertical = noise2(wall * float2(0.93, 0.039) + 17.0) - 0.5;
            float cloud = fbm2(wall * 0.054) - 0.5;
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
            float ripple = noise2(wp.xz * float2(3.6, 12.0) + clock * 1.6);
            float eddy = fbm2(wp.xz * 0.6 + clock * 0.22);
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
            // Corrugated cladding or roof skin
            float flute = fract(wall.x * 3.8);
            float lip = smoothstep(0.19, 0.26, flute) - smoothstep(0.7, 0.77, flute);
            albedo *= 0.96 + 0.26 * large + 0.2 * streak + (0.5 - lip) * 0.16 * (1.0 - smoothstep(0.04, 0.25, pixel));
        }
    }
    // Kind 3: Paving / Asphalt
    else if (kind == 3) {
        float3 tar = asphaltDiff.sample(repSamp, wp.xz * 0.09).rgb;
        float grain = fbm2(wp.xz * 0.18) - 0.5;
        albedo *= (0.72 + tar * 1.15) * (0.95 + 0.18 * grain);
        roughness = 0.88;
    }
    // Kind 4: Precast Concrete
    else if (kind == 4) {
        float3 rock = concreteDiff.sample(repSamp, (wp.xz + wp.y) * 0.11).rgb;
        albedo *= 0.78 + dot(rock, float3(0.3, 0.55, 0.15)) * 0.72;
        roughness = 0.86;
    }
    // Kind 5: Lamp / Emissive Fixture
    else if (kind == 5) {
        float mood = u.sunDir.w;
        float pwr = (mood > 1.5 && mood < 2.5) ? 5.2 : (mood > 0.5 && mood < 1.5) ? 2.4 : 1.1;
        float3 em = albedo * pwr;
        em = applyHeightFog(em, wp, u);
        return float4(acesFilm(em), 1.0);
    }
    // Kind 6: Cooling Water Basin / River Intake Surface (port of CoolingWater.usf)
    else if (kind == 6) {
        float2 delta = wp.xz - b.waterOrigin.xy;
        float2 ax = b.waterOrigin.zw;
        float2 local = float2(dot(delta, ax), dot(delta, float2(-ax.y, ax.x)));
        float wKind = b.waterState.x;
        float active = b.waterState.y;
        float phase = b.waterState.z;
        float2 dir = float2(-1.0, 0.0);
        float foam = 0.0;
        if (wKind > 3.5) {
            bool intake = local.y > 0.0;
            dir.x = intake ? -1.0 : 1.0;
            float x = local.x;
            float z = abs(local.y) - 3.83;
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
        float edge = fbm2(stream * 0.69);
        float rip = noise2(stream * float2(4.1, 1.9) + edge * 2.0) - 0.5;
        float detail = noise2(stream * float2(11.1, 4.7) + rip * 0.67) - 0.5;
        float wave = (0.32 + 0.68 * active) * (rip + 0.61 * detail);
        float3 water = mix(float3(0.016, 0.115, 0.126), float3(0.041, 0.24, 0.237), edge) + wave * 0.065;
        float patches = smoothstep(0.46, 0.72, edge + 0.36 * rip + 0.14 * detail);
        float white = saturate((foam * (0.49 + 0.83 * patches + 0.43 * detail) + 0.29 * patches) * active);
        water = mix(water, float3(0.57, 0.73, 0.714), white);
        water += float3(0.24, 0.38, 0.48) * pow(1.0 - saturate(abs(V.y)), 3.0);
        albedo = water;
        roughness = 0.22 + 0.21 * white;
        metallic = 0.08;
    }
    // Kind 7: Heliostat Mirror
    else if (kind == 7) {
        metallic = 0.92;
        roughness = 0.09;
    }
    // Kind 8: Solar Receiver Panel (warm glowing flux)
    else if (kind == 8) {
        float3 glow = albedo * (u.sunDir.w > 1.5 && u.sunDir.w < 2.5 ? 0.35 : 2.1);
        glow = applyHeightFog(glow, wp, u);
        return float4(acesFilm(glow), 1.0);
    }
    // Kind 9: Grating / Passage
    else if (kind == 9) {
        float2 g = fract(wp.xz * 7.5);
        float hole = step(0.18, g.x) * step(0.18, g.y);
        albedo = mix(albedo * 0.55, albedo * 1.1, hole);
        roughness = 0.52;
        metallic = 0.45;
    }

    float shadow = sampleShadow(wp, N, u, shadowMap, shadowSamp);
    float3 lit = evalLighting(wp, N, V, albedo, roughness, metallic, shadow, u);
    lit = applyHeightFog(lit, wp, u);
    return float4(acesFilm(lit), 1.0);
}

// ---------------------------------------------------------------------------
// 5. Foliage / Woodland Tree Shader (instanced with vertex color & leaf alpha)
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
    InstanceData inst = instances[iid];
    float3 localPos = in.pos;
    // Gentle breeze sway on upper crown
    float sway = max(0.0, localPos.y - 0.18);
    float phase = u.cameraPos.w * 1.35 + float(iid % 97) * 0.73;
    localPos.x += sin(phase) * sway * 0.012;
    localPos.z += cos(phase * 0.83) * sway * 0.010;
    float4 wp = inst.model * float4(localPos, 1.0);
    TreeOut o;
    o.worldPos = wp.xyz;
    o.normal = normalize((inst.normalMat * float4(in.normal, 0.0)).xyz);
    o.uv = in.uv;
    o.color = in.color;
    o.seed = fract(float(iid) * 0.61803398875);
    o.position = u.viewProj * wp;
    return o;
}

vertex float4 treeShadowVertex(TreeVertex in [[stage_in]],
                               constant FrameUniforms& u [[buffer(0)]],
                               const device InstanceData* instances [[buffer(1)]],
                               uint iid [[instance_id]]) {
    float4 wp = instances[iid].model * float4(in.pos, 1.0);
    return u.shadowViewProj * wp;
}

fragment float4 treeFragment(TreeOut in [[stage_in]],
                             bool frontFace [[front_facing]],
                             constant FrameUniforms& u [[buffer(0)]],
                             constant int& treeMode [[buffer(1)]],
                             texture2d<float> leafDiff [[texture(0)]],
                             texture2d<float> leafAlpha [[texture(1)]],
                             texture2d<float> needleDiff [[texture(2)]],
                             texture2d<float> needleAlpha [[texture(3)]],
                             depth2d<float> shadowMap [[texture(4)]],
                             sampler clampSamp [[sampler(0)]],
                             sampler shadowSamp [[sampler(1)]]) {
    float3 col = in.color.rgb;
    float2 uv = in.uv;

    // Exact port of Canopy.usf & Forest.usf
    if (treeMode == 0) {
        if (uv.x < -0.3) {
            // Wood trunk/branches
            float grain = noise2(float2(in.worldPos.x + in.worldPos.z * 0.69, in.worldPos.y * 0.52) * 3.0);
            col *= (0.72 + 0.55 * grain);
        } else {
            float3 hue = mix(float3(0.64, 0.89, 0.91), float3(1.15, 1.06, 0.67), in.seed);
            float3 tint = col * hue * mix(0.86, 1.17, in.seed);
            if (uv.x > 1.5) {
                bool fir = uv.x > 3.5;
                float2 coord = float2(fract(uv.x), uv.y);
                float a = fir ? needleAlpha.sample(clampSamp, coord).r : leafAlpha.sample(clampSamp, coord).r;
                float dist = saturate(26.0 * max(length(dfdx(coord)), length(dfdy(coord))));
                float mask = a * (fir ? 2.6 : 1.35) + dist * (fir ? 0.18 : 0.105);
                if (mask < 0.30) discard_fragment();
                float3 photo = fir ? needleDiff.sample(clampSamp, coord).rgb : leafDiff.sample(clampSamp, coord).rgb;
                col = tint * (0.66 + min(photo * 2.55, 0.83));
            } else {
                float2 p = float2(in.worldPos.x + 0.68 * in.worldPos.z, in.worldPos.y - 0.31 * in.worldPos.z);
                float n = noise2(p * 3.32), n2 = noise2(p * 11.7);
                col = tint * (0.63 + n * 0.42 + 0.21 * n2);
            }
        }
    } else if (treeMode == 1) {
        // Forest.usf + natural mountain woodland variety
        float m = noise2(float2(in.worldPos.x - in.worldPos.z * 0.51, in.worldPos.y + 0.34 * in.worldPos.z) * 0.69);
        float3 hue = mix(float3(0.76, 0.90, 0.86), float3(1.08, 0.96, 0.68), in.seed);
        col = col * hue * (0.64 + 0.24 * m + 0.22 * in.seed);
    } else if (treeMode == 2) {
        float n = fbm2(in.worldPos.xz * 0.25 + in.worldPos.y * 0.35);
        col *= 0.72 + 0.56 * n;
    }

    float3 N = normalize(frontFace ? in.normal : -in.normal);
    float shadow = sampleShadow(in.worldPos, N, u, shadowMap, shadowSamp);
    float wrapNL = saturate((dot(N, u.sunDir.xyz) + 0.42) / 1.42);
    float3 lit = col * (u.sunColor.rgb * wrapNL * shadow * 0.48 + u.fillColor.rgb * 0.24 +
                        mix(u.skyHorizon.rgb * 0.36, u.skyZenith.rgb * 0.54, N.y * 0.5 + 0.5) * u.ambientColor.rgb * 0.56);
    lit = applyHeightFog(lit, in.worldPos, u);
    return float4(acesFilm(lit), 1.0);
}

// ---------------------------------------------------------------------------
// 6. Swept Pipework Shader (pipes + CoolingWater moving bands)
// ---------------------------------------------------------------------------
struct PipeVertex {
    float3 pos [[attribute(0)]];
    float3 normal [[attribute(1)]];
    float2 uv [[attribute(2)]];   // x = length in m, y = angle 0..1
    float2 meta [[attribute(3)]]; // x = radius, y = skin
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
                             sampler shadowSamp [[sampler(0)]]) {
    float3 N = normalize(in.normal);
    float3 V = normalize(u.cameraPos.xyz - in.worldPos);
    float3 albedo = b.color.rgb;
    float roughness = 0.38;
    float metallic = 0.22;

    // Cooling water pipe pulse bands (port of CoolingWater.usf pipe branch)
    if (b.waterState.w > 0.5) {
        float active = b.waterState.y;
        float phase = b.waterState.z;
        float d = in.uv.x - phase;
        float cycle = fract(d / 9.0);
        float front = 0.5 - abs(cycle - 0.5);
        float pulse = (1.0 - smoothstep(0.026, 0.065, front)) + 0.42 * (1.0 - smoothstep(0.025, 0.20, front));
        float strand = noise2(float2(d * 0.79, sin(in.uv.y * 6.28318) * 3.4));
        float3 paint = albedo * (1.0 - active * (0.22 - 0.25 * strand));
        float3 glint = mix(albedo, float3(0.85, 0.97, 0.98), 0.63);
        albedo = paint + active * glint * pulse * 0.85;
        roughness = 0.36 - 0.14 * active;
    } else {
        // Subtle pipe cladding lap seams every 1.2m
        float seam = 1.0 - smoothstep(0.015, 0.04, abs(fract(in.uv.x / 1.2 + 0.5) - 0.5));
        albedo *= (1.0 - seam * 0.12);
    }

    float shadow = sampleShadow(in.worldPos, N, u, shadowMap, shadowSamp);
    float3 lit = evalLighting(in.worldPos, N, V, albedo, roughness, metallic, shadow, u);
    if (b.params.w > 0.5) {
        // Selected pipe bright highlight
        lit += albedo * 0.45;
    }
    lit = applyHeightFog(lit, in.worldPos, u);
    return float4(acesFilm(lit), 1.0);
}

// ---------------------------------------------------------------------------
// 7. Process Flow Streamlines Shader (port of ProcessFlow.usf)
// ---------------------------------------------------------------------------
struct StreamVertex {
    float3 pos [[attribute(0)]];
    float2 uv [[attribute(1)]];       // x = arc length (m), y = angle 0..1
    float2 progress [[attribute(2)]]; // x = 0..1 progress, y = seed
    float4 dye [[attribute(3)]];      // r = service/10, g = mode/10, b = flux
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
                               constant FrameUniforms& u [[buffer(0)]]) {
    float service = floor(in.dye.r * 10.0 + 0.5);
    float mode = floor(in.dye.g * 10.0 + 0.5);
    float flux = saturate(in.dye.b);
    float progress = in.progress.x;
    float seed = in.progress.y;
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
    float pixel = fwidth(path);
    float fade = smoothstep(0.1, 0.54, pixel);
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
        float f = fbm2(ripple + spin2(ripple) * 0.53);
        alpha = (0.07 + 0.27 * smoothstep(0.24, 0.82, f)) * (0.52 + 0.48 * trail);
        color = mix(tint, head, 0.27 + 0.53 * f);
    }
    if (mode > 0.5) {
        alpha *= smoothstep(0.0, 0.035, progress) * (1.0 - smoothstep(0.93, 1.0, progress));
    }
    float finalAlpha = saturate(alpha) * (0.65 + 0.35 * flux);
    if (finalAlpha < 0.01) discard_fragment();
    color = applyHeightFog(color, in.worldPos, u);
    return float4(acesFilm(color), finalAlpha);
}

// ---------------------------------------------------------------------------
// 8. Cooling Plume & Falling Rain Curtain Shader (port of CoolingMist.usf)
// ---------------------------------------------------------------------------
struct MistVertex {
    float3 pos [[attribute(0)]];
    float2 uv [[attribute(1)]];
    float4 color [[attribute(2)]]; // r = alpha, g = seed, b = rainFlag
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
                             constant FrameUniforms& u [[buffer(0)]]) {
    float2 p = in.uv;
    float seed = in.color.g * 73.0;
    float clock = u.cameraPos.w;

    if (in.color.b > 0.5) {
        float drop = sqrt(saturate(1.0 - p.y) + 0.07);
        float dist = p.x + seed;
        float spread = noise2(float2(dist * 2.0, clock * 0.52)) - 0.5;
        float2 rain = float2(dist * 10.0 + 0.35 * spread, drop * 7.0 - clock * 6.8);
        float streak = noise2(rain) + 0.49 * noise2(rain * float2(2.37, 1.39) + 18.0);
        float sheet = noise2(float2(dist * 1.04, drop * 2.0 - clock * 2.1));
        float splash = 1.0 - smoothstep(0.04, 0.29, p.y + 0.1 * spread);
        float alpha = (smoothstep(0.27, 1.38, streak) * (0.29 + 0.57 * sheet) + splash * 0.26) * in.color.r;
        if (alpha < 0.01) discard_fragment();
        float3 water = mix(float3(0.083, 0.23, 0.245), float3(0.68, 0.79, 0.77), saturate(0.58 * streak + 0.42 * splash));
        water *= u.ambientColor.rgb;
        water = applyHeightFog(water, in.worldPos, u);
        return float4(acesFilm(water), saturate(alpha));
    }

    float2 q = p * 2.0 - 1.0;
    float t = clock * 0.17;
    float2 a = q * 1.88 + float2(seed, t);
    float2 bend = float2(noise2(a + 3.1), noise2(spin2(a) + 13.0)) - 0.5;
    float billow = fbm2(a + 1.43 * bend + float2(0.0, t * 0.68));
    float detail = noise2(a * 5.4 + 3.8 * bend + seed);
    float r = length(q + bend * 0.23);
    float alpha = (1.0 - smoothstep(0.09, 1.0, r + 0.46 * (0.49 - billow))) * (1.0 - smoothstep(0.83, 1.0, length(q)));
    alpha *= saturate(0.12 + 0.94 * billow + 0.20 * detail) * in.color.r;
    if (alpha < 0.008) discard_fragment();

    float lit = saturate(0.39 + 0.50 * billow - 0.21 * q.y - 0.12 * q.x + 0.12 * detail);
    float3 shadowTint = mix(float3(0.33, 0.403, 0.484), u.skyHorizon.rgb * 0.55, 0.35);
    float3 sunTint = mix(float3(1.15, 1.16, 1.13), u.sunColor.rgb * 0.42 + float3(0.65), 0.45);
    float3 cloud = mix(shadowTint, sunTint, lit) * u.ambientColor.rgb;
    cloud = applyHeightFog(cloud, in.worldPos, u);
    return float4(acesFilm(cloud), saturate(alpha));
}
