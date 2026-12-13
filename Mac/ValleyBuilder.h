#pragma once
#import <Metal/Metal.h>
#import <simd/simd.h>
#include <string>
#include <vector>

struct TerrainVertexCPU {
    simd_float3 pos;
    simd_float3 normal;
    simd_float4 color;
};

struct TreeVertexCPU {
    simd_float3 pos;
    simd_float3 normal;
    simd_float2 uv;
    simd_float4 color;
};

// Compact 64-byte instance transform:
// Bottom row is implicit (0,0,0,1); model.columns[0].w packs uint32 materialIndex via bit-cast!
struct InstanceDataCPU {
    simd_float4x4 model;
};

struct TreeCullInputCPU {
    simd_float4x4 model;
    simd_float4 sphere; // xyz = world center, w = bounding radius
};

struct AABB {
    simd_float3 minPt;
    simd_float3 maxPt;
};

struct TerrainChunkGPU {
    id<MTLBuffer> indexBuffer;
    uint32_t indexCount;
    AABB bounds;
};

struct GroveMeshGPU {
    id<MTLBuffer> vertexBuffer;
    id<MTLBuffer> indexBuffer;
    uint32_t indexCount;

    // Optional lower-poly far LOD mesh (used beyond lodDist)
    id<MTLBuffer> farVertexBuffer;
    id<MTLBuffer> farIndexBuffer;
    uint32_t farIndexCount;

    // GPU Compute Culling buffers (1 indirect draw for near + 1 indirect draw for far!)
    id<MTLBuffer> cullInputBuffer;
    id<MTLBuffer> visibleNearBuffer;
    id<MTLBuffer> visibleFarBuffer;
    id<MTLBuffer> indirectArgsBuffer; // 2 * MTLDrawIndexedPrimitivesIndirectArguments (40 bytes)
    uint32_t instanceCount;

    int treeMode;      // 0 = Wildwood (textured), 1 = RidgeTree, 2 = Outcrop, 3 = Grass
    int farTreeMode;   // treeMode when drawn with far LOD
    float lodDist;     // distance (m) to switch to far LOD (0 = no LOD switch)
    float maxDist;     // distance (m) beyond which instance is culled
    bool castShadow;
};

struct ValleySceneGPU {
    id<MTLBuffer> terrainVB;
    std::vector<TerrainChunkGPU> terrainChunks;

    id<MTLBuffer> riverVB;
    std::vector<TerrainChunkGPU> riverChunks;

    std::vector<GroveMeshGPU> groves;
    GroveMeshGPU sitePlants[3];
    bool hasSitePlants[3];

    std::string heightMapBase64;
};

ValleySceneGPU BuildMacValley(id<MTLDevice> device, const std::string& hallContentDir);
