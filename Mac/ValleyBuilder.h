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

struct InstanceDataCPU {
    simd_float4x4 model;
    simd_float4x4 normalMat;
};

struct GroveMeshGPU {
    id<MTLBuffer> vertexBuffer;
    id<MTLBuffer> indexBuffer;
    uint32_t indexCount;
    id<MTLBuffer> instanceBuffer;
    uint32_t instanceCount;
    int treeMode;      // 0 = Wildwood (textured), 1 = RidgeTree, 2 = Outcrop, 3 = Grass
    bool castShadow;
};

struct ValleySceneGPU {
    id<MTLBuffer> terrainVB;
    id<MTLBuffer> terrainIB;
    uint32_t terrainIndexCount;

    id<MTLBuffer> riverVB;
    id<MTLBuffer> riverIB;
    uint32_t riverIndexCount;

    std::vector<GroveMeshGPU> groves;
    // Reusable botanical meshes for SitePlant0 (broadleaf), SitePlant1 (pine), SitePlant2 (bush)
    GroveMeshGPU sitePlants[3];
    bool hasSitePlants[3];

    std::string heightMapBase64;
};

ValleySceneGPU BuildMacValley(id<MTLDevice> device, const std::string& hallContentDir);
