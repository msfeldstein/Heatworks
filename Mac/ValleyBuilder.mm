#import "ValleyBuilder.h"
#import <Foundation/Foundation.h>
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <fstream>

namespace {

constexpr double Water = -2.15;
constexpr double Pi = 3.14159265358979323846;
constexpr double Tau = 2.0 * Pi;

// Deterministic UE-style LCG matching FRandomStream
struct RandStream {
    uint32_t seed;
    explicit RandStream(int32_t s) : seed(static_cast<uint32_t>(s)) {}
    float frand() {
        seed = seed * 196314165u + 907633515u;
        uint32_t bits = 0x3F800000u | (seed >> 9);
        float f;
        std::memcpy(&f, &bits, sizeof(f));
        return f - 1.0f;
    }
    double range(double a, double b) { return a + (b - a) * double(frand()); }
    int randRange(int lo, int hi) {
        if (hi <= lo) return lo;
        return lo + int(frand() * float(hi - lo + 1)) % (hi - lo + 1);
    }
};

// Classic Ken Perlin improved 2D gradient noise (matching UE FMath::PerlinNoise2D)
static const uint8_t kPerm[512] = {
    151,160,137,91,90,15,131,13,201,95,96,53,194,233,7,225,140,36,103,30,69,142,
    8,99,37,240,21,10,23,190,6,148,247,120,234,75,0,26,197,62,94,252,219,203,117,
    35,11,32,57,177,33,88,237,149,56,87,174,20,125,136,171,168,68,175,74,165,71,
    134,139,48,27,166,77,146,158,231,83,111,229,122,60,211,133,230,220,105,92,41,
    55,46,245,40,244,102,143,54,65,25,63,161,1,216,80,73,209,76,132,187,208,89,
    18,169,200,196,135,130,116,188,159,86,164,100,109,198,173,186,3,64,52,217,226,
    250,124,123,5,202,38,147,118,126,255,82,85,212,207,206,59,227,47,16,58,17,182,
    189,28,42,223,183,170,213,119,248,152,2,44,154,163,70,221,153,101,155,167,43,
    172,9,129,22,39,253,19,98,108,110,79,113,224,232,178,185,112,104,218,246,97,
    228,251,34,242,193,238,210,144,12,191,179,162,241,81,51,145,235,249,14,239,
    107,49,192,214,31,181,199,106,157,184,84,204,176,115,121,50,45,127,4,150,254,
    138,236,205,93,222,114,67,29,24,72,243,141,128,195,78,66,215,61,156,180,
    151,160,137,91,90,15,131,13,201,95,96,53,194,233,7,225,140,36,103,30,69,142,
    8,99,37,240,21,10,23,190,6,148,247,120,234,75,0,26,197,62,94,252,219,203,117,
    35,11,32,57,177,33,88,237,149,56,87,174,20,125,136,171,168,68,175,74,165,71,
    134,139,48,27,166,77,146,158,231,83,111,229,122,60,211,133,230,220,105,92,41,
    55,46,245,40,244,102,143,54,65,25,63,161,1,216,80,73,209,76,132,187,208,89,
    18,169,200,196,135,130,116,188,159,86,164,100,109,198,173,186,3,64,52,217,226,
    250,124,123,5,202,38,147,118,126,255,82,85,212,207,206,59,227,47,16,58,17,182,
    189,28,42,223,183,170,213,119,248,152,2,44,154,163,70,221,153,101,155,167,43,
    172,9,129,22,39,253,19,98,108,110,79,113,224,232,178,185,112,104,218,246,97,
    228,251,34,242,193,238,210,144,12,191,179,162,241,81,51,145,235,249,14,239,
    107,49,192,214,31,181,199,106,157,184,84,204,176,115,121,50,45,127,4,150,254,
    138,236,205,93,222,114,67,29,24,72,243,141,128,195,78,66,215,61,156,180
};

inline double fade(double t) { return t * t * t * (t * (t * 6.0 - 15.0) + 10.0); }
inline double lerpD(double a, double b, double t) { return a + (b - a) * t; }
inline double clampD(double v, double lo, double hi) { return v < lo ? lo : (v > hi ? hi : v); }

inline double grad2(int hash, double x, double y) {
    switch (hash & 7) {
        case 0: return  x + y;
        case 1: return -x + y;
        case 2: return  x - y;
        case 3: return -x - y;
        case 4: return  x;
        case 5: return -x;
        case 6: return  y;
        default: return -y;
    }
}

double perlin2D(double x, double y) {
    double fx = std::floor(x), fy = std::floor(y);
    int X = int(fx) & 255, Y = int(fy) & 255;
    x -= fx; y -= fy;
    double u = fade(x), v = fade(y);
    int A = kPerm[X] + Y;
    int B = kPerm[X + 1] + Y;
    return lerpD(
        lerpD(grad2(kPerm[A], x, y), grad2(kPerm[B], x - 1.0, y), u),
        lerpD(grad2(kPerm[A + 1], x, y - 1.0), grad2(kPerm[B + 1], x - 1.0, y - 1.0), u),
        v);
}

inline double Blend(double A, double B, double V) {
    double T = clampD((V - A) / (B - A), 0.0, 1.0);
    return T * T * (3.0 - 2.0 * T);
}

inline double Noise(double X, double Z, double Scale) {
    return perlin2D(X / Scale + 73.187, Z / Scale - 37.495);
}

double Channel(double Z) {
    const double Far = Blend(1280.0, 2530.0, std::abs(Z));
    return 423.0 + Blend(2860.0, 7400.0, std::abs(Z)) * 1130.0 * std::sin(0.00122 * Z)
         + 25.0 * std::sin(Z * 0.0072 + 0.72) + 11.0 * std::sin(Z * 0.016)
         + Far * (175.0 * std::sin(Z * 0.0025) + 120.0 * Noise(Z, 1.0, 420.0));
}

double Bank(double X, double Z) {
    const double Centre = Channel(Z);
    const double Width = 69.0 + 8.0 * std::cos(Z * 0.012) + 8.0 * Noise(Z, 9.0, 75.0) + 3.6 * Noise(Z, 4.0, 22.0);
    return std::abs(X - Centre) - Width;
}

double Boundary(double X, double Z) {
    const double Pad = std::max(std::abs(X + 600.0) - 913.0, std::abs(Z) - 614.0);
    const double Yard = std::max(std::abs(X) - 68.0, std::abs(Z + 644.0) - 36.0);
    return std::min(Pad, Yard);
}

// Port of DistrictGrade.inl
double RouteLevel(double X) {
    return 12.0 * Blend(-148.0, 248.0, X) + 23.0 * Blend(986.0, 1460.0, X);
}

double EaseGrade(double X, double Z, double H, double Shore) {
    if (X < -2510.0 || X > 2260.0 || Z < -1830.0 || Z > 1890.0) return H;
    const double West = std::max(std::abs(X + 1580.0) - 10.0, std::abs(Z) - 869.0);
    const double Rail = std::max(std::abs(Z - 668.0) - 21.0, std::abs(X + 890.0) - 1101.0);
    const double Service = std::max(std::abs(X + 746.0) - 22.0, std::abs(Z - 688.0) - 96.0);
    const double Landing = std::max(std::abs(X + 540.0) - 155.0, std::abs(Z - 694.0) - 39.0);
    const double Flat = std::min(std::min(West, Rail), std::min(Service, Landing));
    const double Feather = clampD(89.0 + 1.53 * H, 98.0, 482.0);
    double C = lerpD(-0.098, H, Blend(0.0, Feather, Flat));
    const double Town = std::max(std::abs(X - 770.0) - 183.0, std::abs(Z - 564.0) - 228.0);
    const double East = std::max(std::abs(X - 681.0) - 14.0, std::abs(Z) - 1290.0);
    C = lerpD(11.902, C, Blend(0.0, Feather, std::min(Town, East)));
    const double Road = std::max(std::abs(Z - 777.0) - 11.0, std::abs(X + 132.0) - 1900.0);
    const double Waterway = std::min(X - 264.0, 570.0 - X);
    double Roadbed = RouteLevel(X) - 0.098;
    if (Waterway > 0.0) Roadbed = lerpD(Roadbed, std::min(C, 1.0), Blend(1.0, 26.0, Waterway));
    const double End = std::max(-1792.0 - X, X - 1477.0);
    const double Lip = std::abs(Z - 777.0);
    C = lerpD(Roadbed, C, Blend(0.0, lerpD(48.0, Feather, Blend(1030.0, 1400.0, std::abs(X))), Road));
    if (End > -29.0) {
        const double Cut = Blend(-24.0, 2.0, End + std::min(21.0, Lip * 0.87));
        const double Rock = 14.0 + Noise(X, Z, 50.0) * 4.0 + 0.153 * End;
        const double Shoulder = Blend(11.0, 35.0, Lip);
        C = std::max(C, Roadbed + Cut * Rock * Blend(214.0, 84.0, End) * Blend(98.0, 34.0, Lip) * Shoulder);
        if (End > 69.0) C = lerpD(C, H, Blend(69.0, 238.0, End));
    }
    return lerpD(H, C, Blend(6.0, 29.0, Shore));
}

bool Reserved(double X, double Z) {
    if (std::abs(Z + 707.0) < 24.0 && X > -1581.0 && X < 597.0) return true;
    if (std::abs(Z - 777.0) < 18.0 && X > -2054.0 && X < 1780.0) return true;
    if (std::abs(X + 1580.0) < 14.0 && std::abs(Z) < 891.0) return true;
    if (std::abs(X - 681.0) < 18.0 && std::abs(Z) < 1300.0) return true;
    if (std::abs(X + 746.0) < 24.0 && Z > 593.0 && Z < 788.0) return true;
    if (std::abs(X + 540.0) < 165.0 && std::abs(Z - 694.0) < 42.0) return true;
    if (std::abs(Z - 668.0) < 21.0 && X > -2000.0 && X < 205.0) return true;
    if (X > 587.0 && X < 953.0 && Z > 336.0 && Z < 798.0) return true;
    return false;
}

double Relief(double X, double Z) {
    const double D = Boundary(X, Z);
    if (D < 3.0) return -0.073;
    const double Shore = Bank(X, Z);
    if (Shore < -19.0) return Water - 3.0;
    const double R = std::sqrt(X * X + Z * Z);
    const double Warp = X + 112.0 * Noise(X, Z, 602.0), Q = Z + 146.0 * Noise(Z, -X, 710.0);
    const double Long = Blend(1260.0, 4120.0, R);
    const double Belt = Blend(367.0, 1610.0, R);
    const double Rough = Noise(X, Z, 284.0) + 0.41 * Noise(X, Z, 144.0) + 0.16 * Noise(X, Z, 72.0) + 0.057 * Noise(X, Z, 36.0);
    const double Main = Noise(Warp, Q, 1140.0);
    const double Crest = 0.83 - std::sqrt(0.035 + Main * Main);
    const double Spine = 0.43 - std::abs(Noise(Warp + Rough * 36.0, Q, 340.0));
    const double Talus = Noise(Q + 41.0 * Noise(X, Z, 120.0), Warp, 113.0);
    const double Ridge = Belt * (91.0 + 32.0 * Rough + 91.0 * Noise(Warp, Q, 652.0) + 24.0 * Spine + 6.0 * Talus)
        + Long * (126.0 + 353.0 * Crest + 65.0 * Rough + 143.0 * Noise(Q, Warp, 1750.0) + 82.0 * Spine + 18.0 * Talus)
        + Blend(3400.0, 8140.0, R) * (176.0 + 496.0 * Crest + 143.0 * Spine + 78.0 * Rough + 36.0 * Talus);
    const double Hills = Blend(5.0, 170.0, D) * (9.0 + 12.0 * Noise(X, Z, 122.0) + 4.5 * Noise(X, Z, 48.0) + 1.2 * Noise(X, Z, 19.0));
    const double Plateau = std::max(0.0, Ridge * Blend(3.0, 480.0, D) + Hills);
    const double Valley = Blend(16.0, 278.0 + Long * 502.0 + 482.0 * Blend(2950.0, 7400.0, R), Shore);
    double H = -0.073 + Plateau * Valley + Blend(2.0, 42.0, D) * (0.95 * Noise(X, Z, 15.0) + 0.24 * Noise(X, Z, 5.0));
    H -= 2.08 * (1.0 - Blend(0.0, 12.0, Shore)) + 3.08 * (1.0 - Blend(-18.0, 0.0, Shore));
    const double Utility = std::max(std::abs(Z + 707.0) - 5.0, std::max(-1544.0 - X, X - 560.0));
    if (Shore > 15.0) H = lerpD(-0.073, H, Blend(0.0, 24.0, Utility));
    return EaseGrade(X, Z, H, Shore);
}

inline float srgbToLinear(uint8_t c) {
    float s = float(c) / 255.0f;
    return (s <= 0.04045f) ? (s / 12.92f) : std::pow((s + 0.055f) / 1.055f, 2.4f);
}

inline simd_float3 RGB(int C) {
    return simd_make_float3(srgbToLinear((C >> 16) & 255),
                            srgbToLinear((C >> 8) & 255),
                            srgbToLinear(C & 255));
}

inline simd_float3 Mix3(simd_float3 A, simd_float3 B, double F) {
    float t = float(clampD(F, 0.0, 1.0));
    return A + (B - A) * t;
}

simd_float3 Vegetation(double X, double Z, double H) {
    const double D = Boundary(X, Z), Shore = Bank(X, Z);
    const double Heat = Noise(Z, X, 143.0), Patch = Noise(X, Z, 40.0);
    simd_float3 Grass = Mix3(RGB(0x506937), RGB(0x8b894e), 0.48 + 0.7 * Heat + 0.5 * Patch);
    Grass = Mix3(Grass, RGB(0x253e2b), Blend(8.0, 85.0, H) * 0.89);
    Grass = Mix3(Grass, RGB(0x687266), Blend(124.0, 430.0, H) * 0.58);
    Grass = Mix3(Grass, RGB(0x787976), Blend(400.0, 775.0, H + Heat * 190.0));
    Grass = Mix3(Grass, RGB(0xcaccc7), Blend(966.0, 1240.0, H + Patch * 71.0));
    if (D < 11.0) Grass = Mix3(Mix3(RGB(0x506e39), RGB(0x728145), 0.5 + Patch * 0.48), Grass, Blend(1.0, 11.0, D));
    if (Shore < 15.0) Grass = Mix3(RGB(0x998c71), Grass, Blend(2.0, 13.0, Shore + Patch * 4.0));
    return Grass;
}

std::vector<double> BuildGrid(bool Along) {
    std::vector<double> Space;
    for (double P = -11200.0; P <= 11200.0;) {
        Space.push_back(P);
        const double A = std::abs(P);
        // Slightly coarser outer step keeps triangle count snappy while keeping full near-site precision
        double Step = A < 710.0 ? 8.0 : A < 1830.0 ? 16.0 : A < 3380.0 ? 36.0 : A < 6400.0 ? 75.0 : 140.0;
        if (Along && A < 725.0) Step = 6.0;
        if (!Along && P > 302.0 && P < 542.0) Step = 4.0;
        P += Step;
    }
    if (Along) {
        double extras[] = {-714.0,-700.0,-679.0,-608.0,608.0,653.0,683.0,750.0,767.0,777.0,787.0,803.0};
        for (double v : extras) Space.push_back(v);
    } else {
        double extras[] = {-1590.0,-1570.0,-1510.0,-750.0,-742.0,264.0,270.0,287.0,548.0,564.0,570.0,671.0,691.0};
        for (double v : extras) Space.push_back(v);
    }
    std::sort(Space.begin(), Space.end());
    std::vector<double> Clean;
    for (double v : Space) {
        if (Clean.empty() || v - Clean.back() >= 0.041) Clean.push_back(v);
    }
    return Clean;
}

struct StandSurvey {
    std::vector<double> xs, zs;
    std::vector<float> h;
    double sample(double X, double Z) const {
        if (h.empty()) return Relief(X, Z);
        auto cell = [](const std::vector<double>& vals, double p) {
            int a = 0, b = int(vals.size()) - 1;
            while (a + 1 < b) {
                int k = (a + b) / 2;
                if (vals[k] > p) b = k; else a = k;
            }
            return a;
        };
        int i = cell(xs, X), j = cell(zs, Z), N = int(xs.size());
        double u = clampD((X - xs[i]) / (xs[i + 1] - xs[i]), 0.0, 1.0);
        double v = clampD((Z - zs[j]) / (zs[j + 1] - zs[j]), 0.0, 1.0);
        int K = i + N * j;
        if (u + v <= 1.0) return (1.0 - u - v) * h[K] + u * h[K + 1] + v * h[K + N];
        return (u + v - 1.0) * h[K + 1 + N] + (1.0 - u) * h[K + N] + (1.0 - v) * h[K + 1];
    }
};

// Procedural Tree Mesh Builder (converts UE Z-up local space to Three.js Y-up local space)
struct TreeMeshCPU {
    std::vector<TreeVertexCPU> verts;
    std::vector<uint32_t> indices;
    RandStream rng;

    explicit TreeMeshCPU(int seed) : rng(seed) {}

    double R(double a, double b) { return rng.range(a, b); }
    static simd_float3 Dir(double a) { return simd_make_float3(float(std::cos(a)), float(std::sin(a)), 0.0f); }

    // UE local (ux, uy, uz) -> Three.js local (uy, uz, -ux)
    static simd_float3 toThree(simd_float3 ue) {
        return simd_make_float3(ue.y, ue.z, -ue.x);
    }

    uint32_t pt(simd_float3 uePos, simd_float3 ueNorm, simd_float3 col, double u = -1.0, double v = 0.0) {
        float len = simd_length(ueNorm);
        simd_float3 n = len > 1e-6f ? (ueNorm / len) : simd_make_float3(0, 0, 1);
        TreeVertexCPU tv;
        tv.pos = toThree(uePos);
        tv.normal = toThree(n);
        tv.uv = simd_make_float2(float(u), float(v));
        tv.color = simd_make_float4(col.x, col.y, col.z, 1.0f);
        uint32_t id = uint32_t(verts.size());
        verts.push_back(tv);
        return id;
    }

    void tri(uint32_t a, uint32_t b, uint32_t c) {
        // Flip winding when converting UE LH to Three.js RH
        indices.push_back(a);
        indices.push_back(c);
        indices.push_back(b);
    }

    static void bestAxes(simd_float3 axis, simd_float3& u, simd_float3& v) {
        simd_float3 ref = (std::abs(axis.z) < 0.9f) ? simd_make_float3(0, 0, 1) : simd_make_float3(1, 0, 0);
        u = simd_normalize(simd_cross(ref, axis));
        v = simd_normalize(simd_cross(axis, u));
    }

    void stem(simd_float3 base, simd_float3 top, double r1, double r2, int sides) {
        simd_float3 diff = top - base;
        float len = simd_length(diff);
        if (len < 1e-6f) return;
        simd_float3 u, v;
        bestAxes(diff / len, u, v);
        simd_float3 col = RGB(0x584736);
        uint32_t A = 0, B = 0;
        for (int i = 0; i <= sides; ++i) {
            double w = Tau * i / sides;
            simd_float3 out = u * float(std::cos(w)) + v * float(std::sin(w));
            uint32_t C = pt(base + out * float(r1), out, col * 0.62f);
            uint32_t D = pt(top + out * float(r2), out, col);
            if (i > 0) { tri(A, B, C); tri(C, B, D); }
            A = C; B = D;
        }
    }

    void spray(simd_float3 root, simd_float3 tip, simd_float3 side, simd_float3 col, bool fir) {
        simd_float3 Z = simd_make_float3(0, 0, 1);
        simd_float3 d = tip - root;
        float dl = simd_length(d);
        simd_float3 out = dl > 1e-6f ? (d / dl) : simd_make_float3(1, 0, 0);
        simd_float3 N = simd_normalize(out * 0.48f + Z);
        float sl = simd_length(side);
        simd_float3 sN = sl > 1e-6f ? (side / sl) : simd_make_float3(0, 1, 0);
        uint32_t L = 0, Rt = 0;
        for (int j = 0; j < 3; ++j) {
            float T = 0.5f * j;
            simd_float3 P = root + (tip - root) * T + (j == 1 ? 0.007f : 0.0f) * Z;
            double U = fir ? 4.315 : 2.151 + 0.84 * T;
            double V = fir ? 0.79 - 0.39 * T : 0.022;
            simd_float3 C = col * (0.73f + 0.49f * T);
            uint32_t A = pt(P - side, N - 0.28f * sN, C, U, V);
            uint32_t B = pt(P + side, N + 0.28f * sN, C, fir ? 4.65 : U, fir ? V : 0.456);
            if (j > 0) { tri(L, Rt, A); tri(A, Rt, B); }
            L = A; Rt = B;
        }
    }

    void clump(simd_float3 centre, simd_float3 scale, simd_float3 tint, bool stone = false) {
        constexpr int Sides = 7;
        simd_float3 Z = simd_make_float3(0, 0, 1);
        uint32_t lower[Sides], upper[Sides];
        double phase = R(0, Tau);
        uint32_t top = pt(centre + Z * scale.z, Z, tint * 1.31f, -1.0, 0.72);
        uint32_t bot = pt(centre - Z * scale.z, -Z, tint * 0.42f, -1.0, 0.0);
        for (int j = 0; j < Sides; ++j) {
            simd_float3 rad = Dir(phase + Tau * j / Sides);
            simd_float3 out = rad * scale * float(R(0.77, 1.19));
            double U = -1.0;
            upper[j] = pt(centre + out * 0.85f + Z * (scale.z * float(R(0.18, 0.73))), rad + Z * 0.8f, tint * float(R(0.92, 1.36)), U, 0.93);
            lower[j] = pt(centre + out + Z * (scale.z * float(R(-0.69, -0.05))), rad - Z * 0.29f, tint * float(R(0.46, 0.94)), U, 0.29);
        }
        for (int j = 0; j < Sides; ++j) {
            int i = (j + 1) % Sides;
            tri(top, upper[i], upper[j]);
            tri(bot, lower[j], lower[i]);
            tri(lower[j], upper[j], upper[i]);
            tri(lower[j], upper[i], lower[i]);
        }
    }

    void buildCrownLOD(bool fir, bool low) {
        simd_float3 Z = simd_make_float3(0, 0, 1);
        simd_float3 A = RGB(fir ? 0x234431 : 0x45552b), B = RGB(fir ? 0x577248 : 0x94a454);
        stem(-Z * 0.05f, Z * 0.922f, fir ? 0.019 : 0.028, 0.005, low ? 4 : 6);
        if (fir) {
            int Ring = low ? 6 : 11, Sides = low ? 6 : 8;
            double shift = R(0, Tau);
            for (int j = 0; j < Ring; ++j) {
                double u = double(j) / Ring, H = 0.22 + 0.76 * u, angle = shift + 2.35 * j;
                double wide = (0.24 - 0.20 * u) * R(0.77, 1.25);
                simd_float3 col = Mix3(A, B, u * 0.86 + 0.06);
                simd_float3 P = Z * float(std::min(1.0, H + 0.12));
                uint32_t Top = pt(P, Z, col * 1.28f, -1.0, 0.82);
                for (int i = 0; i < Sides; ++i) {
                    double a = angle + i * Tau / Sides;
                    simd_float3 D = Dir(a), V = Dir(a + Tau * 1.231 / Sides);
                    simd_float3 U0 = Z * float(H) + D * float(wide * R(0.84, 1.2));
                    simd_float3 V0 = Z * float(H - 0.042) + V * float(wide);
                    uint32_t Left = pt(U0, D * 0.71f + Z, col * 0.88f, -1.0, 0.23);
                    uint32_t Right = pt(V0, V * 0.71f + Z, col * 0.71f, -1.0, 0.13);
                    tri(Top, Right, Left);
                    if (!low) spray(P - Z * 0.05f, U0 - Z * 0.03f, simd_cross(Z, D) * 0.075f, col * 1.11f, true);
                }
            }
        } else {
            int n = low ? 7 : 12;
            for (int j = 0; j < n; ++j) {
                double t = double(j) / n;
                simd_float3 D = Dir(j * 2.396);
                double radius = 0.21 * (1.0 - t * 0.26);
                simd_float3 P = Z * float(0.46 + 0.40 * t) + D * float((1.0 - t) * 0.31);
                if (!low) stem(Z * 0.32f, P, 0.014, 0.004, 4);
                simd_float3 col = Mix3(A, B, 0.23 + t * 0.50);
                clump(P, simd_make_float3(float(radius), float(radius * 0.88), float(radius * 1.04)), col);
                if (!low) {
                    for (int q = 0; q < 6; ++q) {
                        simd_float3 V = Dir(q * 2.399);
                        spray(P, P + V * 0.22f + Z * float(R(-0.16, 0.24)),
                              (simd_cross(Z, V) + Z * float(R(-1.0, 1.0))) * 0.11f, col, false);
                    }
                }
            }
        }
    }

    void buildBush() {
        simd_float3 Z = simd_make_float3(0, 0, 1);
        simd_float3 Heart = RGB(0x545e2d), Sun = RGB(0x999544);
        stem(-Z * 0.07f, Z * 0.65f, 0.03, 0.006, 5);
        for (int j = 0; j < 10; ++j) {
            double T = double(j) / 10.0, A = j * 2.39996 + R(-0.25, 0.25);
            simd_float3 Rad = Dir(A);
            double Size = 0.28;
            double Height = 0.28 + 0.42 * T;
            simd_float3 Crown = Rad * float(Size * R(0.55, 1.45) * (1.0 - T * T)) + Z * float(Height);
            simd_float3 Col = Mix3(Heart, Sun, R(0.0, 0.49) + T * 0.49);
            clump(Crown, simd_make_float3(float(Size * R(0.65, 1.05)), float(Size * R(0.65, 1.05)), float(Size * 0.95)), Col);
        }
    }

    void buildRidge(bool fir) {
        simd_float3 Top = simd_make_float3(0, 0, 1);
        simd_float3 Base = RGB(fir ? 0x223d2e : 0x2d4326);
        simd_float3 Tip = RGB(fir ? 0x4f6846 : 0x5c6f3a);
        simd_float3 Shift = Dir(R(0, Tau)) * 0.06f;
        stem(-Top * 0.12f, Top * 0.80f + Shift, 0.02, 0.008, 3);
        int N = fir ? 8 : 8;
        for (int i = 0; i < N; ++i) {
            double angle = i * 2.39996;
            double T = double(i) / N;
            simd_float3 D = Dir(angle), Side = simd_cross(Top, D);
            double radius = fir ? (0.09 + 0.19 * (1.0 - T)) : (0.21 + 0.09 * (1.0 - T));
            simd_float3 Point = fir ? Top * float(0.20 + 0.46 * T) : Top * float(0.46 + 0.36 * T) + D * float(0.32 - 0.25 * T);
            simd_float3 P = Point + Shift * float(T);
            double H = fir ? (0.88 - P.z) : 0.28 * R(0.75, 1.15);
            simd_float3 Lift = Top * float(H);
            simd_float3 Up = simd_normalize(Top + D * 0.71f);
            simd_float3 C = Mix3(Base, Tip, 0.34 + 0.44 * T);
            simd_float3 Lower = fir ? P : (P - Lift);
            simd_float3 Upper = fir ? (P + Lift + Top * float(R(0.10, 0.18))) : (P + Lift);
            uint32_t A = pt(Lower - Side * float(radius), Up - Side * 0.6f, C * 0.48f);
            uint32_t B = pt(Lower + Side * float(radius), Up + Side * 0.6f, C * 0.58f);
            uint32_t G = pt(Upper - Side * float(radius * (fir ? 0.12 : 0.88)), Up - Side * 0.4f, C * 1.18f);
            uint32_t Rpt = pt(Upper + Side * float(radius * (fir ? 0.12 : 0.88)), Up + Side * 0.4f, C * 1.25f);
            uint32_t M = pt((Lower + Upper) * 0.5f + D * float(radius * (fir ? 0.68 : 0.46)), D + Top, C);
            tri(A, G, M); tri(G, Rpt, M); tri(M, Rpt, B); tri(A, M, B);
        }
    }

    void buildSedge() {
        simd_float3 Z = simd_make_float3(0, 0, 1);
        for (int i = 0; i < 14; ++i) {
            simd_float3 D = Dir(R(0, Tau)), P = Dir(R(0, Tau)) * float(R(0.0, 0.34));
            simd_float3 W = simd_cross(Z, D) * float(R(0.012, 0.044));
            simd_float3 Col = Mix3(RGB(0x637339), RGB(0xc9ae65), R(0.0, 1.0));
            uint32_t A = pt(P - Z * 0.17f - W, D, Col * 0.45f);
            uint32_t B = pt(P - Z * 0.17f + W, D, Col * 0.45f);
            uint32_t C = pt(P + Z * float(R(0.35, 1.0)) + D * float(R(0.06, 0.42)), Z, Col);
            tri(A, B, C);
        }
    }
};

// Botanical binary reader matching Arboretum.inl (ValleyStand.bin "TREE0400")
struct PackedVec3 { float x, y, z; };
static_assert(sizeof(PackedVec3) == 12, "PackedVec3 must be 12 bytes");

struct BotanicalPlant {
    std::vector<simd_float3> points, sprays;
    std::vector<uint32_t> indices;
    float grain = 0.0f;
};

bool LoadValleyStand(const std::string& path, BotanicalPlant plants[10]) {
    std::ifstream f(path, std::ios::binary);
    if (!f) return false;
    char magic[8];
    f.read(magic, 8);
    if (!f || std::memcmp(magic, "TREE0400", 8) != 0) return false;
    for (int i = 0; i < 10; ++i) {
        uint32_t P = 0, I = 0;
        f.read(reinterpret_cast<char*>(&P), 4);
        f.read(reinterpret_cast<char*>(&I), 4);
        if (!f || !P || P > 60000 || !I || I > 90000) return false;
        std::vector<PackedVec3> rawPts(P);
        f.read(reinterpret_cast<char*>(rawPts.data()), P * sizeof(PackedVec3));
        plants[i].points.resize(P);
        for (uint32_t k = 0; k < P; ++k) {
            plants[i].points[k] = simd_make_float3(rawPts[k].x, rawPts[k].y, rawPts[k].z);
        }
        plants[i].indices.resize(I * 3);
        f.read(reinterpret_cast<char*>(plants[i].indices.data()), I * 3 * sizeof(uint32_t));
        if (i < 4) {
            uint32_t N = 0;
            f.read(reinterpret_cast<char*>(&N), 4);
            f.read(reinterpret_cast<char*>(&plants[i].grain), 4);
            if (!f || !N || N > 15000 || plants[i].grain <= 0 || plants[i].grain > 0.4f) return false;
            std::vector<PackedVec3> rawSprays(N);
            f.read(reinterpret_cast<char*>(rawSprays.data()), N * sizeof(PackedVec3));
            plants[i].sprays.resize(N);
            for (uint32_t k = 0; k < N; ++k) {
                plants[i].sprays[k] = simd_make_float3(rawSprays[k].x, rawSprays[k].y, rawSprays[k].z);
            }
        }
        if (!f) return false;
    }
    return true;
}

void BuildBotanicalTree(TreeMeshCPU& T, const BotanicalPlant& P, bool fir) {
    // Stem from ValleyStand.bin
    std::vector<simd_float3> ns(P.points.size(), simd_make_float3(0, 0, 0));
    for (size_t k = 0; k + 2 < P.indices.size(); k += 3) {
        uint32_t a = P.indices[k], b = P.indices[k + 1], c = P.indices[k + 2];
        simd_float3 cr = simd_cross(P.points[b] - P.points[a], P.points[c] - P.points[a]);
        ns[a] += cr; ns[b] += cr; ns[c] += cr;
    }
    std::vector<uint32_t> ids(P.points.size());
    simd_float3 dark = RGB(0x524737), light = RGB(0x827465), top = simd_make_float3(0, 0, 1);
    for (size_t i = 0; i < P.points.size(); ++i) {
        simd_float3 pos = P.points[i];
        float nl = simd_length(ns[i]);
        simd_float3 n = nl > 1e-6f ? (ns[i] / nl) : top;
        double t = clampD(pos.z, 0.0, 1.0);
        ids[i] = T.pt(pos, n, Mix3(dark, light, t));
    }
    for (size_t k = 0; k + 2 < P.indices.size(); k += 3) {
        T.tri(ids[P.indices[k]], ids[P.indices[k + 2]], ids[P.indices[k + 1]]);
    }
    // Crown sprays from ValleyStand.bin matching Arboretum.inl
    simd_float3 Z = simd_make_float3(0, 0, 1);
    simd_float3 low = RGB(fir ? 0x2c4935 : 0x45562e), high = RGB(fir ? 0x748659 : 0x809356);
    for (size_t idx = 0; idx < P.sprays.size(); ++idx) {
        simd_float3 sample = P.sprays[idx];
        float r2d = std::hypot(sample.x, sample.y);
        simd_float3 rad = r2d > 1e-5f ? simd_make_float3(sample.x / r2d, sample.y / r2d, 0) : simd_make_float3(1, 0, 0);
        simd_float3 base = Mix3(low, high, 0.12 + sample.z * 0.57 + T.R(-0.22, 0.20));
        double outer = clampD(r2d * (fir ? 3.84 : 1.69), 0.0, 1.0);
        for (int j = 0; j < 2; ++j) {
            double A = T.R(0.0, Tau);
            simd_float3 out = simd_normalize(TreeMeshCPU::Dir(A) * float(fir ? 0.54 : 1.0) + rad * float(fir ? 1.0 : 0.33));
            double twist = T.R(-1.44, 1.44);
            double S = P.grain * T.R(0.72, 1.34) * (fir ? 1.02 : 0.72);
            simd_float3 normal = simd_cross(Z, out) * float(std::cos(twist)) + Z * float(std::sin(twist));
            simd_float3 tip = out * float(S) + Z * float(S * (fir ? T.R(-0.78, 0.24) : T.R(-0.86, 0.99)));
            simd_float3 jitter = TreeMeshCPU::Dir(A + 1.24) * float(P.grain * T.R(-0.32, 0.36)) + Z * float(P.grain * T.R(-0.16, 0.23));
            T.spray(sample + jitter - tip * 0.63f, sample + jitter + tip * 1.17f,
                    normal * float(S * 0.82), base * float(0.73 + outer * 0.42 + T.R(-0.06, 0.17)), fir);
        }
    }
}

InstanceDataCPU MakeTreeInstance(double X, double Z, double H, double yawRad, double wX, double wZ, double hY, double tiltX = 0.0, double tiltZ = 0.0) {
    float cy = float(std::cos(yawRad)), sy = float(std::sin(yawRad));
    float cx = float(std::cos(tiltX)), sx = float(std::sin(tiltX));
    float cz = float(std::cos(tiltZ)), sz = float(std::sin(tiltZ));
    // R = Ry * Rx * Rz
    simd_float4x4 Ry = simd_matrix(
        simd_make_float4(cy, 0, -sy, 0),
        simd_make_float4(0, 1, 0, 0),
        simd_make_float4(sy, 0, cy, 0),
        simd_make_float4(0, 0, 0, 1));
    simd_float4x4 Rx = simd_matrix(
        simd_make_float4(1, 0, 0, 0),
        simd_make_float4(0, cx, sx, 0),
        simd_make_float4(0, -sx, cx, 0),
        simd_make_float4(0, 0, 0, 1));
    simd_float4x4 Rz = simd_matrix(
        simd_make_float4(cz, sz, 0, 0),
        simd_make_float4(-sz, cz, 0, 0),
        simd_make_float4(0, 0, 1, 0),
        simd_make_float4(0, 0, 0, 1));
    simd_float4x4 R = simd_mul(Ry, simd_mul(Rx, Rz));
    simd_float4x4 S = simd_matrix(
        simd_make_float4(float(wX), 0, 0, 0),
        simd_make_float4(0, float(hY), 0, 0),
        simd_make_float4(0, 0, float(wZ), 0),
        simd_make_float4(0, 0, 0, 1));
    simd_float4x4 M = simd_mul(R, S);
    M.columns[3] = simd_make_float4(float(X), float(H), float(Z), 1.0f);

    simd_float4x4 invS = simd_matrix(
        simd_make_float4(1.0f / float(wX), 0, 0, 0),
        simd_make_float4(0, 1.0f / float(hY), 0, 0),
        simd_make_float4(0, 0, 1.0f / float(wZ), 0),
        simd_make_float4(0, 0, 0, 1));
    InstanceDataCPU d;
    d.model = M;
    d.normalMat = simd_mul(R, invS);
    return d;
}

GroveMeshGPU UploadGrove(id<MTLDevice> device, const TreeMeshCPU& mesh,
                         const std::vector<InstanceDataCPU>& instances,
                         int treeMode, bool castShadow) {
    GroveMeshGPU g{};
    if (mesh.verts.empty() || mesh.indices.empty()) return g;
    g.vertexBuffer = [device newBufferWithBytes:mesh.verts.data()
                                         length:mesh.verts.size() * sizeof(TreeVertexCPU)
                                        options:MTLResourceStorageModeShared];
    g.indexBuffer = [device newBufferWithBytes:mesh.indices.data()
                                        length:mesh.indices.size() * sizeof(uint32_t)
                                       options:MTLResourceStorageModeShared];
    g.indexCount = uint32_t(mesh.indices.size());
    if (!instances.empty()) {
        g.instanceBuffer = [device newBufferWithBytes:instances.data()
                                               length:instances.size() * sizeof(InstanceDataCPU)
                                              options:MTLResourceStorageModeShared];
        g.instanceCount = uint32_t(instances.size());
    }
    g.treeMode = treeMode;
    g.castShadow = castShadow;
    return g;
}

} // namespace

ValleySceneGPU BuildMacValley(id<MTLDevice> device, const std::string& hallContentDir) {
    ValleySceneGPU out{};
    for (int i = 0; i < 3; ++i) out.hasSitePlants[i] = false;

    const auto Xs = BuildGrid(false);
    const auto Zs = BuildGrid(true);
    const int Cols = int(Xs.size()), Rows = int(Zs.size());

    // 1. Build Valley Terrain Mesh (Three.js world space: X, H, Z in metres)
    std::vector<TerrainVertexCPU> tVerts(Cols * Rows);
    std::vector<uint32_t> tIdx;
    tIdx.reserve(6 * (Cols - 1) * (Rows - 1));

    StandSurvey survey;
    survey.xs = Xs;
    survey.zs = Zs;
    survey.h.resize(Cols * Rows);

    for (int j = 0; j < Rows; ++j) {
        for (int i = 0; i < Cols; ++i) {
            double X = Xs[i], Z = Zs[j];
            double H = Relief(X, Z);
            int k = j * Cols + i;
            survey.h[k] = float(H);
            simd_float3 col = Vegetation(X, Z, H);
            tVerts[k].pos = simd_make_float3(float(X), float(H), float(Z));
            tVerts[k].color = simd_make_float4(col.x, col.y, col.z, 1.0f);
            if (i > 0 && j > 0) {
                tIdx.push_back(k - Cols - 1);
                tIdx.push_back(k - Cols);
                tIdx.push_back(k - 1);
                tIdx.push_back(k - Cols);
                tIdx.push_back(k);
                tIdx.push_back(k - 1);
            }
        }
    }
    for (int j = 0; j < Rows; ++j) {
        for (int i = 0; i < Cols; ++i) {
            int k = j * Cols + i;
            simd_float3 dx = tVerts[k + (i + 1 < Cols ? 1 : 0)].pos - tVerts[k - (i > 0 ? 1 : 0)].pos;
            simd_float3 dz = tVerts[k + (j + 1 < Rows ? Cols : 0)].pos - tVerts[k - (j > 0 ? Cols : 0)].pos;
            // In Three.js RH (X east, Y up, Z south): cross(dz, dx) points +Y up!
            simd_float3 n = simd_cross(dz, dx);
            float nl = simd_length(n);
            tVerts[k].normal = nl > 1e-6f ? (n / nl) : simd_make_float3(0, 1, 0);
        }
    }

    out.terrainVB = [device newBufferWithBytes:tVerts.data()
                                       length:tVerts.size() * sizeof(TerrainVertexCPU)
                                      options:MTLResourceStorageModeShared];
    out.terrainIB = [device newBufferWithBytes:tIdx.data()
                                       length:tIdx.size() * sizeof(uint32_t)
                                      options:MTLResourceStorageModeShared];
    out.terrainIndexCount = uint32_t(tIdx.size());

    // 2. Build Base64 HeightMap Survey matching Valley.cpp::CollectSurvey
    {
        int Ax = 0, Bx = Cols - 1, Az = 0, Bz = Rows - 1;
        while (Ax < Bx && Xs[Ax] < -2430.0) Ax++;
        while (Bx > Ax && Xs[Bx] > 1960.0) Bx--;
        while (Az < Bz && Zs[Az] < -1820.0) Az++;
        while (Bz > Az && Zs[Bz] > 1820.0) Bz--;
        int nx = Bx - Ax + 1, nz = Bz - Az + 1;
        std::vector<float> data;
        data.reserve(4 + nx + nz + nx * nz);
        data.push_back(5603.0f);
        data.push_back(float(nx));
        data.push_back(float(nz));
        data.push_back(float(Water));
        for (int i = Ax; i <= Bx; ++i) data.push_back(float(Xs[i]));
        for (int j = Az; j <= Bz; ++j) data.push_back(float(Zs[j]));
        for (int j = Az; j <= Bz; ++j) {
            for (int i = Ax; i <= Bx; ++i) {
                data.push_back(survey.h[j * Cols + i]);
            }
        }
        NSData* raw = [NSData dataWithBytesNoCopy:data.data() length:data.size() * sizeof(float) freeWhenDone:NO];
        NSString* b64 = [raw base64EncodedStringWithOptions:0];
        out.heightMapBase64 = [b64 UTF8String];
    }

    // 3. Build River Water Plane Mesh
    {
        std::vector<double> RiverX;
        for (double X = -1260.0; X <= 2180.0; X += (X < -70.0 || X > 965.0) ? 82.0 : 8.0) {
            RiverX.push_back(X);
        }
        int rCols = int(RiverX.size()), rRows = Rows;
        std::vector<TerrainVertexCPU> rVerts(rCols * rRows);
        std::vector<uint32_t> rIdx;
        rIdx.reserve(6 * (rCols - 1) * (rRows - 1));
        for (int j = 0; j < rRows; ++j) {
            for (int i = 0; i < rCols; ++i) {
                double X = RiverX[i], Z = Zs[j];
                int k = j * rCols + i;
                rVerts[k].pos = simd_make_float3(float(X), float(Water), float(Z));
                rVerts[k].normal = simd_make_float3(0, 1, 0);
                float shoreMask = float(Blend(0.0, 32.0, -Bank(X, Z)));
                rVerts[k].color = simd_make_float4(shoreMask, 0, 0, 1);
                if (i > 0 && j > 0) {
                    rIdx.push_back(k - rCols - 1);
                    rIdx.push_back(k - rCols);
                    rIdx.push_back(k - 1);
                    rIdx.push_back(k - rCols);
                    rIdx.push_back(k);
                    rIdx.push_back(k - 1);
                }
            }
        }
        out.riverVB = [device newBufferWithBytes:rVerts.data()
                                         length:rVerts.size() * sizeof(TerrainVertexCPU)
                                        options:MTLResourceStorageModeShared];
        out.riverIB = [device newBufferWithBytes:rIdx.data()
                                         length:rIdx.size() * sizeof(uint32_t)
                                        options:MTLResourceStorageModeShared];
        out.riverIndexCount = uint32_t(rIdx.size());
    }

    // 4. Build Botanical Woodland, Ridge Forests, Boulders & Shoreline Grass
    BotanicalPlant species[10];
    bool hasBotanical = LoadValleyStand(hallContentDir + "/Scenery/ValleyStand.bin", species);

    std::vector<InstanceDataCPU> broadleafInst, pineInst, bushInst, ridgeDecidInst, ridgePineInst, boulderInst, sedgeInst;
    {
        RandStream Seed(553111);
        auto R = [&](double a, double b) { return Seed.range(a, b); };
        for (int pass = 0; pass < 2; ++pass) {
            const double Step = pass ? 21.0 : 12.5;
            const double Limit = pass ? 3200.0 : 2100.0;
            for (double i = -Limit; i <= Limit; i += Step) {
                for (double j = -Limit; j <= Limit; j += Step) {
                    double X = i + Step * R(0.04, 0.95);
                    double Z = j + Step * R(0.04, 0.95);
                    double Radius = std::hypot(X, Z);
                    double D = Boundary(X, Z);
                    if (D < 5.9 || Radius > Limit || Reserved(X, Z)) continue;
                    double Shore = Bank(X, Z);
                    bool Shoreline = Shore < 37.0 && Shore >= 4.0;
                    bool Near = D <= 308.0 || (Shoreline && std::abs(Z) < 1420.0);
                    if (Shore < 4.0 || Near == (pass != 0)) continue;
                    double H = survey.sample(X, Z);
                    if (H > R(280.0, 488.0) || std::abs(survey.sample(X + 3.0, Z) - H) > 4.78 || std::abs(survey.sample(X, Z + 3.0) - H) > 4.78) continue;
                    double Grove = 0.495 + 0.72 * Noise(Z, X, 84.0) + 0.53 * Noise(X, Z, 23.0) + 0.45 * Noise(X, Z, 267.0);
                    double Density = Grove + (Shoreline ? 0.226 : 0.0) + (D < 47.0 ? 0.112 : 0.0) - 0.19 * Blend(110.0, 730.0, H);
                    if (R(0, 1) > Density) continue;
                    double Size = R(9.5, 22.0) * (Shoreline ? 0.88 : 1.0);
                    bool Pine = R(0, 1) < 0.47 + 0.28 * Noise(Z, X, 118.0) + H * 0.0042 - (Shoreline ? 0.355 : 0.12);
                    double yaw = R(-Pi, Pi);
                    if (Near) {
                        double Shift = std::max(0.0, H - std::min(survey.sample(X + 2.0, Z), survey.sample(X, Z + 2.0)));
                        double Base = H - 0.36 - std::min(2.4, Shift * 0.74);
                        if (Pine) {
                            double w = Size * R(0.95, 1.65);
                            pineInst.push_back(MakeTreeInstance(X, Z, Base, yaw, w, w * R(0.82, 1.18), Size * 1.15));
                        } else {
                            double w = Size * R(0.70, 1.12);
                            broadleafInst.push_back(MakeTreeInstance(X, Z, Base, yaw, w, w * R(0.82, 1.18), Size * 0.96));
                        }
                        if (R(0.0, 1.0) < 0.36) {
                            double Q = X + R(-4.2, 4.2), S = Z + R(-4.1, 4.1);
                            if (Boundary(Q, S) > 3.0 && Bank(Q, S) > 1.0) {
                                double bw = R(2.2, 5.4);
                                bushInst.push_back(MakeTreeInstance(Q, S, survey.sample(Q, S) - 0.17, R(-Pi, Pi), bw, bw * R(0.85, 1.15), R(1.6, 4.8)));
                            }
                        }
                    } else {
                        double w = Size * R(1.05, 1.62);
                        double h = Size * R(0.95, 1.38);
                        if (Pine) ridgePineInst.push_back(MakeTreeInstance(X, Z, H - 1.1, yaw, w, w * R(0.82, 1.18), h));
                        else ridgeDecidInst.push_back(MakeTreeInstance(X, Z, H - 1.1, yaw, w, w * R(0.82, 1.18), h));
                    }
                }
            }
        }
        // Shoreline boulders & sedge
        for (double Z = -1020.0; Z < 1020.0; Z += 3.2) {
            for (int Sign : {-1, 1}) {
                double A = Channel(Z), B = A + Sign * 112.0;
                for (int i = 0; i < 13; ++i) {
                    double X = (A + B) * 0.5;
                    if (Bank(X, Z) > 0.0) B = X; else A = X;
                }
                if (std::abs(Bank(B, Z)) > 1.0) continue;
                for (int j = 0; j < 3; ++j) {
                    double X = B + Sign * R(-1.0, 6.0), Q = Z + R(-1.0, 1.0);
                    if (Boundary(X, Q) < 4.0) continue;
                    double H = survey.sample(X, Q);
                    if (j == 0) {
                        double sz = R(0.5, 2.2);
                        boulderInst.push_back(MakeTreeInstance(X, Q, H - 0.07, R(-Pi, Pi), sz, sz * R(0.7, 1.2), sz * R(0.45, 1.0)));
                    } else if (H > Water - 0.2 && Noise(X, Q, 14.0) > -0.12) {
                        double sz = R(0.55, 1.45);
                        sedgeInst.push_back(MakeTreeInstance(X, Q, H, R(-Pi, Pi), sz, sz, R(0.5, 1.35)));
                    }
                }
            }
        }
        // Rock outcrops on steep valley slopes
        for (int i = 0; i < 1600; ++i) {
            double X = R(-2600.0, 2500.0), Z = R(-2100.0, 2100.0);
            if (Boundary(X, Z) < 54.0 || Bank(X, Z) < 18.0 || Reserved(X, Z)) continue;
            double H = survey.sample(X, Z);
            double grade = std::hypot(survey.sample(X + 21.0, Z) - H, survey.sample(X, Z + 21.0) - H) / 21.0;
            if (grade < 0.28 || Noise(X, Z, 137.0) < -0.14) continue;
            double sz = R(5.0, 16.0) * std::min(1.8, grade * 1.57);
            boulderInst.push_back(MakeTreeInstance(X, Z, H - sz * 0.22, R(-Pi, Pi), sz, sz * R(0.6, 1.25), sz * R(0.6, 1.2), R(-0.3, 0.3), R(-0.2, 0.2)));
        }
    }

    // Build tree meshes (use LOD 1 — plants[3] broadleaf, plants[1] fir — crisp silhouettes & fast GPU instancing)
    TreeMeshCPU broadleafMesh(7611);
    TreeMeshCPU pineMesh(4357);
    if (hasBotanical) {
        BuildBotanicalTree(broadleafMesh, species[3], false);
        BuildBotanicalTree(pineMesh, species[1], true);
    } else {
        broadleafMesh.buildCrownLOD(false, false);
        pineMesh.buildCrownLOD(true, false);
    }
    TreeMeshCPU bushMesh(8764 + 7 * 537);
    bushMesh.buildBush();

    TreeMeshCPU ridgeDecidMesh(81172 + 9 * 2151);
    ridgeDecidMesh.buildRidge(false);
    TreeMeshCPU ridgePineMesh(81172 + 10 * 2151);
    ridgePineMesh.buildRidge(true);

    TreeMeshCPU rockMesh(8764 + 11 * 537);
    rockMesh.clump(simd_make_float3(0, 0, 0), simd_make_float3(0.76f, 0.58f, 0.52f), RGB(0x7c7669), true);

    TreeMeshCPU sedgeMesh(8764 + 13 * 537);
    sedgeMesh.buildSedge();

    auto addGrove = [&](const TreeMeshCPU& m, const std::vector<InstanceDataCPU>& inst, int mode, bool shadow, int siteTag = -1) {
        GroveMeshGPU g = UploadGrove(device, m, inst, mode, shadow);
        if (siteTag >= 0 && siteTag < 3 && g.indexCount > 0) {
            out.sitePlants[siteTag] = g;
            out.hasSitePlants[siteTag] = true;
        }
        if (g.instanceCount > 0) out.groves.push_back(g);
    };

    addGrove(broadleafMesh, broadleafInst, hasBotanical ? 0 : 1, true, 0);
    addGrove(pineMesh, pineInst, hasBotanical ? 0 : 1, true, 1);
    addGrove(bushMesh, bushInst, 1, true, 2);
    addGrove(ridgeDecidMesh, ridgeDecidInst, 1, false);
    addGrove(ridgePineMesh, ridgePineInst, 1, false);
    addGrove(rockMesh, boulderInst, 2, true);
    addGrove(sedgeMesh, sedgeInst, 3, false);

    return out;
}
