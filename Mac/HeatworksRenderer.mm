#import "HeatworksRenderer.h"
#import "ValleyBuilder.h"
#import <AVFoundation/AVFoundation.h>
#import <CoreGraphics/CoreGraphics.h>
#import <ImageIO/ImageIO.h>
#import <simd/simd.h>
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <mutex>
#include <unordered_map>
#include <vector>

#include "../Hall/Source/HeatworksHall/YardAudio.h"

namespace {

constexpr double kPi = 3.14159265358979323846;
constexpr double kTau = 2.0 * kPi;

struct MeshVertexCPU {
    simd_float3 pos;
    simd_float3 normal;
    simd_float2 uv;
};

struct PipeVertexCPU {
    simd_float3 pos;
    simd_float3 normal;
    simd_float2 uv;
    simd_float2 meta;
};

struct StreamVertexCPU {
    simd_float3 pos;
    simd_float2 uv;
    simd_float2 progress;
    simd_float4 dye;
};

struct MistVertexCPU {
    simd_float3 pos;
    simd_float2 uv;
    simd_float4 color;
};

struct FrameUniformsCPU {
    simd_float4x4 viewProj;
    simd_float4x4 shadowViewProj;
    simd_float4 cameraPos;
    simd_float4 sunDir;
    simd_float4 sunColor;
    simd_float4 fillDir;
    simd_float4 fillColor;
    simd_float4 bounceDir;
    simd_float4 bounceColor;
    simd_float4 ambientColor;
    simd_float4 fogColor;
    simd_float4 fogParams;
    simd_float4 dirFogColor;
    simd_float4 skyZenith;
    simd_float4 skyHorizon;
    simd_float4 waterParams;
    simd_float4 waterAxis;
    simd_float4 localLights[28];
    int32_t localLightCount;
    int32_t _pad0, _pad1, _pad2;
};

struct BatchUniformsCPU {
    simd_float4 color;
    simd_float4 params;
    simd_float4 waterOrigin;
    simd_float4 waterState;
};

struct ShapeGPU {
    id<MTLBuffer> vb;
    id<MTLBuffer> ib;
    uint32_t indexCount;
};

struct BatchGPU {
    int32_t layer;
    int32_t shape;
    uint32_t tint;
    int32_t foliageTag; // -1 if normal shape, 0..2 if SitePlant
    int32_t waterLoop;  // -1 if not cooling water, 0..8 if cooling water basin
    BatchUniformsCPU uniforms;
    id<MTLBuffer> instanceBuffer;
    uint32_t instanceCount;
    uint32_t instanceCapacity;
    simd_float3 layerOffset;
};

struct PipeSectionGPU {
    uint32_t colorKey;
    int32_t waterLoop;
    bool isWater;
    bool isSelected;
    id<MTLBuffer> vb;
    id<MTLBuffer> ib;
    uint32_t indexCount;
    simd_float3 linearColor;
};

struct DriveState {
    double angle = 0, speed = 0, target = 0, accel = 1, brake = 1;
};

struct MovingPart {
    int64_t driveId;
    simd_float3 pivot;
    simd_float3 axis;
    simd_float3 restPos;
    simd_quatf restQuat;
};

struct LocalVehicle {
    int32_t lane;
    simd_float3 localPos;
    simd_quatf localQuat;
};

struct VaporParticle {
    simd_float3 origin, velocity, wind;
    double age, life, size;
    float density, seed;
};

struct WaterLoopState {
    std::vector<VaporParticle> vapor;
    float signal[26] = {};
    double emission[112] = {};
    double runFraction = 0, travel = 0, lastVelocity = 0;
    bool changed = false;
    id<MTLBuffer> mistVB;
    id<MTLBuffer> mistIB;
    uint32_t mistIndexCount = 0;
};

struct SimpleRand {
    uint32_t s = 24681;
    float frand() {
        s = s * 196314165u + 907633515u;
        uint32_t bits = 0x3F800000u | (s >> 9);
        float f;
        std::memcpy(&f, &bits, sizeof(f));
        return f - 1.0f;
    }
    float range(float a, float b) { return a + (b - a) * frand(); }
};

inline float srgbToLin(uint8_t c) {
    float s = float(c) / 255.0f;
    return (s <= 0.04045f) ? (s / 12.92f) : std::pow((s + 0.055f) / 1.055f, 2.4f);
}

inline simd_float3 hexToLinear(uint32_t hex) {
    return simd_make_float3(srgbToLin((hex >> 16) & 255),
                            srgbToLin((hex >> 8) & 255),
                            srgbToLin(hex & 255));
}

inline simd_float3 ueRotatorToThreeDir(double pitchDeg, double yawDeg) {
    // UE FRotator(Pitch, Yaw, 0).Vector():
    // ue = (cos(p)*cos(y), cos(p)*sin(y), sin(p))
    // UE -> Three.js: (uy, uz, -ux)
    double p = pitchDeg * kPi / 180.0;
    double y = yawDeg * kPi / 180.0;
    double ux = std::cos(p) * std::cos(y);
    double uy = std::cos(p) * std::sin(y);
    double uz = std::sin(p);
    return simd_normalize(simd_make_float3(float(uy), float(uz), float(-ux)));
}

inline simd_float4x4 makeLookAtRH(simd_float3 eye, simd_float3 forward, simd_float3 upRef) {
    simd_float3 f = simd_normalize(forward);
    simd_float3 r = simd_normalize(simd_cross(f, upRef));
    simd_float3 u = simd_cross(r, f);
    simd_float4x4 m = matrix_identity_float4x4;
    m.columns[0] = simd_make_float4(r.x, u.x, -f.x, 0.0f);
    m.columns[1] = simd_make_float4(r.y, u.y, -f.y, 0.0f);
    m.columns[2] = simd_make_float4(r.z, u.z, -f.z, 0.0f);
    m.columns[3] = simd_make_float4(-simd_dot(r, eye), -simd_dot(u, eye), simd_dot(f, eye), 1.0f);
    return m;
}

inline simd_float4x4 makePerspectiveRH(float hfovDeg, float aspect, float nearZ, float farZ, float shiftX, float shiftY) {
    float hfovRad = std::clamp(hfovDeg, 3.0f, 155.0f) * float(kPi) / 180.0f;
    float fx = 1.0f / std::tan(hfovRad * 0.5f);
    float fy = fx * aspect;
    float zRange = farZ - nearZ;
    simd_float4x4 p{};
    p.columns[0] = simd_make_float4(fx, 0, 0, 0);
    p.columns[1] = simd_make_float4(0, fy, 0, 0);
    p.columns[2] = simd_make_float4(shiftX, shiftY, -farZ / zRange, -1.0f);
    p.columns[3] = simd_make_float4(0, 0, -(farZ * nearZ) / zRange, 0.0f);
    return p;
}

inline simd_float4x4 makeOrthoRH(float orthoW, float aspect, float nearZ, float farZ, float shiftX, float shiftY) {
    float halfW = orthoW * 0.5f;
    float halfH = (orthoW / std::max(aspect, 0.01f)) * 0.5f;
    float zRange = farZ - nearZ;
    simd_float4x4 p{};
    p.columns[0] = simd_make_float4(1.0f / halfW, 0, 0, 0);
    p.columns[1] = simd_make_float4(0, 1.0f / halfH, 0, 0);
    p.columns[2] = simd_make_float4(0, 0, -1.0f / zRange, 0);
    p.columns[3] = simd_make_float4(-shiftX, -shiftY, -nearZ / zRange, 1.0f);
    return p;
}

inline simd_float4x4 makeTRS(simd_float3 pos, simd_quatf q, simd_float3 scale) {
    simd_float3x3 R = simd_matrix3x3(q);
    simd_float4x4 M{};
    M.columns[0] = simd_make_float4(R.columns[0] * scale.x, 0.0f);
    M.columns[1] = simd_make_float4(R.columns[1] * scale.y, 0.0f);
    M.columns[2] = simd_make_float4(R.columns[2] * scale.z, 0.0f);
    M.columns[3] = simd_make_float4(pos, 1.0f);
    return M;
}

inline simd_float4x4 makeNormalMat(simd_quatf q, simd_float3 scale) {
    simd_float3x3 R = simd_matrix3x3(q);
    simd_float3 invS = simd_make_float3(
        std::abs(scale.x) > 1e-6f ? 1.0f / scale.x : 1.0f,
        std::abs(scale.y) > 1e-6f ? 1.0f / scale.y : 1.0f,
        std::abs(scale.z) > 1e-6f ? 1.0f / scale.z : 1.0f);
    simd_float4x4 M{};
    M.columns[0] = simd_make_float4(R.columns[0] * invS.x, 0.0f);
    M.columns[1] = simd_make_float4(R.columns[1] * invS.y, 0.0f);
    M.columns[2] = simd_make_float4(R.columns[2] * invS.z, 0.0f);
    M.columns[3] = simd_make_float4(0, 0, 0, 1);
    return M;
}

// Procedural basic & lathe shapes in Three.js Y-up RH local space (1 unit = 1 metre)
ShapeGPU UploadMesh(id<MTLDevice> device, const std::vector<MeshVertexCPU>& v, const std::vector<uint32_t>& idx) {
    ShapeGPU s{};
    s.vb = [device newBufferWithBytes:v.data() length:v.size() * sizeof(MeshVertexCPU) options:MTLResourceStorageModeShared];
    s.ib = [device newBufferWithBytes:idx.data() length:idx.size() * sizeof(uint32_t) options:MTLResourceStorageModeShared];
    s.indexCount = uint32_t(idx.size());
    return s;
}

ShapeGPU BuildBox(id<MTLDevice> device) {
    std::vector<MeshVertexCPU> v;
    std::vector<uint32_t> idx;
    struct Face { simd_float3 n, u, w; };
    Face faces[6] = {
        {{ 1, 0, 0}, { 0, 0,-1}, { 0, 1, 0}},
        {{-1, 0, 0}, { 0, 0, 1}, { 0, 1, 0}},
        {{ 0, 1, 0}, { 1, 0, 0}, { 0, 0,-1}},
        {{ 0,-1, 0}, { 1, 0, 0}, { 0, 0, 1}},
        {{ 0, 0, 1}, { 1, 0, 0}, { 0, 1, 0}},
        {{ 0, 0,-1}, {-1, 0, 0}, { 0, 1, 0}},
    };
    for (int f = 0; f < 6; ++f) {
        uint32_t base = uint32_t(v.size());
        simd_float3 n = faces[f].n, u = faces[f].u, w = faces[f].w;
        simd_float2 uvs[4] = {{0,0},{1,0},{1,1},{0,1}};
        float su[4] = {-0.5f, 0.5f, 0.5f, -0.5f};
        float sw[4] = {-0.5f, -0.5f, 0.5f, 0.5f};
        for (int k = 0; k < 4; ++k) {
            v.push_back({n * 0.5f + u * su[k] + w * sw[k], n, uvs[k]});
        }
        idx.insert(idx.end(), {base, base + 1, base + 2, base, base + 2, base + 3});
    }
    return UploadMesh(device, v, idx);
}

ShapeGPU BuildCylinder(id<MTLDevice> device, int sides = 32) {
    std::vector<MeshVertexCPU> v;
    std::vector<uint32_t> idx;
    for (int i = 0; i <= sides; ++i) {
        float t = float(kTau * i / sides);
        float s = std::sin(t), c = -std::cos(t);
        simd_float3 n = simd_make_float3(s, 0, c);
        v.push_back({simd_make_float3(s * 0.5f, -0.5f, c * 0.5f), n, {float(i) / sides, 0}});
        v.push_back({simd_make_float3(s * 0.5f,  0.5f, c * 0.5f), n, {float(i) / sides, 1}});
        if (i > 0) {
            uint32_t k = uint32_t(v.size());
            idx.insert(idx.end(), {k - 4, k - 2, k - 3, k - 2, k - 1, k - 3});
        }
    }
    // Top & bottom caps
    for (int cap = 0; cap < 2; ++cap) {
        float y = cap ? 0.5f : -0.5f;
        simd_float3 n = simd_make_float3(0, cap ? 1.0f : -1.0f, 0);
        uint32_t center = uint32_t(v.size());
        v.push_back({simd_make_float3(0, y, 0), n, {0.5f, 0.5f}});
        for (int i = 0; i <= sides; ++i) {
            float t = float(kTau * i / sides);
            float s = std::sin(t), c = -std::cos(t);
            v.push_back({simd_make_float3(s * 0.5f, y, c * 0.5f), n, {0.5f + s * 0.5f, 0.5f + c * 0.5f}});
            if (i > 0) {
                uint32_t cur = uint32_t(v.size()) - 1;
                if (cap) idx.insert(idx.end(), {center, cur, cur - 1});
                else     idx.insert(idx.end(), {center, cur - 1, cur});
            }
        }
    }
    return UploadMesh(device, v, idx);
}

ShapeGPU BuildSphere(id<MTLDevice> device, int segs = 24, int rings = 16) {
    std::vector<MeshVertexCPU> v;
    std::vector<uint32_t> idx;
    for (int r = 0; r <= rings; ++r) {
        float phi = float(kPi * r / rings);
        float y = std::cos(phi), sr = std::sin(phi);
        for (int s = 0; s <= segs; ++s) {
            float th = float(kTau * s / segs);
            simd_float3 n = simd_make_float3(sr * std::sin(th), y, -sr * std::cos(th));
            v.push_back({n * 0.5f, n, {float(s) / segs, float(r) / rings}});
        }
    }
    int stride = segs + 1;
    for (int r = 0; r < rings; ++r) {
        for (int s = 0; s < segs; ++s) {
            uint32_t a = r * stride + s, b = a + 1, c = a + stride, d = c + 1;
            idx.insert(idx.end(), {a, b, c, b, d, c});
        }
    }
    return UploadMesh(device, v, idx);
}

ShapeGPU BuildCone(id<MTLDevice> device, int sides = 32) {
    std::vector<MeshVertexCPU> v;
    std::vector<uint32_t> idx;
    float ny = 0.5f / std::hypot(0.5f, 1.0f), nr = 1.0f / std::hypot(0.5f, 1.0f);
    for (int i = 0; i <= sides; ++i) {
        float t = float(kTau * i / sides);
        float s = std::sin(t), c = -std::cos(t);
        simd_float3 n = simd_make_float3(s * nr, ny, c * nr);
        v.push_back({simd_make_float3(s * 0.5f, -0.5f, c * 0.5f), n, {float(i) / sides, 0}});
        v.push_back({simd_make_float3(0, 0.5f, 0), n, {float(i) / sides, 1}});
        if (i > 0) {
            uint32_t k = uint32_t(v.size());
            idx.insert(idx.end(), {k - 4, k - 2, k - 3});
        }
    }
    uint32_t center = uint32_t(v.size());
    v.push_back({simd_make_float3(0, -0.5f, 0), {0, -1, 0}, {0.5f, 0.5f}});
    for (int i = 0; i <= sides; ++i) {
        float t = float(kTau * i / sides);
        float s = std::sin(t), c = -std::cos(t);
        v.push_back({simd_make_float3(s * 0.5f, -0.5f, c * 0.5f), {0, -1, 0}, {0.5f + s * 0.5f, 0.5f + c * 0.5f}});
        if (i > 0) {
            uint32_t cur = uint32_t(v.size()) - 1;
            idx.insert(idx.end(), {center, cur - 1, cur});
        }
    }
    return UploadMesh(device, v, idx);
}

// Exact port of AHallHUD::Turn converted to Three.js RH (uy, uz, -ux)
struct Vec2D { double X, Y; };
ShapeGPU TurnShape(id<MTLDevice> device, const std::vector<Vec2D>& P, int Sides = 48, bool TowerUV = false, double SweepFraction = 1.0) {
    std::vector<MeshVertexCPU> v;
    std::vector<uint32_t> idx;
    auto norm2 = [](Vec2D a) {
        double l = std::hypot(a.X, a.Y);
        return l > 1e-9 ? Vec2D{a.X / l, a.Y / l} : Vec2D{0, 1};
    };
    for (int j = 1; j < int(P.size()); ++j) {
        Vec2D D = norm2({P[j].X - P[j - 1].X, P[j].Y - P[j - 1].Y});
        uint32_t prev[2] = {0, 0};
        for (int i = 0; i <= Sides; ++i) {
            double t = (SweepFraction == 1.0) ? (i * kTau / Sides) : ((double(i) / Sides - 0.5) * SweepFraction * kTau);
            double ct = std::cos(t), st = std::sin(t);
            // UE Radial = (ct, st, 0), UE Up = (0, 0, 1) -> Three.js (st, 0, -ct) and (0, 1, 0)
            simd_float3 radThree = simd_make_float3(float(st), 0.0f, float(-ct));
            simd_float3 upThree = simd_make_float3(0.0f, 1.0f, 0.0f);
            uint32_t cur[2];
            for (int k = 0; k < 2; ++k) {
                int index = j - 1 + k;
                Vec2D V = P[index];
                Vec2D tangent = D;
                if (Sides >= 56 && index > 0 && index + 1 < int(P.size())) {
                    Vec2D A = norm2({V.X - P[index - 1].X, V.Y - P[index - 1].Y});
                    Vec2D Bdir = norm2({P[index + 1].X - V.X, P[index + 1].Y - V.Y});
                    if (A.X * Bdir.X + A.Y * Bdir.Y > 0.82) {
                        tangent = norm2({A.X + Bdir.X, A.Y + Bdir.Y});
                    }
                }
                simd_float3 N = radThree * float(tangent.Y) - upThree * float(tangent.X);
                float nl = simd_length(N);
                if (nl > 1e-6f) N /= nl;
                simd_float3 pos = radThree * float(V.X) + upThree * float(V.Y);
                simd_float2 uv = simd_make_float2(float(double(i) / Sides),
                                                  float(TowerUV ? (V.Y / 116.0) : (double(index) / (P.size() - 1))));
                cur[k] = uint32_t(v.size());
                v.push_back({pos, N, uv});
            }
            if (i > 0) {
                // Flip UE triangle winding for Three.js RH
                if (P[j - 1].X > 0.0) idx.insert(idx.end(), {prev[0], cur[0], prev[1]});
                if (P[j].X > 0.0)     idx.insert(idx.end(), {cur[0], cur[1], prev[1]});
            }
            prev[0] = cur[0];
            prev[1] = cur[1];
        }
    }
    return UploadMesh(device, v, idx);
}

id<MTLTexture> LoadTexture2D(id<MTLDevice> device, NSString* path, BOOL srgb) {
    NSURL* url = [NSURL fileURLWithPath:path];
    CGImageSourceRef src = CGImageSourceCreateWithURL((__bridge CFURLRef)url, nullptr);
    if (!src) {
        NSLog(@"Heatworks: missing texture %@", path);
        return nil;
    }
    CGImageRef img = CGImageSourceCreateImageAtIndex(src, 0, nullptr);
    CFRelease(src);
    if (!img) return nil;

    size_t w = CGImageGetWidth(img);
    size_t h = CGImageGetHeight(img);
    std::vector<uint8_t> rgba(w * h * 4, 255);
    CGColorSpaceRef cs = CGColorSpaceCreateDeviceRGB();
    CGContextRef ctx = CGBitmapContextCreate(rgba.data(), w, h, 8, w * 4, cs,
                                             uint32_t(kCGImageAlphaPremultipliedLast) | uint32_t(kCGBitmapByteOrder32Big));
    CGColorSpaceRelease(cs);
    CGContextDrawImage(ctx, CGRectMake(0, 0, w, h), img);
    CGContextRelease(ctx);
    CGImageRelease(img);

    MTLTextureDescriptor* desc = [MTLTextureDescriptor texture2DDescriptorWithPixelFormat:srgb ? MTLPixelFormatRGBA8Unorm_sRGB : MTLPixelFormatRGBA8Unorm
                                                                                    width:w height:h mipmapped:YES];
    desc.usage = MTLTextureUsageShaderRead;
    id<MTLTexture> tex = [device newTextureWithDescriptor:desc];
    [tex replaceRegion:MTLRegionMake2D(0, 0, w, h) mipmapLevel:0 withBytes:rgba.data() bytesPerRow:w * 4];
    return tex;
}

id<MTLTexture> MakeSolidTexture(id<MTLDevice> device, uint8_t r, uint8_t g, uint8_t b, uint8_t a) {
    uint8_t px[4] = {r, g, b, a};
    MTLTextureDescriptor* desc = [MTLTextureDescriptor texture2DDescriptorWithPixelFormat:MTLPixelFormatRGBA8Unorm width:1 height:1 mipmapped:NO];
    id<MTLTexture> tex = [device newTextureWithDescriptor:desc];
    [tex replaceRegion:MTLRegionMake2D(0, 0, 1, 1) mipmapLevel:0 withBytes:px bytesPerRow:4];
    return tex;
}

double MainRoadGrade(double X) {
    auto rise = [](double t) { t = std::clamp(t, 0.0, 1.0); return t * t * (3.0 - 2.0 * t); };
    return 12.0 * rise((X + 148.0) / 396.0) + 23.0 * rise((X - 986.0) / 474.0);
}

} // namespace

@implementation HeatworksRenderer {
    id<MTLDevice> _device;
    id<MTLCommandQueue> _queue;
    BOOL _isOutdoor;
    NSString* _repoRoot;

    // Pipelines
    id<MTLRenderPipelineState> _skyPipe;
    id<MTLRenderPipelineState> _terrainPipe;
    id<MTLRenderPipelineState> _riverPipe;
    id<MTLRenderPipelineState> _instPipe;
    id<MTLRenderPipelineState> _instShadowPipe;
    id<MTLRenderPipelineState> _treePipe;
    id<MTLRenderPipelineState> _treeShadowPipe;
    id<MTLRenderPipelineState> _pipeworkPipe;
    id<MTLRenderPipelineState> _pipeShadowPipe;
    id<MTLRenderPipelineState> _streamPipe;
    id<MTLRenderPipelineState> _mistPipe;

    id<MTLDepthStencilState> _depthDefault;
    id<MTLDepthStencilState> _depthReadOnly;
    id<MTLDepthStencilState> _depthAlways;

    id<MTLSamplerState> _repSamp;
    id<MTLSamplerState> _clampSamp;
    id<MTLSamplerState> _shadowSamp;

    // Shadow Map
    id<MTLTexture> _shadowMap;

    // Textures
    id<MTLTexture> _skyPhoto;
    id<MTLTexture> _sodTex, _meadowTex, _cragTex, _sodNormTex;
    id<MTLTexture> _asphaltTex, _concreteDiffTex, _concreteRoughTex;
    id<MTLTexture> _leafDiffTex, _leafAlphaTex, _needleDiffTex, _needleAlphaTex;
    id<MTLTexture> _fallbackTex;

    // Valley & Shapes
    ValleySceneGPU _valley;
    std::vector<ShapeGPU> _shapes;

    // Scene Batches keyed by (layer<<32 | shape<<24 | tint)
    std::unordered_map<int64_t, BatchGPU> _batches;
    std::vector<PipeSectionGPU> _pipes;
    std::vector<id<MTLBuffer>> _streamVBs, _streamIBs;
    std::vector<uint32_t> _streamCounts;

    // Camera state
    simd_float3 _camPos;
    simd_float3 _camForward;
    simd_float3 _camRight;
    simd_float3 _camUp;
    float _camFov; // >0 persp hfov deg, <0 -orthoWidth
    float _camShiftX, _camShiftY;
    float _camAspect;
    bool _showValley;
    bool _hasCamera;

    // Lighting mood (0=day, 1=evening, 2=night, 3=overcast)
    int32_t _mood;
    std::vector<simd_float3> _lamps;

    // Dynamic animation state
    std::unordered_map<int64_t, DriveState> _drives;
    std::vector<MovingPart> _moving;
    std::vector<float> _rotorScene;
    bool _refreshRotors;

    std::vector<LocalVehicle> _fleet;
    std::vector<float> _trafficScene;
    simd_float3 _freightOffset;
    simd_float3 _dragOffset;
    bool _explore;
    double _roadTime;

    WaterLoopState _waterLoops[9];
    simd_float3 _breeze;
    SimpleRand _sprayRng;

    // Audio
    AVAudioEngine* _audioEngine;
    AVAudioSourceNode* _audioNode;
    FYardMixer _mixer;
    std::mutex _audioMutex;
    float _volume;
    std::vector<float> _voices;
    bool _audioStarted;

    double _startTime;
    double _lastFrameTime;

    BOOL _captureEnabled;
    id<MTLTexture> _readbackTex;
    std::vector<uint8_t> _readbackBytes;
    uint32_t _readbackW, _readbackH;
}

- (instancetype)initWithMTKView:(MTKView*)view repoRoot:(NSString*)repoRoot isOutdoor:(BOOL)isOutdoor {
    self = [super init];
    if (!self) return nil;

    _device = view.device;
    _queue = [_device newCommandQueue];
    _repoRoot = repoRoot;
    _isOutdoor = isOutdoor;
    _camPos = simd_make_float3(120, 80, 140);
    _camForward = simd_normalize(simd_make_float3(-0.6f, -0.35f, -0.7f));
    _camRight = simd_make_float3(1, 0, 0);
    _camUp = simd_make_float3(0, 1, 0);
    _camFov = 58.0f;
    _camAspect = 16.0f / 9.0f;
    _showValley = isOutdoor;
    _mood = 0;
    _breeze = simd_make_float3(4.7f, 0.0f, -1.74f);
    _freightOffset = simd_make_float3(0, 0, 0);
    _dragOffset = simd_make_float3(0, 0, 0);
    _startTime = CACurrentMediaTime();
    _lastFrameTime = _startTime;

    view.colorPixelFormat = MTLPixelFormatBGRA8Unorm;
    view.depthStencilPixelFormat = MTLPixelFormatDepth32Float;
    view.sampleCount = 4;
    view.framebufferOnly = NO;
    view.clearColor = MTLClearColorMake(0.45, 0.62, 0.78, 1.0);
    view.preferredFramesPerSecond = 60;

    [self buildPipelinesForView:view];
    [self buildSamplersAndShadow];
    [self loadTextures];
    [self buildShapes];

    if (_isOutdoor) {
        NSString* contentDir = [repoRoot stringByAppendingPathComponent:@"Hall/Content"];
        _valley = BuildMacValley(_device, [contentDir UTF8String]);
        NSLog(@"Heatworks Mac: Valley built (%u terrain idx, %zu groves, survey %zu bytes)",
              _valley.terrainIndexCount, _valley.groves.size(), _valley.heightMapBase64.size());
    }

    return self;
}

- (void)buildPipelinesForView:(MTKView*)view {
    NSError* err = nil;
    id<MTLLibrary> lib = nil;
    NSString* metallibPath = [[NSBundle mainBundle] pathForResource:@"Shaders" ofType:@"metallib"];
    if (metallibPath) {
        lib = [_device newLibraryWithURL:[NSURL fileURLWithPath:metallibPath] error:&err];
    }
    if (!lib) {
        NSString* srcPath = [[NSBundle mainBundle] pathForResource:@"Shaders" ofType:@"metal"];
        if (!srcPath) srcPath = [_repoRoot stringByAppendingPathComponent:@"Mac/Shaders.metal"];
        NSString* src = [NSString stringWithContentsOfFile:srcPath encoding:NSUTF8StringEncoding error:&err];
        MTLCompileOptions* opts = [[MTLCompileOptions alloc] init];
        opts.fastMathEnabled = YES;
        lib = [_device newLibraryWithSource:src options:opts error:&err];
    }
    if (!lib) {
        NSLog(@"Heatworks: Metal library failed: %@", err);
        return;
    }

    auto makePipe = [&](NSString* vfn, NSString* ffn, MTLVertexDescriptor* vd, BOOL blend, BOOL depthOnly) -> id<MTLRenderPipelineState> {
        MTLRenderPipelineDescriptor* d = [[MTLRenderPipelineDescriptor alloc] init];
        d.vertexFunction = [lib newFunctionWithName:vfn];
        if (!depthOnly) {
            d.fragmentFunction = [lib newFunctionWithName:ffn];
            d.colorAttachments[0].pixelFormat = view.colorPixelFormat;
            d.rasterSampleCount = view.sampleCount;
            if (blend) {
                d.colorAttachments[0].blendingEnabled = YES;
                d.colorAttachments[0].sourceRGBBlendFactor = MTLBlendFactorSourceAlpha;
                d.colorAttachments[0].destinationRGBBlendFactor = MTLBlendFactorOneMinusSourceAlpha;
                d.colorAttachments[0].sourceAlphaBlendFactor = MTLBlendFactorOne;
                d.colorAttachments[0].destinationAlphaBlendFactor = MTLBlendFactorOneMinusSourceAlpha;
            }
        } else {
            d.rasterSampleCount = 1;
        }
        d.depthAttachmentPixelFormat = MTLPixelFormatDepth32Float;
        d.vertexDescriptor = vd;
        NSError* e = nil;
        id<MTLRenderPipelineState> p = [_device newRenderPipelineStateWithDescriptor:d error:&e];
        if (!p) NSLog(@"Heatworks: Pipeline %@/%@ error: %@", vfn, ffn, e);
        return p;
    };

    // Sky
    _skyPipe = makePipe(@"skyVertex", @"skyFragment", nil, NO, NO);

    // Terrain & River
    MTLVertexDescriptor* terrainVD = [[MTLVertexDescriptor alloc] init];
    terrainVD.attributes[0].format = MTLVertexFormatFloat3; terrainVD.attributes[0].offset = offsetof(TerrainVertexCPU, pos); terrainVD.attributes[0].bufferIndex = 2;
    terrainVD.attributes[1].format = MTLVertexFormatFloat3; terrainVD.attributes[1].offset = offsetof(TerrainVertexCPU, normal); terrainVD.attributes[1].bufferIndex = 2;
    terrainVD.attributes[2].format = MTLVertexFormatFloat4; terrainVD.attributes[2].offset = offsetof(TerrainVertexCPU, color); terrainVD.attributes[2].bufferIndex = 2;
    terrainVD.layouts[2].stride = sizeof(TerrainVertexCPU);
    _terrainPipe = makePipe(@"terrainVertex", @"terrainFragment", terrainVD, NO, NO);
    _riverPipe   = makePipe(@"terrainVertex", @"riverFragment", terrainVD, NO, NO);

    // Instanced Equipment / Buildings
    MTLVertexDescriptor* meshVD = [[MTLVertexDescriptor alloc] init];
    meshVD.attributes[0].format = MTLVertexFormatFloat3; meshVD.attributes[0].offset = offsetof(MeshVertexCPU, pos); meshVD.attributes[0].bufferIndex = 2;
    meshVD.attributes[1].format = MTLVertexFormatFloat3; meshVD.attributes[1].offset = offsetof(MeshVertexCPU, normal); meshVD.attributes[1].bufferIndex = 2;
    meshVD.attributes[2].format = MTLVertexFormatFloat2; meshVD.attributes[2].offset = offsetof(MeshVertexCPU, uv); meshVD.attributes[2].bufferIndex = 2;
    meshVD.layouts[2].stride = sizeof(MeshVertexCPU);
    _instPipe       = makePipe(@"instVertex", @"instFragment", meshVD, NO, NO);
    _instShadowPipe = makePipe(@"instShadowVertex", nil, meshVD, NO, YES);

    // Instanced Trees
    MTLVertexDescriptor* treeVD = [[MTLVertexDescriptor alloc] init];
    treeVD.attributes[0].format = MTLVertexFormatFloat3; treeVD.attributes[0].offset = offsetof(TreeVertexCPU, pos); treeVD.attributes[0].bufferIndex = 2;
    treeVD.attributes[1].format = MTLVertexFormatFloat3; treeVD.attributes[1].offset = offsetof(TreeVertexCPU, normal); treeVD.attributes[1].bufferIndex = 2;
    treeVD.attributes[2].format = MTLVertexFormatFloat2; treeVD.attributes[2].offset = offsetof(TreeVertexCPU, uv); treeVD.attributes[2].bufferIndex = 2;
    treeVD.attributes[3].format = MTLVertexFormatFloat4; treeVD.attributes[3].offset = offsetof(TreeVertexCPU, color); treeVD.attributes[3].bufferIndex = 2;
    treeVD.layouts[2].stride = sizeof(TreeVertexCPU);
    _treePipe       = makePipe(@"treeVertex", @"treeFragment", treeVD, NO, NO);
    _treeShadowPipe = makePipe(@"treeShadowVertex", nil, treeVD, NO, YES);

    // Swept Pipework
    MTLVertexDescriptor* pipeVD = [[MTLVertexDescriptor alloc] init];
    pipeVD.attributes[0].format = MTLVertexFormatFloat3; pipeVD.attributes[0].offset = offsetof(PipeVertexCPU, pos); pipeVD.attributes[0].bufferIndex = 2;
    pipeVD.attributes[1].format = MTLVertexFormatFloat3; pipeVD.attributes[1].offset = offsetof(PipeVertexCPU, normal); pipeVD.attributes[1].bufferIndex = 2;
    pipeVD.attributes[2].format = MTLVertexFormatFloat2; pipeVD.attributes[2].offset = offsetof(PipeVertexCPU, uv); pipeVD.attributes[2].bufferIndex = 2;
    pipeVD.attributes[3].format = MTLVertexFormatFloat2; pipeVD.attributes[3].offset = offsetof(PipeVertexCPU, meta); pipeVD.attributes[3].bufferIndex = 2;
    pipeVD.layouts[2].stride = sizeof(PipeVertexCPU);
    _pipeworkPipe   = makePipe(@"pipeVertex", @"pipeFragment", pipeVD, NO, NO);
    _pipeShadowPipe = makePipe(@"pipeShadowVertex", nil, pipeVD, NO, YES);

    // Process Flow Streams
    MTLVertexDescriptor* streamVD = [[MTLVertexDescriptor alloc] init];
    streamVD.attributes[0].format = MTLVertexFormatFloat3; streamVD.attributes[0].offset = offsetof(StreamVertexCPU, pos); streamVD.attributes[0].bufferIndex = 2;
    streamVD.attributes[1].format = MTLVertexFormatFloat2; streamVD.attributes[1].offset = offsetof(StreamVertexCPU, uv); streamVD.attributes[1].bufferIndex = 2;
    streamVD.attributes[2].format = MTLVertexFormatFloat2; streamVD.attributes[2].offset = offsetof(StreamVertexCPU, progress); streamVD.attributes[2].bufferIndex = 2;
    streamVD.attributes[3].format = MTLVertexFormatFloat4; streamVD.attributes[3].offset = offsetof(StreamVertexCPU, dye); streamVD.attributes[3].bufferIndex = 2;
    streamVD.layouts[2].stride = sizeof(StreamVertexCPU);
    _streamPipe = makePipe(@"streamVertex", @"streamFragment", streamVD, YES, NO);

    // Cooling Mist & Rain Curtain
    MTLVertexDescriptor* mistVD = [[MTLVertexDescriptor alloc] init];
    mistVD.attributes[0].format = MTLVertexFormatFloat3; mistVD.attributes[0].offset = offsetof(MistVertexCPU, pos); mistVD.attributes[0].bufferIndex = 2;
    mistVD.attributes[1].format = MTLVertexFormatFloat2; mistVD.attributes[1].offset = offsetof(MistVertexCPU, uv); mistVD.attributes[1].bufferIndex = 2;
    mistVD.attributes[2].format = MTLVertexFormatFloat4; mistVD.attributes[2].offset = offsetof(MistVertexCPU, color); mistVD.attributes[2].bufferIndex = 2;
    mistVD.layouts[2].stride = sizeof(MistVertexCPU);
    _mistPipe = makePipe(@"mistVertex", @"mistFragment", mistVD, YES, NO);

    // Depth stencil states
    MTLDepthStencilDescriptor* ds = [[MTLDepthStencilDescriptor alloc] init];
    ds.depthCompareFunction = MTLCompareFunctionLess;
    ds.depthWriteEnabled = YES;
    _depthDefault = [_device newDepthStencilStateWithDescriptor:ds];

    ds.depthWriteEnabled = NO;
    _depthReadOnly = [_device newDepthStencilStateWithDescriptor:ds];

    ds.depthCompareFunction = MTLCompareFunctionAlways;
    ds.depthWriteEnabled = NO;
    _depthAlways = [_device newDepthStencilStateWithDescriptor:ds];
}

- (void)buildSamplersAndShadow {
    MTLSamplerDescriptor* sd = [[MTLSamplerDescriptor alloc] init];
    sd.minFilter = MTLSamplerMinMagFilterLinear;
    sd.magFilter = MTLSamplerMinMagFilterLinear;
    sd.mipFilter = MTLSamplerMipFilterLinear;
    sd.maxAnisotropy = 8;
    sd.sAddressMode = MTLSamplerAddressModeRepeat;
    sd.tAddressMode = MTLSamplerAddressModeRepeat;
    _repSamp = [_device newSamplerStateWithDescriptor:sd];

    sd.sAddressMode = MTLSamplerAddressModeClampToEdge;
    sd.tAddressMode = MTLSamplerAddressModeClampToEdge;
    _clampSamp = [_device newSamplerStateWithDescriptor:sd];

    MTLSamplerDescriptor* sh = [[MTLSamplerDescriptor alloc] init];
    sh.minFilter = MTLSamplerMinMagFilterLinear;
    sh.magFilter = MTLSamplerMinMagFilterLinear;
    sh.compareFunction = MTLCompareFunctionLessEqual;
    sh.sAddressMode = MTLSamplerAddressModeClampToEdge;
    sh.tAddressMode = MTLSamplerAddressModeClampToEdge;
    _shadowSamp = [_device newSamplerStateWithDescriptor:sh];

    MTLTextureDescriptor* smd = [MTLTextureDescriptor texture2DDescriptorWithPixelFormat:MTLPixelFormatDepth32Float
                                                                                   width:2048 height:2048 mipmapped:NO];
    smd.usage = MTLTextureUsageRenderTarget | MTLTextureUsageShaderRead;
    smd.storageMode = MTLStorageModePrivate;
    _shadowMap = [_device newTextureWithDescriptor:smd];
}

- (void)loadTextures {
    _fallbackTex = MakeSolidTexture(_device, 180, 180, 180, 255);
    NSString* vDir = [_repoRoot stringByAppendingPathComponent:@"Hall/Outdoor/ValleyAssets"];
    NSString* rDir = [_repoRoot stringByAppendingPathComponent:@"Hall/Outdoor/ReactorAssets"];

    auto load = [&](NSString* dir, NSString* file, BOOL srgb) -> id<MTLTexture> {
        id<MTLTexture> t = LoadTexture2D(_device, [dir stringByAppendingPathComponent:file], srgb);
        return t ? t : _fallbackTex;
    };

    _skyPhoto         = load(vDir, @"kloofendal_48d_partly_cloudy.jpg", YES);
    _sodTex           = load(vDir, @"grass_ground_diff_2k.jpg", YES);
    _sodNormTex       = load(vDir, @"grass_ground_nor_dx_2k.jpg", NO);
    _meadowTex        = load(vDir, @"aerial_grass_rock_diff_2k.jpg", YES);
    _cragTex          = load(vDir, @"rock_face_03_diff_2k.jpg", YES);
    _asphaltTex       = load(vDir, @"asphalt_02_diff_2k.jpg", YES);
    _leafDiffTex      = load(vDir, @"jacaranda_tree_leaves_diff_1k.jpg", YES);
    _leafAlphaTex     = load(vDir, @"jacaranda_tree_leaves_alpha_1k.jpg", NO);
    _needleDiffTex    = load(vDir, @"fir_tree_01_twig_diff_1k.jpg", YES);
    _needleAlphaTex   = load(vDir, @"fir_tree_01_twig_alpha_1k.jpg", NO);
    _concreteDiffTex  = load(rDir, @"rough_concrete_diff_2k.jpg", YES);
    _concreteRoughTex = load(rDir, @"rough_concrete_rough_2k.jpg", NO);

    // Generate mipmaps for all loaded textures
    id<MTLCommandBuffer> cb = [_queue commandBuffer];
    id<MTLBlitCommandEncoder> blit = [cb blitCommandEncoder];
    NSArray<id<MTLTexture>>* texs = @[_skyPhoto, _sodTex, _sodNormTex, _meadowTex, _cragTex, _asphaltTex,
                                      _leafDiffTex, _leafAlphaTex, _needleDiffTex, _needleAlphaTex,
                                      _concreteDiffTex, _concreteRoughTex];
    for (id<MTLTexture> t in texs) {
        if (t.mipmapLevelCount > 1) [blit generateMipmapsForTexture:t];
    }
    [blit endEncoding];
    [cb commit];
    [cb waitUntilCompleted];
}

- (void)buildShapes {
    // 0..3 Basic shapes matching UE BasicShapes (1 m unit size)
    _shapes.push_back(BuildBox(_device));
    _shapes.push_back(BuildCylinder(_device, 32));
    _shapes.push_back(BuildSphere(_device, 24, 16));
    _shapes.push_back(BuildCone(_device, 32));

    // Adapter shim so EquipmentSections.inl compiles unmodified!
    struct ShapeListShim {
        std::vector<ShapeGPU>& list;
        void Add(const ShapeGPU& s) { list.push_back(s); }
    } Shapes{_shapes};

    auto Turn = [&](std::initializer_list<Vec2D> pts, int sides = 48, bool towerUV = false, double sweep = 1.0) -> ShapeGPU {
        return TurnShape(_device, std::vector<Vec2D>(pts), sides, towerUV, sweep);
    };

    // 4..9 Hall.cpp base turned shapes
    Shapes.Add(Turn({{4.34,1.85},{4.34,2.1},{4.2,2.2},{3.50,5},{3.15,7},{2.95,9},{2.84,11},{2.82,12},{2.85,13},{3.02,15},{3.1,15.5},{2.99,15.5},{2.9,15},{2.71,12},{2.84,9},{3.4,5},{4.16,1.85}}));
    Shapes.Add(Turn({{0,-.5},{.44,-.5},{.485,-.47},{.5,-.41},{.5,.41},{.485,.47},{.44,.5},{0,.5}}));
    for (double taper : {0.35, 0.32, 0.245}) {
        Shapes.Add(Turn({{0,-.5},{taper-.04,-.5},{taper,-.46},{taper,-.2},{taper+.025,0},{.43,.24},{.49,.34},{.5,.42},{.48,.48},{.43,.5},{0,.5}}));
    }
    Shapes.Add(Turn({{40,7},{40,7.7},{39.4,8},{36.7,17},{33.1,30},{30.3,42},{28,54},{26.45,67},{25.8,78},{25.65,85},{25.85,94},{26.55,103},{28.15,115},{28.5,115.3},{28.5,116},{27.7,116},{26.18,103},{25.5,94},{25.3,85},{25.45,78},{26.1,67},{27.65,54},{29.95,42},{32.75,30},{36.35,17},{39,7}}));

    // 10..45 Outdoor turned equipment sections (directly included from repo!)
#include "../Hall/Source/HeatworksHall/EquipmentSections.inl"

    NSLog(@"Heatworks Mac: Built %zu procedural shapes", _shapes.size());
}

- (NSString*)surveyBase64 {
    return [NSString stringWithUTF8String:_valley.heightMapBase64.c_str()];
}

// ---------------------------------------------------------------------------
// Bridge Protocol Receiver (exact mirror of AHallHUD::Receive)
// ---------------------------------------------------------------------------
- (void)receiveLayer:(NSString*)layer packet:(NSString*)packet {
    if (!layer) return;
    if (packet.length > 16777216) return;

    NSData* data = nil;
    if (packet.length > 0) {
        data = [[NSData alloc] initWithBase64EncodedString:packet options:0];
        if (!data || (data.length % 4) != 0) return;
    }
    const float* F = data ? reinterpret_cast<const float*>(data.bytes) : nullptr;
    int32_t Num = data ? int32_t(data.length / 4) : 0;
    for (int32_t i = 0; i < Num; ++i) {
        if (!std::isfinite(F[i]) || std::abs(F[i]) > 17000000.0f) return;
    }

    if ([layer isEqualToString:@"camera"] && Num == 11) {
        _camPos = simd_make_float3(F[0], F[1], F[2]);
        _camForward = simd_normalize(simd_make_float3(F[3], F[4], F[5]));
        simd_float3 upRef = (std::abs(_camForward.y) > 0.999f) ? simd_make_float3(0, 0, -1) : simd_make_float3(0, 1, 0);
        _camRight = simd_normalize(simd_cross(_camForward, upRef));
        _camUp = simd_cross(_camRight, _camForward);
        _camFov = F[6];
        _camShiftX = F[7];
        _camShiftY = F[8];
        _camAspect = std::max(F[9], 0.1f);
        _showValley = _isOutdoor && (F[10] >= 0.5f);
        _hasCamera = true;
        return;
    }
    if ([layer isEqualToString:@"light"] && Num == 1) {
        _mood = std::clamp(int32_t(F[0]), 0, 3);
        return;
    }
    if ([layer isEqualToString:@"breeze"] && Num == 2) {
        simd_float3 b = simd_make_float3(F[0], 0.0f, F[1]);
        float l = simd_length(b);
        if (l > 25.0f) b *= (25.0f / l);
        _breeze = b;
        return;
    }
    if ([layer isEqualToString:@"ambience"] && Num == 1) {
        [self enableAmbience:F[0]];
        return;
    }
    if ([layer isEqualToString:@"emitters"] && (Num % 7) == 0 && Num <= 7 * 1500) {
        std::lock_guard<std::mutex> lock(_audioMutex);
        _voices.assign(F, F + Num);
        return;
    }
    if ([layer isEqualToString:@"cooling"] && (Num == 16 || Num == 26)) {
        if (F[0] >= 0 && F[0] <= 4 && F[4] >= 0 && F[4] <= 3 && F[5] >= 0 && F[5] <= 1000) {
            [self setCoolingSlot:0 data:F count:Num];
        }
        return;
    }
    if ([layer isEqualToString:@"peerCooling"] && (Num == 0 || Num == 8 * 26)) {
        static const float empty[26] = {};
        for (int j = 0; j < 8; ++j) {
            [self setCoolingSlot:j + 1 data:(Num ? F + j * 26 : empty) count:26];
        }
        return;
    }
    if ([layer isEqualToString:@"routes"]) {
        [self sweepData:F count:Num isTrace:NO];
        return;
    }
    if ([layer isEqualToString:@"streams"]) {
        [self sweepData:F count:Num isTrace:YES];
        return;
    }
    if ([layer isEqualToString:@"drives"] && (Num % 6) == 0) {
        std::unordered_map<int64_t, bool> active;
        for (int i = 0; i < Num; i += 6) {
            int64_t id = int64_t(F[i]) * 16 + int64_t(F[i + 1]);
            active[id] = true;
            auto& d = _drives[id];
            d.target = double(F[i + 2]) * kPi / 30.0;
            double maxSpd = std::max(0.01, double(F[i + 5])) * kPi / 30.0;
            d.accel = maxSpd / std::max(0.05, double(F[i + 3]));
            d.brake = maxSpd / std::max(0.05, double(F[i + 4]));
        }
        for (auto it = _drives.begin(); it != _drives.end();) {
            if (!active.count(it->first)) it = _drives.erase(it);
            else ++it;
        }
        return;
    }
    if ([layer isEqualToString:@"rotors"] && (Num % 18) == 0) {
        _moving.clear();
        _rotorScene.clear();
        for (int i = 0; i < Num; i += 18) {
            const float* P = F + i;
            int axis = int(P[14]);
            if (!axis || std::abs(axis) > 3) continue;
            // In Three.js local space: axis 1 = X, 2 = Y, 3 = Z
            simd_float3 dir = (std::abs(axis) == 1 ? simd_make_float3(1, 0, 0)
                             : std::abs(axis) == 2 ? simd_make_float3(0, 1, 0)
                                                   : simd_make_float3(0, 0, 1)) * (axis < 0 ? -1.0f : 1.0f);
            simd_quatf q = simd_normalize(simd_quaternion(P[5], P[6], P[7], P[8]));
            MovingPart mp;
            mp.driveId = int64_t(P[12]) * 16 + int64_t(P[13]);
            mp.pivot = simd_make_float3(P[15], P[16], P[17]);
            mp.axis = dir;
            mp.restPos = simd_make_float3(P[2], P[3], P[4]);
            mp.restQuat = q;
            _moving.push_back(mp);
            _rotorScene.insert(_rotorScene.end(), P, P + 12);
        }
        _refreshRotors = true;
        return;
    }
    if ([layer isEqualToString:@"drag"] && Num == 3) {
        simd_float3 off = simd_make_float3(F[0], F[1], F[2]);
        if (std::max({std::abs(off.x), std::abs(off.y), std::abs(off.z)}) <= 3600.0f) {
            _dragOffset = off;
        }
        return;
    }
    if ([layer isEqualToString:@"traffic"]) {
        _fleet.clear();
        _trafficScene.clear();
        if ((Num % 13) != 0 || Num > 13 * 4600) return;
        for (int i = 0; i < Num; i += 13) {
            const float* P = F + i;
            int lane = int(P[12]);
            if (std::abs(lane) > 32 || !lane) continue;
            LocalVehicle lv;
            lv.lane = lane;
            lv.localPos = simd_make_float3(P[2], P[3], P[4]);
            lv.localQuat = simd_normalize(simd_quaternion(P[5], P[6], P[7], P[8]));
            _fleet.push_back(lv);
            _trafficScene.insert(_trafficScene.end(), P, P + 12);
        }
        return;
    }
    if ([layer isEqualToString:@"explore"] && Num == 1) {
        _explore = F[0] > 0.5f;
        return;
    }

    int32_t L = -1;
    if ([layer isEqualToString:@"hall"]) L = 0;
    else if ([layer isEqualToString:@"equipment"]) L = 1;
    else if ([layer isEqualToString:@"flow"]) L = 2;
    else if ([layer isEqualToString:@"dragset"]) { L = 4; _dragOffset = simd_make_float3(0, 0, 0); }
    else if ([layer isEqualToString:@"station"]) L = 5;
    else if ([layer isEqualToString:@"district"]) L = 6;
    else if ([layer isEqualToString:@"freight"]) { L = 7; _freightOffset = simd_make_float3(0, 0, 0); }
    if (L < 0 || (Num % 12) != 0) return;

    [self uploadSceneLayer:L data:F count:Num];
}

- (void)uploadSceneLayer:(int32_t)layer data:(const float*)F count:(int32_t)N {
    std::unordered_map<int64_t, std::vector<InstanceDataCPU>> grouped;
    if (layer == 1) _lamps.clear();

    for (int32_t i = 0; i < N; i += 12) {
        const float* P = F + i;
        int32_t shape = int32_t(P[0]);
        if (shape < 0 || shape >= int32_t(_shapes.size()) || P[1] < 0 || P[1] > 16777215) continue;
        uint32_t tint = uint32_t(P[1]);
        simd_float3 pos = simd_make_float3(P[2], P[3], P[4]);
        simd_float3 scl = simd_make_float3(P[9], P[10], P[11]);
        float maxPos = (layer == 6) ? 2450.0f : 2000.0f;
        float maxScl = (layer == 6) ? 3600.0f : 2000.0f;
        if (std::max({std::abs(pos.x), std::abs(pos.y), std::abs(pos.z)}) > maxPos) continue;
        if (std::max({std::abs(scl.x), std::abs(scl.y), std::abs(scl.z)}) > maxScl) continue;
        if (std::min({std::abs(scl.x), std::abs(scl.y), std::abs(scl.z)}) < 1e-5f) continue;

        simd_quatf q = simd_normalize(simd_quaternion(P[5], P[6], P[7], P[8]));
        if (layer == 1 && tint == 0xfaf2d9 && _lamps.size() < 28) {
            _lamps.push_back(pos + simd_make_float3(0, -0.66f, 0));
        }

        int64_t key = (int64_t(layer) << 32) | (int64_t(shape) << 24) | int64_t(tint);
        InstanceDataCPU inst;
        inst.model = makeTRS(pos, q, scl);
        inst.normalMat = makeNormalMat(q, scl);
        grouped[key].push_back(inst);
    }

    // Clear stale batches in this layer
    for (auto& kv : _batches) {
        if ((kv.first >> 32) == layer && !grouped.count(kv.first)) {
            kv.second.instanceCount = 0;
        }
    }

    for (auto& kv : grouped) {
        int64_t key = kv.first;
        auto& list = kv.second;
        auto it = _batches.find(key);
        if (it == _batches.end()) {
            BatchGPU b{};
            b.layer = layer;
            b.shape = int32_t((key >> 24) & 255);
            b.tint = uint32_t(key & 0xffffff);
            b.foliageTag = (b.tint >= 0x71bd42 && b.tint <= 0x71bd44 && _valley.hasSitePlants[b.tint - 0x71bd42])
                           ? int32_t(b.tint - 0x71bd42) : -1;
            b.waterLoop = -1;

            bool Building = false;
            float R = 0.43f, Metal = 0.0f, Age = 0.0f;
            if (layer == 0 || layer == 1 || layer == 3 || layer == 4 || layer == 5 || layer >= 6) {
                switch (b.tint) {
#include "../Hall/Source/HeatworksHall/EquipmentFinishes.inl"
#include "../Hall/Source/HeatworksHall/ReactorFinishes.inl"
                    default: break;
                }
            }
            const uint32_t Tint = b.tint;
            const bool Pavement = (layer == 0 || layer == 5 || layer == 6) && (Tint == 0x515961 || Tint == 0xb0b4ae || Tint == 0x9ca4a4);
            const bool Concrete = (layer == 1 || layer == 5 || layer >= 6) && (Tint == 0x989f9f || Tint == 0xa6a9a5 || Tint == 0xa4a8a8 || Tint == 0x8c918f);
            const bool Lamp     = (layer == 1 || layer == 0 || layer == 5 || layer >= 6) && (Tint == 0xfaf2d9 || Tint == 0xffefc4 || Tint == 0xff5222);
            const bool Mirror   = (Tint == 0x99c2de);
            const bool Solar    = (Tint == 0xffeac3);
            const bool PeerBasin = (layer == 5 && Tint >= 0x37c100 && Tint < 0x37c108);
            const bool WaterBasin = ((layer == 1 && Tint == 0x2d797e) || PeerBasin);
            const bool Passage  = (Tint == 0x70adba || Tint == 0x70adbb);

            int matKind = 0;
            simd_float3 col = hexToLinear(Tint);
            if (WaterBasin) {
                matKind = 6;
                b.waterLoop = PeerBasin ? (1 + int32_t(Tint - 0x37c100)) : 0;
            } else if (Mirror) {
                matKind = 7;
            } else if (Solar) {
                matKind = 8;
            } else if (Lamp) {
                matKind = 5;
            } else if (Passage) {
                matKind = 9;
                col = simd_make_float3(0.32f, 0.361f, 0.366f);
            } else if (Concrete) {
                matKind = 4;
            } else if (Building) {
                matKind = 2;
            } else if (Pavement) {
                matKind = 3;
            } else if (Age > 0.0f) {
                matKind = 1;
            }

            b.uniforms.color = simd_make_float4(col, R);
            b.uniforms.params = simd_make_float4(Metal, Age, float(matKind), 0.0f);
            it = _batches.emplace(key, b).first;
        }

        BatchGPU& b = it->second;
        uint32_t needed = uint32_t(list.size());
        if (needed > b.instanceCapacity) {
            b.instanceCapacity = std::max(needed, b.instanceCapacity * 2);
            b.instanceBuffer = [_device newBufferWithLength:b.instanceCapacity * sizeof(InstanceDataCPU)
                                                    options:MTLResourceStorageModeShared];
        }
        std::memcpy(b.instanceBuffer.contents, list.data(), needed * sizeof(InstanceDataCPU));
        b.instanceCount = needed;
    }
}

- (void)sweepData:(const float*)Data count:(int32_t)Count isTrace:(BOOL)Trace {
    if (Trace) {
        _streamVBs.clear();
        _streamIBs.clear();
        _streamCounts.clear();
    } else {
        _pipes.clear();
    }
    if (Count <= 0 || Count > (Trace ? 236000 : 196000)) return;

    const bool Jacket = !Trace && _isOutdoor;
    const int32_t Header = Trace ? 6 : (Jacket ? 4 : 3);

    struct PipeBuild {
        std::vector<PipeVertexCPU> verts;
        std::vector<uint32_t> idx;
    };
    struct StreamBuild {
        std::vector<StreamVertexCPU> verts;
        std::vector<uint32_t> idx;
    };
    std::unordered_map<int32_t, PipeBuild> pBatches;
    std::unordered_map<int32_t, StreamBuild> sBatches;

    auto findBestAxes = [](simd_float3 axis, simd_float3& u, simd_float3& v) {
        simd_float3 ref = (std::abs(axis.y) < 0.9f) ? simd_make_float3(0, 1, 0) : simd_make_float3(1, 0, 0);
        u = simd_normalize(simd_cross(ref, axis));
        v = simd_normalize(simd_cross(axis, u));
    };

    for (int32_t at = 0; at + Header <= Count;) {
        int32_t Color = int32_t(Data[at++]);
        int32_t N = int32_t(Data[at++]);
        float Radius = Data[at++] * 0.5f; // diameter -> radius in metres!
        float Skin = Jacket ? Data[at++] : 0.0f;
        if (N < 2 || N > 1024 || at + N * 3 > Count || Radius <= 0 || Radius > 32.0f) return;
        int32_t Style = Trace ? int32_t(Data[at++]) : 0;
        float Flux = Trace ? Data[at++] : 0.0f;
        float Seed = Trace ? Data[at++] : 0.0f;
        if (Trace && (Style < 0 || Style > 4 || Color < 0 || Color > 3 || Flux < 0 || Flux > 1 || Seed < 0 || Seed > 1)) return;

        int32_t Sides = (Trace && Style != 0) ? 10 : (Jacket ? (Radius > 0.68f ? 32 : 20) : 16);
        int32_t Ring = Sides + 1;
        std::vector<simd_float3> path;
        path.reserve(N);
        for (int j = 0; j < N; ++j, at += 3) {
            simd_float3 P = simd_make_float3(Data[at], Data[at + 1], Data[at + 2]);
            if (path.empty() || simd_distance_squared(P, path.back()) > 1e-6f) path.push_back(P);
        }
        if (path.size() < 2) continue;

        double totalLen = 0.0;
        if (Trace) {
            for (size_t j = 1; j < path.size(); ++j) totalLen += simd_distance(path[j], path[j - 1]);
            if (totalLen < 1e-5) totalLen = 1.0;
        }

        simd_float3 U = simd_make_float3(1, 0, 0), V = simd_make_float3(0, 1, 0), Prior = simd_make_float3(0, 0, 1);
        double length = 0.0;

        for (size_t j = 0; j < path.size(); ++j) {
            simd_float3 A = j ? simd_normalize(path[j] - path[j - 1]) : simd_make_float3(0, 0, 0);
            simd_float3 B = (j + 1 < path.size()) ? simd_normalize(path[j + 1] - path[j]) : simd_make_float3(0, 0, 0);
            simd_float3 sum = A + B;
            float sl = simd_length(sum);
            simd_float3 Axis = sl > 1e-5f ? (sum / sl) : A;
            if (!j) {
                findBestAxes(Axis, U, V);
            } else {
                length += simd_distance(path[j], path[j - 1]);
                float d = std::clamp(simd_dot(Prior, Axis), -1.0f, 1.0f);
                if (d < 0.99999f) {
                    simd_float3 rotAxis = simd_cross(Prior, Axis);
                    float rl = simd_length(rotAxis);
                    if (rl > 1e-6f) {
                        simd_quatf q = simd_quaternion(std::acos(d), rotAxis / rl);
                        U = simd_normalize(simd_act(q, U));
                    }
                }
            }
            V = simd_normalize(simd_cross(Axis, U));
            Prior = Axis;

            if (Trace) {
                auto& batch = sBatches[Style == 4 ? 0 : 1];
                uint32_t base = uint32_t(batch.verts.size());
                simd_float4 dye = simd_make_float4(float(Color) * 0.1f, float(Style) * 0.1f, Flux, 1.0f);
                for (int k = 0; k < Ring; ++k) {
                    float ang = float(k * kTau / Sides);
                    simd_float3 n = U * std::cos(ang) + V * std::sin(ang);
                    batch.verts.push_back({path[j] + n * Radius,
                                           simd_make_float2(float(length), float(k) / Sides),
                                           simd_make_float2(float(length / totalLen), Seed),
                                           dye});
                    if (j > 0 && k < Sides) {
                        uint32_t a = base + k, b = a + 1;
                        batch.idx.insert(batch.idx.end(), {a - Ring, b - Ring, a, b - Ring, b, a});
                    }
                }
            } else {
                auto& batch = pBatches[Color];
                uint32_t base = uint32_t(batch.verts.size());
                for (int k = 0; k < Ring; ++k) {
                    float ang = float(k * kTau / Sides);
                    simd_float3 n = U * std::cos(ang) + V * std::sin(ang);
                    batch.verts.push_back({path[j] + n * Radius, n,
                                           simd_make_float2(float(length), float(k) / Sides),
                                           simd_make_float2(Radius * 2.0f, Skin)});
                    if (j > 0 && k < Sides) {
                        uint32_t a = base + k, b = a + 1;
                        batch.idx.insert(batch.idx.end(), {a - Ring, b - Ring, a, b - Ring, b, a});
                    }
                }
            }
        }
    }

    if (Trace) {
        for (int k = 0; k < 2; ++k) {
            auto it = sBatches.find(k);
            if (it == sBatches.end() || it->second.idx.empty()) continue;
            _streamVBs.push_back([_device newBufferWithBytes:it->second.verts.data()
                                                      length:it->second.verts.size() * sizeof(StreamVertexCPU)
                                                     options:MTLResourceStorageModeShared]);
            _streamIBs.push_back([_device newBufferWithBytes:it->second.idx.data()
                                                      length:it->second.idx.size() * sizeof(uint32_t)
                                                     options:MTLResourceStorageModeShared]);
            _streamCounts.push_back(uint32_t(it->second.idx.size()));
        }
    } else {
        for (auto& kv : pBatches) {
            if (kv.second.idx.empty()) continue;
            int32_t Key = kv.first;
            bool Peer = (Key >= 0x37c110 && Key < 0x37c118) || (Key >= 0x37c120 && Key < 0x37c128);
            int32_t Loop = Peer ? (1 + (Key & 7)) : 0;
            uint32_t C = Peer ? (Key < 0x37c120 ? 0x00b59c : 0xfa573c) : uint32_t(Key);
            PipeSectionGPU sec;
            sec.colorKey = C;
            sec.waterLoop = Loop;
            sec.isWater = (C == 0x00b59c || C == 0xfa573c || C == 0xffef94);
            sec.isSelected = (C == 0xffef94 || C == 0xffef95);
            sec.linearColor = hexToLinear(C);
            sec.vb = [_device newBufferWithBytes:kv.second.verts.data()
                                          length:kv.second.verts.size() * sizeof(PipeVertexCPU)
                                         options:MTLResourceStorageModeShared];
            sec.ib = [_device newBufferWithBytes:kv.second.idx.data()
                                          length:kv.second.idx.size() * sizeof(uint32_t)
                                         options:MTLResourceStorageModeShared];
            sec.indexCount = uint32_t(kv.second.idx.size());
            _pipes.push_back(sec);
        }
    }
}

- (void)setCoolingSlot:(int32_t)slot data:(const float*)F count:(int32_t)num {
    if (slot < 0 || slot >= 9 || (num != 16 && num != 26)) return;
    auto& L = _waterLoops[slot];
    bool geom = (L.signal[16] != (num == 26 ? F[16] : 0.0f)) || (L.signal[17] != (num == 26 ? F[17] : 0.0f));
    for (int j = 0; j <= 4; ++j) geom |= (L.signal[j] != F[j]);
    if (geom) {
        L.vapor.clear();
        std::memset(L.emission, 0, sizeof(L.emission));
        L.runFraction = L.travel = L.lastVelocity = 0.0;
    }
    std::memset(L.signal, 0, sizeof(L.signal));
    std::memcpy(L.signal, F, sizeof(float) * num);
    L.changed = true;
}

// ---------------------------------------------------------------------------
// Per-Frame Simulation Tick (Rotors, Cooling Plumes, Vehicles, Audio)
// ---------------------------------------------------------------------------
- (void)tickSimulation:(double)dt {
    // 1. Cooling plumes & rain curtains (exact port of CoolingFX.inl)
    for (int slot = 0; slot < 9; ++slot) {
        auto& L = _waterLoops[slot];
        auto& Cooling = L.signal;
        int32_t Kind = int32_t(Cooling[0]);
        bool Flow = Kind > 0 && Cooling[5] > 0.0001f;
        if (!Flow && !L.changed && L.runFraction <= 0.0 && L.vapor.empty() && L.mistIndexCount == 0) continue;

        bool Natural = (Kind == 1), Hybrid = (Kind == 3), Visible = (Cooling[15] > 0.5f);
        bool Field = (Kind == 2 && Cooling[16] >= 1.0f);
        int32_t Width = Field ? std::clamp(int32_t(Cooling[16]), 1, 14) : 6;
        int32_t Rows = Field ? std::clamp(int32_t(Cooling[17]), 1, 8) : 1;
        auto Fan = [&](int32_t I) { int col = I % Width; return Cooling[(col >= 6 ? 12 : 9) + col]; };
        auto CellX = [&](int32_t I) { return ((I % Width) - 0.5 * (Width - 1)) * 16.12 + (Field ? 3.5 : 0.0); };
        auto CellZ = [&](int32_t I) { return ((I / Width) - 0.5 * (Rows - 1)) * 24.5; };

        L.runFraction = std::clamp(L.runFraction + (Flow ? dt / 1.65 : -dt / 2.8), 0.0, 1.0);
        if (Flow) L.lastVelocity = std::clamp(double(Cooling[6]), 0.04, 18.0);
        L.travel += L.lastVelocity * L.runFraction * dt;
        L.changed = false;

        double Theta = Cooling[4] * kPi * 0.5;
        double C = std::cos(Theta), S = std::sin(Theta);
        simd_float3 Origin = simd_make_float3(Cooling[1], Cooling[2], Cooling[3]);
        auto Position = [&](double X, double Y, double Z) {
            return Origin + simd_make_float3(float(C * X - S * Z), float(Y), float(S * X + C * Z));
        };

        double Duty = std::clamp(double(Cooling[7]), 0.0, 1.0);
        double Weather = (Cooling[8] == 1) ? 1.34 : (Cooling[8] == 2 ? 0.62 : 1.0);
        double Airmass = std::clamp(double(simd_length(_breeze)) / 5.0, 0.04, 3.0);

        if (Flow && Kind <= 3 && Duty > 0.0) {
            int count = Natural ? 1 : (Width * Rows);
            for (int32_t I = 0; I < count; ++I) {
                double Speed = Natural ? std::sqrt(Duty) : std::clamp(double(Fan(I)), 0.0, 1.0);
                if (Speed <= 0.0) continue;
                L.emission[I] += dt * (Natural ? 6.8 : 3.2) * (0.55 + 0.45 * Speed);
                while (L.emission[I] >= 1.0) {
                    L.emission[I] -= 1.0;
                    double A = _sprayRng.frand() * kTau;
                    double R = std::sqrt(double(_sprayRng.frand())) * (Natural ? 19.0 : 3.4);
                    double X = (Natural ? 0.0 : CellX(I)) + R * std::cos(A);
                    double Z = CellZ(I) + R * std::sin(A);
                    double H = Natural ? 115.1 : Hybrid ? 16.7 : Field ? 12.05 : 15.25;
                    double Rise = (Natural ? 7.7 : Hybrid ? 3.1 : 4.65) * (0.64 + 0.36 * Speed) * _sprayRng.range(0.85f, 1.13f);
                    float Gust = _sprayRng.range(0.87f, 1.13f);
                    VaporParticle v;
                    v.origin = Position(X, H, Z);
                    v.velocity = simd_make_float3(_sprayRng.range(-0.64f, 0.64f), float(Rise), _sprayRng.range(-0.72f, 0.72f));
                    v.wind = _breeze * Gust;
                    v.wind.x += float(0.39 * std::sin(_roadTime * 0.544 + Origin.x * 0.1));
                    v.wind.z += float(0.52 * std::sin(_roadTime * 0.271 + Origin.z * 0.1));
                    v.age = 0.0;
                    v.life = (Natural ? 18.5 : Hybrid ? 5.3 : 7.4) * Weather * _sprayRng.range(0.81f, 1.14f) / (0.88 + 0.113 * Airmass);
                    v.size = (Natural ? 12.3 : 3.25) * _sprayRng.range(0.82f, 1.26f);
                    v.density = float(std::min(0.83, Weather * (Hybrid ? 0.29 : 0.57) * (0.37 + 0.58 * Duty) * (0.36 + 0.64 * L.runFraction)));
                    v.seed = _sprayRng.frand();
                    L.vapor.push_back(v);
                }
            }
        }

        struct Billow { simd_float3 P; double depth, radius; float alpha, seed; };
        std::vector<Billow> clouds;
        for (int i = int(L.vapor.size()) - 1; i >= 0; --i) {
            auto& V = L.vapor[i];
            V.age += dt;
            if (V.age >= V.life) {
                L.vapor[i] = L.vapor.back();
                L.vapor.pop_back();
                continue;
            }
            if (!Visible) continue;
            double T = V.age / V.life;
            double eddy = V.size * T * 0.664;
            simd_float3 swirl = simd_make_float3(float(std::sin(V.age * 0.72 + V.seed * 8.0)), 0.0f,
                                                 float(std::cos(V.age * 0.59 + V.seed * 6.0)));
            simd_float3 P = V.origin + V.velocity * float(V.age * (1.0 - 0.31 * T))
                          + V.wind * float(V.age * (0.39 + 0.71 * T)) + swirl * float(eddy);
            double radius = V.size * (0.84 + 2.12 * T);
            double depth = simd_dot(P - _camPos, _camForward);
            if (depth <= 0.0) continue;
            float alpha = V.density * float(std::min(1.0, V.age * 3.7))
                        * float((1.0 - T * T * 0.96) * (1.0 - T * T * 0.96))
                        * float(std::min(1.0, depth / (0.95 * radius)));
            if (alpha > 0.004f) clouds.push_back({P, depth, radius, alpha, V.seed});
        }
        std::sort(clouds.begin(), clouds.end(), [](const Billow& a, const Billow& b) { return a.depth > b.depth; });

        std::vector<MistVertexCPU> pts;
        std::vector<uint32_t> idx;
        auto pushQuad = [&](simd_float3 A, simd_float3 B, simd_float3 D, simd_float3 E,
                            float width, float alpha, float seed, bool rain) {
            uint32_t base = uint32_t(pts.size());
            simd_float4 col = simd_make_float4(alpha, seed, rain ? 1.0f : 0.0f, 1.0f);
            pts.push_back({A, {0, 0}, col});
            pts.push_back({B, {width, 0}, col});
            pts.push_back({D, {width, 1}, col});
            pts.push_back({E, {0, 1}, col});
            idx.insert(idx.end(), {base, base + 1, base + 2, base, base + 2, base + 3});
        };

        if (Visible && Kind >= 1 && Kind <= 3 && L.runFraction > 0.0) {
            float op = float(L.runFraction * (0.42 + 0.55 * std::sqrt(Duty)));
            if (Natural) {
                auto Rim = [&](int J, double Height, double R) {
                    double A = J * kPi / 48.0;
                    return Position(R * std::cos(A), Height, R * std::sin(A));
                };
                for (int J = 0; J < 96; ++J) {
                    pushQuad(Rim(J, 1.23, 33.27), Rim(J + 1, 1.23, 33.27),
                             Rim(J + 1, 4.32, 33.18), Rim(J, 4.32, 33.18), 2.18f, op, J / 96.0f, true);
                }
            } else {
                for (int I = 0; I < Width * Rows; ++I) {
                    if (Fan(I) <= 0.0f) continue;
                    double X = CellX(I);
                    for (int Side : {-1, 1}) {
                        double Z = CellZ(I) + Side * 6.25;
                        pushQuad(Position(X - 7.92, 1.79, Z), Position(X + 7.92, 1.79, Z),
                                 Position(X + 7.92, 4.28, Z), Position(X - 7.92, 4.28, Z),
                                 15.84f, op, float(I % Width) / Width, true);
                    }
                }
            }
        }
        for (const auto& B : clouds) {
            simd_float3 R = _camRight * float(B.radius);
            simd_float3 U = _camUp * float(B.radius);
            pushQuad(B.P - R + U, B.P + R + U, B.P + R - U, B.P - R - U, 1.0f, B.alpha, B.seed, false);
        }

        if (pts.empty()) {
            L.mistIndexCount = 0;
        } else {
            L.mistVB = [_device newBufferWithBytes:pts.data() length:pts.size() * sizeof(MistVertexCPU) options:MTLResourceStorageModeShared];
            L.mistIB = [_device newBufferWithBytes:idx.data() length:idx.size() * sizeof(uint32_t) options:MTLResourceStorageModeShared];
            L.mistIndexCount = uint32_t(idx.size());
        }
    }

    // 2. Freight train & local road traffic (exact port of Vehicles.inl)
    if (_explore && _showValley) {
        _roadTime += dt;
        const double Half = 225.0;
        auto Rail = [](double T) {
            double t = std::clamp(T - 12.0, 0.0, 200.0);
            if (t < 20.0) return t * t / 40.0;
            if (t < 180.0) return t - 10.0;
            return 180.0 - (200.0 - t) * (200.0 - t) / 40.0;
        };
        double Stage = std::fmod(_roadTime + 114.0, 2.0 * Half);
        double Distance = Rail(std::min(Stage, 2.0 * Half - Stage));
        double TrainX = -1805.0 + Distance * (1828.0 / 180.0);
        // UE Offset (-66800 cm, 100*TrainX, 0) -> Three.js (TrainX, 0, 668)
        _freightOffset = simd_make_float3(float(TrainX), 0.0f, 668.0f);

        if (!_fleet.empty() && _camPos.z < 2420.0f && _camPos.z > -702.0f) {
            simd_float3 basePos[65];
            simd_quatf baseQuat[65];
            bool calc[65] = {};
            for (size_t i = 0; i < _fleet.size(); ++i) {
                const auto& V = _fleet[i];
                int slot = V.lane + 32;
                if (!calc[slot]) {
                    calc[slot] = true;
                    double dir = V.lane < 0 ? -1.0 : 1.0;
                    int ord = std::abs(V.lane) - 1;
                    double D = std::fmod(17.4 * _roadTime + ord * 288.0 + (dir < 0 ? 1626.0 : 2294.0) + 43.0 * std::sin(ord * 19.26), 3456.0);
                    double X = -157.0 + dir * (D - 1728.0);
                    double Road = MainRoadGrade(X) + 0.018;
                    double Pitch = std::atan(0.25 * (MainRoadGrade(X + 2.0) - MainRoadGrade(X - 2.0)));
                    basePos[slot] = simd_make_float3(float(X), float(Road), float(777.0 + dir * 2.063));
                    baseQuat[slot] = simd_quaternion(float(Pitch), simd_make_float3(0, 0, 1));
                }
                simd_float3 P = basePos[slot] + simd_act(baseQuat[slot], V.localPos);
                simd_quatf Q = simd_mul(baseQuat[slot], V.localQuat);
                float* Out = _trafficScene.data() + 12 * i;
                Out[2] = P.x; Out[3] = P.y; Out[4] = P.z;
                Out[5] = Q.vector.x; Out[6] = Q.vector.y; Out[7] = Q.vector.z; Out[8] = Q.vector.w;
            }
            [self uploadSceneLayer:8 data:_trafficScene.data() count:int32_t(_trafficScene.size())];
        }
    }

    // 3. Rotor spinning (exact port of Hall.cpp lines 373-399)
    bool rotorsChanged = _refreshRotors;
    for (auto& kv : _drives) {
        auto& D = kv.second;
        if (D.speed == 0.0 && D.target == 0.0) continue;
        double old = D.speed;
        D.speed += std::clamp(D.target - old, -D.brake * dt, D.accel * dt);
        if (std::abs(D.speed - D.target) < 1e-8) D.speed = D.target;
        D.angle = std::fmod(D.angle + 0.5 * (D.speed + old) * dt, kTau);
        rotorsChanged = true;
    }
    if (rotorsChanged) {
        _refreshRotors = false;
        for (size_t i = 0; i < _moving.size(); ++i) {
            const auto& M = _moving[i];
            auto it = _drives.find(M.driveId);
            double ang = (it != _drives.end()) ? it->second.angle : 0.0;
            simd_quatf spin = simd_quaternion(float(ang), M.axis);
            simd_float3 V = M.pivot + simd_act(spin, M.restPos - M.pivot);
            simd_quatf Q = simd_mul(spin, M.restQuat);
            float* Out = _rotorScene.data() + 12 * i;
            Out[2] = V.x; Out[3] = V.y; Out[4] = V.z;
            Out[5] = Q.vector.x; Out[6] = Q.vector.y; Out[7] = Q.vector.z; Out[8] = Q.vector.w;
        }
        [self uploadSceneLayer:3 data:_rotorScene.data() count:int32_t(_rotorScene.size())];
    }

    // 4. Update Audio Mixer Targets
    if (_volume > 0.0f) {
        [self updateAudioTargets];
    }
}

// ---------------------------------------------------------------------------
// Real-time Procedural Audio Engine (YardAudio.h via AVAudioEngine)
// ---------------------------------------------------------------------------
- (void)enableAmbience:(float)level {
    _volume = std::clamp(level, 0.0f, 1.0f);
    if (_volume <= 0.0f) {
        if (_audioEngine && _audioEngine.isRunning) [_audioEngine pause];
        std::lock_guard<std::mutex> lock(_audioMutex);
        _mixer = FYardMixer{};
        return;
    }
    if (!_audioEngine) {
        _audioEngine = [[AVAudioEngine alloc] init];
        AVAudioFormat* fmt = [[AVAudioFormat alloc] initStandardFormatWithSampleRate:FYardMixer::Rate channels:2];
        __weak HeatworksRenderer* weakSelf = self;
        _audioNode = [[AVAudioSourceNode alloc] initWithFormat:fmt renderBlock:^OSStatus(
            BOOL* isSilence, const AudioTimeStamp* timestamp, AVAudioFrameCount frameCount, AudioBufferList* outputData) {
            HeatworksRenderer* strong = weakSelf;
            if (!strong) { *isSilence = YES; return noErr; }
            std::vector<int16_t> pcm(frameCount * 2);
            {
                std::lock_guard<std::mutex> lock(strong->_audioMutex);
                strong->_mixer.Render(pcm.data(), int(frameCount));
            }
            float* L = reinterpret_cast<float*>(outputData->mBuffers[0].mData);
            float* R = (outputData->mNumberBuffers > 1) ? reinterpret_cast<float*>(outputData->mBuffers[1].mData) : nullptr;
            for (AVAudioFrameCount i = 0; i < frameCount; ++i) {
                float fl = float(pcm[i * 2]) / 32768.0f;
                float fr = float(pcm[i * 2 + 1]) / 32768.0f;
                if (R) { L[i] = fl; R[i] = fr; }
                else   { L[i * 2] = fl; L[i * 2 + 1] = fr; }
            }
            return noErr;
        }];
        [_audioEngine attachNode:_audioNode];
        [_audioEngine connect:_audioNode to:_audioEngine.mainMixerNode format:fmt];
    }
    [self updateAudioTargets];
    if (!_audioEngine.isRunning) {
        NSError* err = nil;
        [_audioEngine startAndReturnError:&err];
    }
}

- (void)updateAudioTargets {
    std::lock_guard<std::mutex> lock(_audioMutex);
    auto& T = _mixer.Targets;
    float base = _volume * 0.64f;
    T[0] = {base * 0.25f, base * 0.26f, 1.0f};
    for (int k = 1; k < FYardMixer::Count; ++k) T[k] = {0, 0, 0.04f};
    for (size_t i = 0; i + 7 <= _voices.size(); i += 7) {
        const float* F = &_voices[i];
        int K = int(F[0]);
        if (K < 1 || K >= FYardMixer::Count) continue;
        simd_float3 P = simd_make_float3(F[1], F[2], F[3]);
        simd_float3 dir = P - _camPos;
        float dist = simd_length(dir);
        float rad = (K == 1) ? 17.0f : (K == 2) ? 8.0f : (K == 3) ? 22.0f : 12.0f;
        float pan = (dist > 1e-4f) ? (0.86f * simd_dot(dir / dist, _camRight)) : 0.0f;
        int64_t key = int64_t(F[4]) * 16LL + int64_t(F[5]);
        auto it = _drives.find(key);
        float speed = (it != _drives.end())
                      ? float(it->second.speed / (it->second.accel * (K == 1 ? 5.8 : K == 2 ? 1.65 : 3.4) + 0.0001))
                      : F[6];
        float str = base * std::min(1.15f, std::abs(speed)) / (1.0f + (dist / rad) * (dist / rad));
        T[K].Left += str * std::sqrt(std::max(0.0f, 1.0f - pan));
        T[K].Right += str * std::sqrt(std::max(0.0f, 1.0f + pan));
        T[K].RateRatio = std::max(T[K].RateRatio, std::min(1.42f, std::abs(speed)));
    }
    for (int k = 1; k < FYardMixer::Count; ++k) {
        float lim = std::max(1.0f, std::max(T[k].Left, T[k].Right) / std::max(base, 1e-4f));
        T[k].Left /= lim;
        T[k].Right /= lim;
    }
}

// ---------------------------------------------------------------------------
// Frame Rendering (Shadow Pass + Sky + Valley + Instanced Meshes + Pipes + Streams + Mist)
// ---------------------------------------------------------------------------
- (void)mtkView:(MTKView*)view drawableSizeWillChange:(CGSize)size {
    if (size.height > 0) _camAspect = float(size.width / size.height);
}

- (void)drawInMTKView:(MTKView*)view {
    double now = CACurrentMediaTime();
    double dt = std::clamp(now - _lastFrameTime, 0.0, 0.15);
    _lastFrameTime = now;

    [self tickSimulation:dt];

    id<CAMetalDrawable> drawable = view.currentDrawable;
    MTLRenderPassDescriptor* rpd = view.currentRenderPassDescriptor;
    if (!drawable || !rpd) return;

    // Build FrameUniforms matching YardLight.inl
    FrameUniformsCPU u{};
    const bool Eve = (_mood == 1), Night = (_mood == 2), Cloud = (_mood == 3);
    const double keyPitch = Eve ? -14.0 : Night ? -39.0 : Cloud ? -66.0 : -48.0;
    const double keyYaw   = Eve ? 135.0 : Night ? 52.0  : Cloud ? -21.0 : 36.0;
    // Direction TO sun = -Light.Vector()
    simd_float3 sunDir    = -ueRotatorToThreeDir(keyPitch, keyYaw);
    simd_float3 fillDir   = -ueRotatorToThreeDir(-34.0, keyYaw - 171.0);
    simd_float3 bounceDir = -ueRotatorToThreeDir(33.0, keyYaw - 80.0);

    float sunLux = Eve ? 4.55f : Night ? 0.78f : Cloud ? 1.72f : 3.47f;
    float fillLux = Night ? 0.35f : Eve ? 1.30f : Cloud ? 2.33f : 1.69f;
    float bounceLux = Night ? 0.12f : Eve ? 0.47f : Cloud ? 1.13f : 0.70f;

    simd_float3 sunCol = Eve ? hexToLinear(0xffba75) : Night ? hexToLinear(0x97b8f9) : Cloud ? hexToLinear(0xe2ecff) : hexToLinear(0xfff0d7);
    simd_float3 fillCol = Night ? hexToLinear(0x83a9de) : hexToLinear(0xc1deff);
    simd_float3 bounceCol = Eve ? hexToLinear(0xfdd6ab) : hexToLinear(0xb8cedf);

    simd_float3 yardAmb = Eve ? simd_make_float3(1.08f, 0.70f, 0.53f)
                        : Night ? simd_make_float3(0.13f, 0.18f, 0.30f)
                        : Cloud ? simd_make_float3(0.83f, 0.94f, 1.00f)
                                : simd_make_float3(1.0f, 1.0f, 1.0f);

    simd_float3 zenith  = Night ? simd_make_float3(0.045f, 0.066f, 0.16f)
                        : Eve   ? simd_make_float3(0.81f, 0.55f, 0.55f)
                        : Cloud ? simd_make_float3(0.82f, 0.90f, 0.97f)
                                : simd_make_float3(0.84f, 0.91f, 1.02f);
    simd_float3 horizon = Night ? simd_make_float3(0.045f, 0.064f, 0.11f)
                        : Eve   ? simd_make_float3(1.17f, 0.55f, 0.18f)
                        : Cloud ? simd_make_float3(0.68f, 0.72f, 0.77f)
                                : simd_make_float3(0.32f, 0.46f, 0.62f);

    simd_float3 fogCol  = Night ? simd_make_float3(0.012f, 0.026f, 0.057f)
                        : Eve   ? simd_make_float3(0.58f, 0.38f, 0.24f)
                        : Cloud ? simd_make_float3(0.45f, 0.53f, 0.64f)
                                : simd_make_float3(0.36f, 0.50f, 0.66f);
    simd_float3 dirFog  = Eve ? simd_make_float3(0.55f, 0.25f, 0.08f) : simd_make_float3(0.09f, 0.08f, 0.06f);
    float fogDensity = Cloud ? 0.00028f : Eve ? 0.00022f : 0.00014f;
    float fogStart   = Cloud ? 260.0f : Eve ? 420.0f : 560.0f;

    // Camera matrices
    simd_float3 upRef = (std::abs(_camForward.y) > 0.999f) ? simd_make_float3(0, 0, -1) : simd_make_float3(0, 1, 0);
    simd_float4x4 viewMat = makeLookAtRH(_camPos, _camForward, upRef);
    simd_float4x4 projMat = (_camFov > 0.0f)
                            ? makePerspectiveRH(_camFov, _camAspect, 0.25f, 26000.0f, _camShiftX, _camShiftY)
                            : makeOrthoRH(-_camFov, _camAspect, 0.05f, 18600.0f, _camShiftX, _camShiftY);
    simd_float4x4 viewProj = simd_mul(projMat, viewMat);
    simd_float4x4 invViewProj = simd_inverse(viewProj);

    // Directional shadow map centered near the camera's ground focus point
    simd_float3 focus = _camPos + _camForward * std::clamp(std::abs(_camPos.y) * 1.8f, 40.0f, 420.0f);
    focus.y = 0.0f;
    float shadowSpan = std::clamp(simd_length(_camPos - focus) * 1.35f, 95.0f, 520.0f);
    simd_float3 lightEye = focus + sunDir * 600.0f;
    simd_float3 lightUp = (std::abs(sunDir.y) > 0.98f) ? simd_make_float3(0, 0, -1) : simd_make_float3(0, 1, 0);
    simd_float4x4 shadowView = makeLookAtRH(lightEye, -sunDir, lightUp);
    simd_float4x4 shadowProj = makeOrthoRH(shadowSpan * 2.0f, 1.0f, 10.0f, 1600.0f, 0, 0);
    simd_float4x4 shadowVP = simd_mul(shadowProj, shadowView);

    u.viewProj = viewProj;
    u.shadowViewProj = shadowVP;
    u.cameraPos = simd_make_float4(_camPos, float(now - _startTime));
    u.sunDir = simd_make_float4(sunDir, float(_mood));
    u.sunColor = simd_make_float4(sunCol * sunLux, 1.0f);
    u.fillDir = simd_make_float4(fillDir, 0.0f);
    u.fillColor = simd_make_float4(fillCol * fillLux, 1.0f);
    u.bounceDir = simd_make_float4(bounceDir, 0.0f);
    u.bounceColor = simd_make_float4(bounceCol * bounceLux, 1.0f);
    u.ambientColor = simd_make_float4(yardAmb, 1.0f);
    u.fogColor = simd_make_float4(fogCol, fogDensity);
    u.fogParams = simd_make_float4(fogStart, 0.0018f, 0.88f, _showValley ? 1.0f : 0.0f);
    u.dirFogColor = simd_make_float4(dirFog, 0.0018f);
    u.skyZenith = simd_make_float4(zenith, 1.0f);
    u.skyHorizon = simd_make_float4(horizon, 1.0f);

    float lampPower = Night ? 2.7f : Eve ? 0.86f : 0.0f;
    u.localLightCount = (lampPower > 0.0f) ? int32_t(std::min(_lamps.size(), size_t(28))) : 0;
    for (int i = 0; i < u.localLightCount; ++i) {
        u.localLights[i] = simd_make_float4(_lamps[i], lampPower);
    }

    id<MTLCommandBuffer> cb = [_queue commandBuffer];

    // -----------------------------------------------------------------------
    // Pass 1: Directional Shadow Map Pass
    // -----------------------------------------------------------------------
    {
        MTLRenderPassDescriptor* sp = [MTLRenderPassDescriptor renderPassDescriptor];
        sp.depthAttachment.texture = _shadowMap;
        sp.depthAttachment.loadAction = MTLLoadActionClear;
        sp.depthAttachment.storeAction = MTLStoreActionStore;
        sp.depthAttachment.clearDepth = 1.0;

        id<MTLRenderCommandEncoder> enc = [cb renderCommandEncoderWithDescriptor:sp];
        [enc setDepthStencilState:_depthDefault];
        [enc setCullMode:MTLCullModeBack];
        [enc setDepthBias:2.0f slopeScale:2.0f clamp:0.02f];
        [enc setVertexBytes:&u length:sizeof(u) atIndex:0];

        // Equipment & building shadows
        [enc setRenderPipelineState:_instShadowPipe];
        for (auto& kv : _batches) {
            auto& b = kv.second;
            if (b.instanceCount == 0 || b.layer == 2 || b.foliageTag >= 0) continue;
            if (b.layer >= 6 && !_explore) continue;
            const auto& sh = _shapes[b.shape];
            [enc setVertexBuffer:b.instanceBuffer offset:0 atIndex:1];
            [enc setVertexBuffer:sh.vb offset:0 atIndex:2];
            [enc drawIndexedPrimitives:MTLPrimitiveTypeTriangle
                            indexCount:sh.indexCount
                             indexType:MTLIndexTypeUInt32
                           indexBuffer:sh.ib
                     indexBufferOffset:0
                         instanceCount:b.instanceCount];
        }

        // Pipe shadows
        if (!_pipes.empty()) {
            [enc setRenderPipelineState:_pipeShadowPipe];
            for (const auto& p : _pipes) {
                [enc setVertexBuffer:p.vb offset:0 atIndex:2];
                [enc drawIndexedPrimitives:MTLPrimitiveTypeTriangle
                                indexCount:p.indexCount
                                 indexType:MTLIndexTypeUInt32
                               indexBuffer:p.ib
                         indexBufferOffset:0];
            }
        }
        [enc endEncoding];
    }

    // -----------------------------------------------------------------------
    // Pass 2: Main 3D Scene Pass
    // -----------------------------------------------------------------------
    {
        id<MTLRenderCommandEncoder> enc = [cb renderCommandEncoderWithDescriptor:rpd];

        // 2a. Sky Fullscreen
        [enc setRenderPipelineState:_skyPipe];
        [enc setDepthStencilState:_depthAlways];
        [enc setCullMode:MTLCullModeNone];
        [enc setFragmentBytes:&u length:sizeof(u) atIndex:0];
        [enc setFragmentBytes:&invViewProj length:sizeof(invViewProj) atIndex:1];
        [enc setFragmentTexture:_skyPhoto atIndex:0];
        [enc setFragmentSamplerState:_clampSamp atIndex:0];
        [enc drawPrimitives:MTLPrimitiveTypeTriangle vertexStart:0 vertexCount:3];

        [enc setDepthStencilState:_depthDefault];
        [enc setVertexBytes:&u length:sizeof(u) atIndex:0];
        [enc setFragmentBytes:&u length:sizeof(u) atIndex:0];

        // 2b. Valley Terrain & River
        if (_showValley && _valley.terrainIndexCount > 0) {
            [enc setCullMode:MTLCullModeBack];
            [enc setRenderPipelineState:_terrainPipe];
            [enc setVertexBuffer:_valley.terrainVB offset:0 atIndex:2];
            [enc setFragmentTexture:_sodTex atIndex:0];
            [enc setFragmentTexture:_meadowTex atIndex:1];
            [enc setFragmentTexture:_cragTex atIndex:2];
            [enc setFragmentTexture:_sodNormTex atIndex:3];
            [enc setFragmentTexture:_shadowMap atIndex:4];
            [enc setFragmentSamplerState:_repSamp atIndex:0];
            [enc setFragmentSamplerState:_shadowSamp atIndex:1];
            [enc drawIndexedPrimitives:MTLPrimitiveTypeTriangle
                            indexCount:_valley.terrainIndexCount
                             indexType:MTLIndexTypeUInt32
                           indexBuffer:_valley.terrainIB
                     indexBufferOffset:0];

            // River
            [enc setRenderPipelineState:_riverPipe];
            [enc setVertexBuffer:_valley.riverVB offset:0 atIndex:2];
            [enc drawIndexedPrimitives:MTLPrimitiveTypeTriangle
                            indexCount:_valley.riverIndexCount
                             indexType:MTLIndexTypeUInt32
                           indexBuffer:_valley.riverIB
                     indexBufferOffset:0];

            // Woodland groves, ridge forests, boulders & bank grass
            [enc setCullMode:MTLCullModeNone];
            [enc setRenderPipelineState:_treePipe];
            [enc setFragmentTexture:_leafDiffTex atIndex:0];
            [enc setFragmentTexture:_leafAlphaTex atIndex:1];
            [enc setFragmentTexture:_needleDiffTex atIndex:2];
            [enc setFragmentTexture:_needleAlphaTex atIndex:3];
            [enc setFragmentTexture:_shadowMap atIndex:4];
            [enc setFragmentSamplerState:_clampSamp atIndex:0];
            [enc setFragmentSamplerState:_shadowSamp atIndex:1];
            for (const auto& g : _valley.groves) {
                if (g.instanceCount == 0 || g.indexCount == 0) continue;
                int mode = g.treeMode;
                [enc setFragmentBytes:&mode length:sizeof(mode) atIndex:1];
                [enc setVertexBuffer:g.instanceBuffer offset:0 atIndex:1];
                [enc setVertexBuffer:g.vertexBuffer offset:0 atIndex:2];
                [enc drawIndexedPrimitives:MTLPrimitiveTypeTriangle
                                indexCount:g.indexCount
                                 indexType:MTLIndexTypeUInt32
                               indexBuffer:g.indexBuffer
                         indexBufferOffset:0
                             instanceCount:g.instanceCount];
            }
        }

        // 2c. Site decorative foliage instances (0x71bd42..44)
        [enc setCullMode:MTLCullModeNone];
        [enc setRenderPipelineState:_treePipe];
        [enc setFragmentTexture:_leafDiffTex atIndex:0];
        [enc setFragmentTexture:_leafAlphaTex atIndex:1];
        [enc setFragmentTexture:_needleDiffTex atIndex:2];
        [enc setFragmentTexture:_needleAlphaTex atIndex:3];
        [enc setFragmentTexture:_shadowMap atIndex:4];
        [enc setFragmentSamplerState:_clampSamp atIndex:0];
        [enc setFragmentSamplerState:_shadowSamp atIndex:1];
        for (auto& kv : _batches) {
            auto& b = kv.second;
            if (b.instanceCount == 0 || b.foliageTag < 0) continue;
            if (b.layer >= 6 && !_explore) continue;
            const auto& plant = _valley.sitePlants[b.foliageTag];
            int mode = plant.treeMode;
            [enc setFragmentBytes:&mode length:sizeof(mode) atIndex:1];
            [enc setVertexBuffer:b.instanceBuffer offset:0 atIndex:1];
            [enc setVertexBuffer:plant.vertexBuffer offset:0 atIndex:2];
            [enc drawIndexedPrimitives:MTLPrimitiveTypeTriangle
                            indexCount:plant.indexCount
                             indexType:MTLIndexTypeUInt32
                           indexBuffer:plant.indexBuffer
                     indexBufferOffset:0
                         instanceCount:b.instanceCount];
        }

        // 2d. Instanced Equipment, Buildings, Rotors, Dragset, Peer Stations, District, Freight, Traffic
        [enc setCullMode:MTLCullModeNone]; // Some turned/cutaway shells are viewed from both sides!
        [enc setRenderPipelineState:_instPipe];
        [enc setFragmentTexture:_concreteDiffTex atIndex:0];
        [enc setFragmentTexture:_concreteRoughTex atIndex:1];
        [enc setFragmentTexture:_asphaltTex atIndex:2];
        [enc setFragmentTexture:_shadowMap atIndex:3];
        [enc setFragmentSamplerState:_repSamp atIndex:0];
        [enc setFragmentSamplerState:_shadowSamp atIndex:1];

        for (auto& kv : _batches) {
            auto& b = kv.second;
            if (b.instanceCount == 0 || b.foliageTag >= 0) continue;
            if (b.layer >= 6 && !_explore) continue;

            // Handle dynamic layer offset for dragset (layer 4) and freight train (layer 7)
            FrameUniformsCPU localU = u;
            bool shifted = false;
            simd_float3 offset = simd_make_float3(0, 0, 0);
            if (b.layer == 4 && simd_length_squared(_dragOffset) > 1e-6f) { offset = _dragOffset; shifted = true; }
            if (b.layer == 7 && simd_length_squared(_freightOffset) > 1e-6f) { offset = _freightOffset; shifted = true; }
            if (shifted) {
                simd_float4x4 T = matrix_identity_float4x4;
                T.columns[3] = simd_make_float4(offset, 1.0f);
                localU.viewProj = simd_mul(u.viewProj, T);
                [enc setVertexBytes:&localU length:sizeof(localU) atIndex:0];
            }

            BatchUniformsCPU bu = b.uniforms;
            if (b.waterLoop >= 0 && b.waterLoop < 9) {
                const auto& wl = _waterLoops[b.waterLoop];
                double theta = wl.signal[4] * kPi * 0.5;
                bu.waterOrigin = simd_make_float4(wl.signal[1], wl.signal[3], float(std::cos(theta)), float(std::sin(theta)));
                bu.waterState  = simd_make_float4(wl.signal[0], float(wl.runFraction), float(wl.travel), 0.0f);
            }

            const auto& sh = _shapes[b.shape];
            [enc setFragmentBytes:&bu length:sizeof(bu) atIndex:1];
            [enc setVertexBuffer:b.instanceBuffer offset:0 atIndex:1];
            [enc setVertexBuffer:sh.vb offset:0 atIndex:2];
            [enc drawIndexedPrimitives:MTLPrimitiveTypeTriangle
                            indexCount:sh.indexCount
                             indexType:MTLIndexTypeUInt32
                           indexBuffer:sh.ib
                     indexBufferOffset:0
                         instanceCount:b.instanceCount];

            if (shifted) {
                [enc setVertexBytes:&u length:sizeof(u) atIndex:0];
            }
        }

        // 2e. Swept Pipework
        if (!_pipes.empty()) {
            [enc setRenderPipelineState:_pipeworkPipe];
            [enc setFragmentTexture:_shadowMap atIndex:0];
            [enc setFragmentSamplerState:_shadowSamp atIndex:0];
            for (const auto& p : _pipes) {
                BatchUniformsCPU bu{};
                bu.color = simd_make_float4(p.linearColor, 0.38f);
                bu.params = simd_make_float4(0.22f, 0.0f, 0.0f, p.isSelected ? 1.0f : 0.0f);
                if (p.isWater && p.waterLoop >= 0 && p.waterLoop < 9) {
                    const auto& wl = _waterLoops[p.waterLoop];
                    bu.waterState = simd_make_float4(wl.signal[0], float(wl.runFraction), float(wl.travel), 1.0f);
                }
                [enc setFragmentBytes:&bu length:sizeof(bu) atIndex:1];
                [enc setVertexBuffer:p.vb offset:0 atIndex:2];
                [enc drawIndexedPrimitives:MTLPrimitiveTypeTriangle
                                indexCount:p.indexCount
                                 indexType:MTLIndexTypeUInt32
                               indexBuffer:p.ib
                         indexBufferOffset:0];
            }
        }

        // 2f. Translucent Process Flow Streamlines
        if (!_streamVBs.empty()) {
            [enc setDepthStencilState:_depthReadOnly];
            [enc setRenderPipelineState:_streamPipe];
            for (size_t i = 0; i < _streamVBs.size(); ++i) {
                [enc setVertexBuffer:_streamVBs[i] offset:0 atIndex:2];
                [enc drawIndexedPrimitives:MTLPrimitiveTypeTriangle
                                indexCount:_streamCounts[i]
                                 indexType:MTLIndexTypeUInt32
                               indexBuffer:_streamIBs[i]
                         indexBufferOffset:0];
            }
        }

        // 2g. Translucent Cooling Plumes & Falling Rain Curtains
        {
            [enc setDepthStencilState:_depthReadOnly];
            [enc setRenderPipelineState:_mistPipe];
            for (int slot = 0; slot < 9; ++slot) {
                const auto& L = _waterLoops[slot];
                if (L.mistIndexCount == 0 || !L.mistVB || !L.mistIB) continue;
                [enc setVertexBuffer:L.mistVB offset:0 atIndex:2];
                [enc drawIndexedPrimitives:MTLPrimitiveTypeTriangle
                                indexCount:L.mistIndexCount
                                 indexType:MTLIndexTypeUInt32
                               indexBuffer:L.mistIB
                         indexBufferOffset:0];
            }
        }

        [enc endEncoding];
    }

    if (_captureEnabled) {
        id<MTLTexture> srcTex = drawable.texture;
        uint32_t w = uint32_t(srcTex.width), h = uint32_t(srcTex.height);
        if (!_readbackTex || _readbackW != w || _readbackH != h) {
            MTLTextureDescriptor* rd = [MTLTextureDescriptor texture2DDescriptorWithPixelFormat:MTLPixelFormatBGRA8Unorm width:w height:h mipmapped:NO];
            rd.storageMode = MTLStorageModeShared;
            rd.usage = MTLTextureUsageShaderRead;
            _readbackTex = [_device newTextureWithDescriptor:rd];
            _readbackW = w; _readbackH = h;
            _readbackBytes.resize(size_t(w) * size_t(h) * 4);
        }
        id<MTLBlitCommandEncoder> blit = [cb blitCommandEncoder];
        [blit copyFromTexture:srcTex sourceSlice:0 sourceLevel:0 sourceOrigin:MTLOriginMake(0, 0, 0)
                   sourceSize:MTLSizeMake(w, h, 1)
                    toTexture:_readbackTex destinationSlice:0 destinationLevel:0 destinationOrigin:MTLOriginMake(0, 0, 0)];
        [blit endEncoding];
    }

    [cb presentDrawable:drawable];
    [cb commit];
    if (_captureEnabled && _readbackTex) {
        [cb waitUntilCompleted];
        [_readbackTex getBytes:_readbackBytes.data() bytesPerRow:_readbackW * 4
                    fromRegion:MTLRegionMake2D(0, 0, _readbackW, _readbackH) mipmapLevel:0];
    }
}

- (void)enableFrameCapture:(BOOL)enabled {
    _captureEnabled = enabled;
}

- (CGImageRef)copyLastMetalFrameCGImage {
    if (!_readbackW || !_readbackH || _readbackBytes.empty()) return nullptr;
    CGColorSpaceRef cs = CGColorSpaceCreateDeviceRGB();
    CGDataProviderRef prov = CGDataProviderCreateWithData(nullptr, _readbackBytes.data(), _readbackBytes.size(), nullptr);
    CGImageRef img = CGImageCreate(_readbackW, _readbackH, 8, 32, _readbackW * 4, cs,
                                   uint32_t(kCGBitmapByteOrder32Little) | uint32_t(kCGImageAlphaPremultipliedFirst),
                                   prov, nullptr, false, kCGRenderingIntentDefault);
    CGDataProviderRelease(prov);
    CGColorSpaceRelease(cs);
    // Copy into an independent CGImage so _readbackBytes can be overwritten next frame
    CGColorSpaceRef cs2 = CGColorSpaceCreateDeviceRGB();
    CGContextRef ctx = CGBitmapContextCreate(nullptr, _readbackW, _readbackH, 8, _readbackW * 4,
                                             cs2,
                                             uint32_t(kCGBitmapByteOrder32Little) | uint32_t(kCGImageAlphaPremultipliedFirst));
    CGColorSpaceRelease(cs2);
    CGContextDrawImage(ctx, CGRectMake(0, 0, _readbackW, _readbackH), img);
    CGImageRef copy = CGBitmapContextCreateImage(ctx);
    CGImageRelease(img);
    CGContextRelease(ctx);
    return copy;
}

- (void)shutdown {
    if (_audioEngine && _audioEngine.isRunning) {
        [_audioEngine stop];
    }
}

@end
