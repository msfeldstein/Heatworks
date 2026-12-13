#pragma once
#import <Cocoa/Cocoa.h>
#import <Metal/Metal.h>
#import <MetalKit/MetalKit.h>
#include <string>

@interface HeatworksRenderer : NSObject <MTKViewDelegate>

- (instancetype)initWithMTKView:(MTKView*)view
                       repoRoot:(NSString*)repoRoot
                      isOutdoor:(BOOL)isOutdoor;

- (void)receiveLayer:(NSString*)layer packet:(NSString*)packet;
- (NSString*)surveyBase64;
- (CGImageRef)copyLastMetalFrameCGImage;
- (void)enableFrameCapture:(BOOL)enabled;
- (void)enableBenchmark:(BOOL)enabled;
- (void)printBenchmarkSummary:(NSString*)label;
- (void)renderOffscreenIfIdle;
- (void)shutdown;

@end
