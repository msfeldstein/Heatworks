#import <AVFoundation/AVFoundation.h>
#import <Cocoa/Cocoa.h>
#import <CoreMedia/CoreMedia.h>
#import <CoreVideo/CoreVideo.h>
#import <ImageIO/ImageIO.h>
#import <Metal/Metal.h>
#import <MetalKit/MetalKit.h>
#import <UniformTypeIdentifiers/UniformTypeIdentifiers.h>
#import <WebKit/WebKit.h>
#import "HeatworksRenderer.h"

// Custom WKWebView subclass that suppresses the default WebKit right-click menu
// so right-drag camera panning works natively on macOS.
@interface HeatworksWebView : WKWebView
@end

@implementation HeatworksWebView
- (void)willOpenMenu:(NSMenu*)menu withEvent:(NSEvent*)event {
    [menu removeAllItems];
}
- (BOOL)acceptsFirstMouse:(NSEvent*)event {
    return YES;
}
@end

// Offline URL scheme handler serving Hall/Content/Controls/* via heatworks://local/...
// Streams binary sim.wasm directly instead of parsing a 22 MB Base64 string in JS (50x faster startup!).
@interface HeatworksSchemeHandler : NSObject <WKURLSchemeHandler>
@property (nonatomic, copy) NSString* controlsDir;
@property (nonatomic, copy) NSString* repoRoot;
@property (nonatomic, assign) BOOL isOutdoor;
@end

@implementation HeatworksSchemeHandler {
    NSData* _cachedPatchedHTML;
    NSString* _cachedHTMLName;
}

- (NSData*)loadOptimizedHTML:(NSString*)fullPath name:(NSString*)name {
    if (_cachedPatchedHTML && [_cachedHTMLName isEqualToString:name]) {
        return _cachedPatchedHTML;
    }
    NSData* raw = [NSData dataWithContentsOfFile:fullPath];
    if (!raw) return nil;

    // Check if binary sim.wasm exists on disk so we can stream it directly
    NSString* wasmPath = [self.repoRoot stringByAppendingPathComponent:self.isOutdoor ? @"Hall/Outdoor/sim.wasm" : @"Game/Preview/sim.wasm"];
    if (![[NSFileManager defaultManager] fileExistsAtPath:wasmPath]) return raw;

    const char* bytes = reinterpret_cast<const char*>(raw.bytes);
    size_t len = raw.length;

    // Strip the 21.9 MB inline `const wasm='...';` Base64 literal and replace the slow
    // `Uint8Array.from(atob(wasm),v=>v.charCodeAt(0))` loop with native binary fetch().
    const char* wasmStartTag = "const wasm='";
    const char* pStart = static_cast<const char*>(memmem(bytes, len, wasmStartTag, strlen(wasmStartTag)));
    if (!pStart) return raw;
    const char* pAfterQuote = pStart + strlen(wasmStartTag);
    const char* pEndQuote = static_cast<const char*>(memchr(pAfterQuote, '\'', len - size_t(pAfterQuote - bytes)));
    if (!pEndQuote) return raw;

    const char* slowDecode = "Uint8Array.from(atob(wasm),v=>v.charCodeAt(0))";
    const char* pDecode = static_cast<const char*>(memmem(pEndQuote, len - size_t(pEndQuote - bytes), slowDecode, strlen(slowDecode)));
    if (!pDecode) return raw;

    const char* fastDecode = "await(await fetch('heatworks://local/sim.wasm')).arrayBuffer()";
    NSMutableData* out = [NSMutableData dataWithCapacity:len - size_t(pEndQuote - pAfterQuote) + 128];
    [out appendBytes:bytes length:size_t(pAfterQuote - bytes)];
    [out appendBytes:pEndQuote length:size_t(pDecode - pEndQuote)];
    [out appendBytes:fastDecode length:strlen(fastDecode)];
    const char* pAfterDecode = pDecode + strlen(slowDecode);
    [out appendBytes:pAfterDecode length:len - size_t(pAfterDecode - bytes)];

    _cachedPatchedHTML = out;
    _cachedHTMLName = [name copy];
    return out;
}

- (void)webView:(WKWebView*)webView startURLSchemeTask:(id<WKURLSchemeTask>)urlSchemeTask {
    NSURL* url = urlSchemeTask.request.URL;
    NSString* relPath = url.path;
    if ([relPath hasPrefix:@"/"]) relPath = [relPath substringFromIndex:1];
    if (relPath.length == 0) relPath = @"yard.html";
    if ([relPath containsString:@".."]) {
        [urlSchemeTask didFailWithError:[NSError errorWithDomain:NSURLErrorDomain code:NSURLErrorNoPermissionsToReadFile userInfo:nil]];
        return;
    }

    NSData* data = nil;
    NSString* mime = @"application/octet-stream";
    if ([relPath isEqualToString:@"sim.wasm"]) {
        NSString* wasmPath = [self.repoRoot stringByAppendingPathComponent:self.isOutdoor ? @"Hall/Outdoor/sim.wasm" : @"Game/Preview/sim.wasm"];
        data = [NSData dataWithContentsOfFile:wasmPath];
        mime = @"application/wasm";
    } else if ([relPath isEqualToString:@"yard.html"] || [relPath isEqualToString:@"index.html"]) {
        NSString* fullPath = [self.controlsDir stringByAppendingPathComponent:relPath];
        data = [self loadOptimizedHTML:fullPath name:relPath];
        mime = @"text/html; charset=utf-8";
    } else {
        NSString* fullPath = [self.controlsDir stringByAppendingPathComponent:relPath];
        data = [NSData dataWithContentsOfFile:fullPath];
        NSString* ext = fullPath.pathExtension.lowercaseString;
        if ([ext isEqualToString:@"html"]) mime = @"text/html; charset=utf-8";
        else if ([ext isEqualToString:@"png"]) mime = @"image/png";
        else if ([ext isEqualToString:@"jpg"] || [ext isEqualToString:@"jpeg"]) mime = @"image/jpeg";
        else if ([ext isEqualToString:@"css"]) mime = @"text/css; charset=utf-8";
        else if ([ext isEqualToString:@"js"]) mime = @"application/javascript; charset=utf-8";
        else if ([ext isEqualToString:@"svg"]) mime = @"image/svg+xml";
        else if ([ext isEqualToString:@"json"]) mime = @"application/json";
    }

    if (!data) {
        NSLog(@"Heatworks Scheme: 404 %@", relPath);
        NSHTTPURLResponse* resp = [[NSHTTPURLResponse alloc] initWithURL:url statusCode:404 HTTPVersion:@"HTTP/1.1" headerFields:@{}];
        [urlSchemeTask didReceiveResponse:resp];
        [urlSchemeTask didFinish];
        return;
    }

    NSDictionary* headers = @{
        @"Content-Type": mime,
        @"Content-Length": [NSString stringWithFormat:@"%lu", (unsigned long)data.length],
        @"Access-Control-Allow-Origin": @"*"
    };
    NSHTTPURLResponse* resp = [[NSHTTPURLResponse alloc] initWithURL:url statusCode:200 HTTPVersion:@"HTTP/1.1" headerFields:headers];
    [urlSchemeTask didReceiveResponse:resp];
    [urlSchemeTask didReceiveData:data];
    [urlSchemeTask didFinish];
}

- (void)webView:(WKWebView*)webView stopURLSchemeTask:(id<WKURLSchemeTask>)urlSchemeTask {
}

@end

@interface HeatworksAppDelegate : NSObject <NSApplicationDelegate, NSWindowDelegate, WKScriptMessageHandlerWithReply, WKScriptMessageHandler, WKNavigationDelegate>
@end

@implementation HeatworksAppDelegate {
    NSWindow* _window;
    MTKView* _mtkView;
    HeatworksWebView* _webView;
    HeatworksRenderer* _renderer;
    HeatworksSchemeHandler* _schemeHandler;
    NSString* _repoRoot;
    NSString* _savedDir;
    NSString* _scriptPath;
    NSString* _snapshotPath;
    double _snapshotDelay;
    NSString* _recordPath;
    double _recordSeconds;
    BOOL _benchMode;
    BOOL _isOutdoor;

    // Video recorder state
    AVAssetWriter* _writer;
    AVAssetWriterInput* _writerInput;
    AVAssetWriterInputPixelBufferAdaptor* _pixelAdaptor;
    NSTimer* _recordTimer;
    NSTimer* _offscreenTimer;
    CGImageRef _latestWebOverlay;
    BOOL _webSnapshotInFlight;
    int64_t _frameIndex;
    int64_t _maxFrames;
    int _recWidth, _recHeight;
}

- (NSString*)resolveRepoRoot {
    // Check explicit --root argument first
    NSArray<NSString*>* args = [[NSProcessInfo processInfo] arguments];
    for (NSUInteger i = 1; i + 1 < args.count; ++i) {
        if ([args[i] isEqualToString:@"--root"]) return args[i + 1];
    }
    NSFileManager* fm = [NSFileManager defaultManager];
    // Walk up from app bundle or executable path looking for Hall/Content/Controls
    NSString* dir = [[[NSBundle mainBundle] bundlePath] stringByDeletingLastPathComponent];
    for (int depth = 0; depth < 6; ++depth) {
        NSString* probe = [dir stringByAppendingPathComponent:@"Hall/Content/Controls/yard.html"];
        if ([fm fileExistsAtPath:probe]) return dir;
        dir = [dir stringByDeletingLastPathComponent];
    }
    // Check current working directory
    NSString* cwd = [fm currentDirectoryPath];
    if ([fm fileExistsAtPath:[cwd stringByAppendingPathComponent:@"Hall/Content/Controls/yard.html"]]) {
        return cwd;
    }
    // Check inside bundle Resources (standalone packaged app)
    NSString* res = [[NSBundle mainBundle] resourcePath];
    if ([fm fileExistsAtPath:[res stringByAppendingPathComponent:@"Hall/Content/Controls/yard.html"]]) {
        return res;
    }
    return cwd;
}

- (void)setupMainMenu {
    NSMenu* mainMenu = [[NSMenu alloc] init];

    // App menu
    NSMenuItem* appItem = [[NSMenuItem alloc] init];
    NSMenu* appMenu = [[NSMenu alloc] initWithTitle:@"Heatworks"];
    [appMenu addItemWithTitle:@"About Heatworks" action:@selector(orderFrontStandardAboutPanel:) keyEquivalent:@""];
    [appMenu addItem:[NSMenuItem separatorItem]];
    [appMenu addItemWithTitle:@"Hide Heatworks" action:@selector(hide:) keyEquivalent:@"h"];
    [appMenu addItem:[NSMenuItem separatorItem]];
    [appMenu addItemWithTitle:@"Quit Heatworks" action:@selector(terminate:) keyEquivalent:@"q"];
    appItem.submenu = appMenu;
    [mainMenu addItem:appItem];

    // Edit menu (enables Cmd+C/V/X/A/Z in text inputs)
    NSMenuItem* editItem = [[NSMenuItem alloc] init];
    NSMenu* editMenu = [[NSMenu alloc] initWithTitle:@"Edit"];
    [editMenu addItemWithTitle:@"Undo" action:@selector(undo:) keyEquivalent:@"z"];
    [editMenu addItemWithTitle:@"Redo" action:@selector(redo:) keyEquivalent:@"Z"];
    [editMenu addItem:[NSMenuItem separatorItem]];
    [editMenu addItemWithTitle:@"Cut" action:@selector(cut:) keyEquivalent:@"x"];
    [editMenu addItemWithTitle:@"Copy" action:@selector(copy:) keyEquivalent:@"c"];
    [editMenu addItemWithTitle:@"Paste" action:@selector(paste:) keyEquivalent:@"v"];
    [editMenu addItemWithTitle:@"Select All" action:@selector(selectAll:) keyEquivalent:@"a"];
    editItem.submenu = editMenu;
    [mainMenu addItem:editItem];

    // View menu
    NSMenuItem* viewItem = [[NSMenuItem alloc] init];
    NSMenu* viewMenu = [[NSMenu alloc] initWithTitle:@"View"];
    [viewMenu addItemWithTitle:@"Toggle Full Screen" action:@selector(toggleFullScreen:) keyEquivalent:@"f"];
    viewItem.submenu = viewMenu;
    [mainMenu addItem:viewItem];

    // Window menu
    NSMenuItem* winItem = [[NSMenuItem alloc] init];
    NSMenu* winMenu = [[NSMenu alloc] initWithTitle:@"Window"];
    [winMenu addItemWithTitle:@"Minimize" action:@selector(performMiniaturize:) keyEquivalent:@"m"];
    [winMenu addItemWithTitle:@"Close" action:@selector(performClose:) keyEquivalent:@"w"];
    winItem.submenu = winMenu;
    [mainMenu addItem:winItem];

    [NSApp setMainMenu:mainMenu];
}

- (void)applicationDidFinishLaunching:(NSNotification*)notification {
    [self setupMainMenu];

    NSArray<NSString*>* args = [[NSProcessInfo processInfo] arguments];
    _isOutdoor = ![args containsObject:@"--assembly-hall"];
    _benchMode = [args containsObject:@"--bench"];
    _recordSeconds = 18.0;
    _snapshotDelay = 4.0;
    for (NSUInteger i = 1; i + 1 < args.count; ++i) {
        if ([args[i] isEqualToString:@"--script"]) _scriptPath = args[i + 1];
        else if ([args[i] isEqualToString:@"--snapshot"]) _snapshotPath = args[i + 1];
        else if ([args[i] isEqualToString:@"--snapshot-delay"]) _snapshotDelay = [args[i + 1] doubleValue];
        else if ([args[i] isEqualToString:@"--record"]) _recordPath = args[i + 1];
        else if ([args[i] isEqualToString:@"--record-seconds"]) _recordSeconds = [args[i + 1] doubleValue];
    }

    _repoRoot = [self resolveRepoRoot];
    _savedDir = [_repoRoot stringByAppendingPathComponent:@"Hall/Saved"];
    NSLog(@"Heatworks Mac launching (repoRoot=%@, outdoor=%d)", _repoRoot, _isOutdoor);

    // Main window 1536x900 matching Play Outdoor.cmd
    NSRect frame = NSMakeRect(0, 0, 1536, 900);
    NSWindowStyleMask style = NSWindowStyleMaskTitled | NSWindowStyleMaskClosable |
                              NSWindowStyleMaskMiniaturizable | NSWindowStyleMaskResizable;
    _window = [[NSWindow alloc] initWithContentRect:frame styleMask:style backing:NSBackingStoreBuffered defer:NO];
    _window.title = _isOutdoor ? @"Heatworks · Outdoor Works" : @"Heatworks · Assembly Hall";
    _window.delegate = self;
    _window.minSize = NSMakeSize(960, 600);
    [_window center];

    NSView* container = [[NSView alloc] initWithFrame:frame];
    container.autoresizingMask = NSViewWidthSizable | NSViewHeightSizable;
    _window.contentView = container;

    // Bottom layer: Metal 3D renderer
    id<MTLDevice> device = MTLCreateSystemDefaultDevice();
    if (!device) {
        NSAlert* alert = [[NSAlert alloc] init];
        alert.messageText = @"Metal is unavailable on this Mac";
        [alert runModal];
        [NSApp terminate:nil];
        return;
    }
    _mtkView = [[MTKView alloc] initWithFrame:container.bounds device:device];
    _mtkView.autoresizingMask = NSViewWidthSizable | NSViewHeightSizable;
    _renderer = [[HeatworksRenderer alloc] initWithMTKView:_mtkView repoRoot:_repoRoot isOutdoor:_isOutdoor];
    _mtkView.delegate = _renderer;
    [container addSubview:_mtkView];

    // Top layer: Transparent WKWebView hosting yard.html (or index.html)
    WKWebViewConfiguration* config = [[WKWebViewConfiguration alloc] init];
    _schemeHandler = [[HeatworksSchemeHandler alloc] init];
    _schemeHandler.controlsDir = [_repoRoot stringByAppendingPathComponent:@"Hall/Content/Controls"];
    _schemeHandler.repoRoot = _repoRoot;
    _schemeHandler.isOutdoor = _isOutdoor;
    [config setURLSchemeHandler:_schemeHandler forURLScheme:@"heatworks"];

    // Inject window.ue.hall bridge at document start (exact compatibility with Unreal CEF bridge)
    NSString* bridgeScript = @"(function(){\n"
        "const post = (payload) => window.webkit.messageHandlers.hall.postMessage(payload);\n"
        "window.ue = {\n"
        "  hall: {\n"
        "    push(layer, packet) { return post({fn:'push', layer:String(layer), packet:String(packet||'')}); },\n"
        "    survey() { return post({fn:'survey'}); },\n"
        "    readslot(slot) { return post({fn:'readslot', slot:Number(slot)}); },\n"
        "    writeslot(slot, contents) { return post({fn:'writeslot', slot:Number(slot), contents:String(contents||'')}); },\n"
        "    exportstates(data) { return post({fn:'exportstates', data:String(data||'')}); }\n"
        "  }\n"
        "};\n"
        "const origLog = console.log, origWarn = console.warn, origErr = console.error;\n"
        "const fwd = (lvl, args) => {\n"
        "  try { window.webkit.messageHandlers.log.postMessage(lvl + ': ' + Array.from(args).map(a=>String(a)).join(' ').slice(0, 600)); } catch(e) {}\n"
        "};\n"
        "console.log = function(){ fwd('LOG', arguments); return origLog.apply(console, arguments); };\n"
        "console.warn = function(){ fwd('WARN', arguments); return origWarn.apply(console, arguments); };\n"
        "console.error = function(){ fwd('ERR', arguments); return origErr.apply(console, arguments); };\n"
        "})();\n";

    WKUserScript* userScript = [[WKUserScript alloc] initWithSource:bridgeScript
                                                      injectionTime:WKUserScriptInjectionTimeAtDocumentStart
                                                   forMainFrameOnly:YES];
    [config.userContentController addUserScript:userScript];
    [config.userContentController addScriptMessageHandlerWithReply:self contentWorld:WKContentWorld.pageWorld name:@"hall"];
    [config.userContentController addScriptMessageHandler:self name:@"log"];

    _webView = [[HeatworksWebView alloc] initWithFrame:container.bounds configuration:config];
    _webView.autoresizingMask = NSViewWidthSizable | NSViewHeightSizable;
    _webView.navigationDelegate = self;
    [_webView setValue:@NO forKey:@"drawsBackground"];
    _webView.wantsLayer = YES;
    _webView.layer.opaque = NO;
    _webView.layer.backgroundColor = CGColorGetConstantColor(kCGColorClear);
    [container addSubview:_webView positioned:NSWindowAbove relativeTo:_mtkView];

    NSURL* startURL = [NSURL URLWithString:_isOutdoor ? @"heatworks://local/yard.html" : @"heatworks://local/index.html"];
    [_webView loadRequest:[NSURLRequest requestWithURL:startURL]];

    [_window makeKeyAndOrderFront:nil];
    [_window makeFirstResponder:_webView];
    [NSApp activateIgnoringOtherApps:YES];
}

// Console log handler
- (void)userContentController:(WKUserContentController*)userContentController didReceiveScriptMessage:(WKScriptMessage*)message {
    if ([message.name isEqualToString:@"log"]) {
        NSLog(@"Hall UI %@", message.body);
    }
}

// Async bridge handler (matches UHallLink methods in Hall.cpp)
- (void)userContentController:(WKUserContentController*)userContentController
      didReceiveScriptMessage:(WKScriptMessage*)message
                 replyHandler:(void (^)(id _Nullable, NSString* _Nullable))replyHandler {
    NSDictionary* body = [message.body isKindOfClass:[NSDictionary class]] ? message.body : nil;
    NSString* fn = body[@"fn"];
    if (!fn) { replyHandler(nil, nil); return; }

    if ([fn isEqualToString:@"push"]) {
        [_renderer receiveLayer:body[@"layer"] packet:body[@"packet"]];
        replyHandler(nil, nil);
        return;
    }
    if ([fn isEqualToString:@"survey"]) {
        replyHandler([_renderer surveyBase64] ?: @"", nil);
        return;
    }
    if ([fn isEqualToString:@"readslot"]) {
        int32_t slot = [body[@"slot"] intValue];
        replyHandler([self readSlot:slot], nil);
        return;
    }
    if ([fn isEqualToString:@"writeslot"]) {
        int32_t slot = [body[@"slot"] intValue];
        NSString* contents = [body[@"contents"] isKindOfClass:[NSString class]] ? body[@"contents"] : @"";
        replyHandler(@([self writeSlot:slot contents:contents]), nil);
        return;
    }
    if ([fn isEqualToString:@"exportstates"]) {
        NSString* data = [body[@"data"] isKindOfClass:[NSString class]] ? body[@"data"] : @"";
        replyHandler([self exportStates:data], nil);
        return;
    }
    replyHandler(nil, nil);
}

// Disk persistence matching Hall.cpp::SlotPath / ReadSlot / WriteSlot / ExportStates
- (NSString*)slotPath:(int32_t)slot {
    static NSArray<NSString*>* names = nil;
    if (!names) names = @[@"Draft.json", @"Assemblies.json", @"Site.json", @"Trains.json"];
    NSString* sub = _isOutdoor ? @"OutdoorDesigns" : @"Designs";
    NSString* dir = [_savedDir stringByAppendingPathComponent:sub];
    if (_isOutdoor && (slot == 9 || slot == 10)) {
        return [dir stringByAppendingPathComponent:(slot == 9 ? @"Blueprints-A.json" : @"Blueprints-B.json")];
    }
    if (_isOutdoor && (slot == 7 || slot == 8)) {
        return [dir stringByAppendingPathComponent:(slot == 7 ? @"Commission-A.json" : @"Commission-B.json")];
    }
    if (_isOutdoor && (slot == 5 || slot == 6)) {
        return [dir stringByAppendingPathComponent:(slot == 5 ? @"Utility-A.json" : @"Utility-B.json")];
    }
    if (slot < 0 || slot >= 4) return nil;
    return [dir stringByAppendingPathComponent:names[slot]];
}

- (NSString*)readSlot:(int32_t)slot {
    NSString* path = nil;
    if (slot == 4 && _isOutdoor) {
        path = [[_savedDir stringByAppendingPathComponent:@"Designs"] stringByAppendingPathComponent:@"Draft.json"];
    } else {
        path = [self slotPath:slot];
    }
    if (!path) return @"";
    NSError* err = nil;
    NSString* content = [NSString stringWithContentsOfFile:path encoding:NSUTF8StringEncoding error:&err];
    return content ?: @"";
}

- (BOOL)writeSlot:(int32_t)slot contents:(NSString*)contents {
    NSString* path = [self slotPath:slot];
    if (!path || contents.length > 8000000) return NO;
    if (!([contents hasPrefix:@"{"] || [contents hasPrefix:@"["])) return NO;
    NSFileManager* fm = [NSFileManager defaultManager];
    [fm createDirectoryAtPath:[path stringByDeletingLastPathComponent] withIntermediateDirectories:YES attributes:nil error:nil];
    NSString* tmp = [path stringByAppendingString:@".tmp"];
    NSError* err = nil;
    if (![contents writeToFile:tmp atomically:NO encoding:NSUTF8StringEncoding error:&err]) return NO;
    [fm removeItemAtPath:path error:nil];
    return [fm moveItemAtPath:tmp toPath:path error:&err];
}

- (NSString*)exportStates:(NSString*)data {
    if (data.length > 1000000 || ![data hasPrefix:@"State,Location,Pressure_bar_abs,"]) return @"";
    NSString* dir = [_savedDir stringByAppendingPathComponent:@"Exports"];
    [[NSFileManager defaultManager] createDirectoryAtPath:dir withIntermediateDirectories:YES attributes:nil error:nil];
    NSDateFormatter* fmt = [[NSDateFormatter alloc] init];
    fmt.dateFormat = @"yyyyMMdd-HHmmss";
    NSString* name = [NSString stringWithFormat:@"Cycle-%@.csv", [fmt stringFromDate:[NSDate date]]];
    NSString* path = [dir stringByAppendingPathComponent:name];
    NSError* err = nil;
    return [data writeToFile:path atomically:YES encoding:NSUTF8StringEncoding error:&err] ? name : @"";
}

- (void)webView:(WKWebView*)webView didFinishNavigation:(WKNavigation*)navigation {
    if (_snapshotPath.length > 0 || _recordPath.length > 0) {
        [_renderer enableFrameCapture:YES];
    }
    if (_scriptPath.length > 0) {
        NSString* js = [NSString stringWithContentsOfFile:_scriptPath encoding:NSUTF8StringEncoding error:nil];
        if (js.length > 0) {
            dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(2.2 * NSEC_PER_SEC)), dispatch_get_main_queue(), ^{
                [self->_webView evaluateJavaScript:js completionHandler:^(id result, NSError* error) {
                    if (error) NSLog(@"Heatworks script error: %@", error);
                }];
            });
        }
    }
    if (_benchMode || _snapshotPath.length > 0) {
        _offscreenTimer = [NSTimer scheduledTimerWithTimeInterval:(1.0 / 60.0)
                                                           target:self
                                                         selector:@selector(tickOffscreenFallback)
                                                         userInfo:nil
                                                          repeats:YES];
    }
    if (_benchMode) {
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(4.0 * NSEC_PER_SEC)), dispatch_get_main_queue(), ^{
            [self->_renderer enableBenchmark:YES];
        });
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(9.0 * NSEC_PER_SEC)), dispatch_get_main_queue(), ^{
            [self->_renderer printBenchmarkSummary:@"BENCHMARK"];
            [NSApp terminate:nil];
        });
    }
    if (_snapshotPath.length > 0) {
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(_snapshotDelay * NSEC_PER_SEC)), dispatch_get_main_queue(), ^{
            [self captureSnapshotToPath:self->_snapshotPath exitAfter:YES];
        });
    }
    if (_recordPath.length > 0) {
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(3.0 * NSEC_PER_SEC)), dispatch_get_main_queue(), ^{
            [self startRecordingToPath:self->_recordPath seconds:self->_recordSeconds];
        });
    }
}

- (void)captureSnapshotToPath:(NSString*)path exitAfter:(BOOL)shouldExit {
    WKSnapshotConfiguration* cfg = [[WKSnapshotConfiguration alloc] init];
    cfg.rect = _webView.bounds;
    [_webView takeSnapshotWithConfiguration:cfg completionHandler:^(NSImage* uiImg, NSError* error) {
        CGImageRef metalImg = [self->_renderer copyLastMetalFrameCGImage];
        if (!metalImg) {
            NSLog(@"Heatworks snapshot: no metal frame yet");
            if (shouldExit) [NSApp terminate:nil];
            return;
        }
        size_t w = CGImageGetWidth(metalImg), h = CGImageGetHeight(metalImg);
        CGColorSpaceRef cs = CGColorSpaceCreateDeviceRGB();
        CGContextRef ctx = CGBitmapContextCreate(nullptr, w, h, 8, w * 4, cs,
                                                 uint32_t(kCGBitmapByteOrder32Little) | uint32_t(kCGImageAlphaPremultipliedFirst));
        CGColorSpaceRelease(cs);
        CGRect rect = CGRectMake(0, 0, w, h);
        CGContextDrawImage(ctx, rect, metalImg);
        CGImageRelease(metalImg);
        if (uiImg) {
            CGImageRef uiCG = [uiImg CGImageForProposedRect:nullptr context:nil hints:nil];
            if (uiCG) CGContextDrawImage(ctx, rect, uiCG);
        }
        CGImageRef outImg = CGBitmapContextCreateImage(ctx);
        CGContextRelease(ctx);
        NSURL* url = [NSURL fileURLWithPath:path];
        CGImageDestinationRef dest = CGImageDestinationCreateWithURL((__bridge CFURLRef)url, (__bridge CFStringRef)UTTypePNG.identifier, 1, nullptr);
        if (dest) {
            CGImageDestinationAddImage(dest, outImg, nullptr);
            CGImageDestinationFinalize(dest);
            CFRelease(dest);
            NSLog(@"Heatworks snapshot saved: %@ (%zux%zu)", path, w, h);
        }
        CGImageRelease(outImg);
        if (shouldExit) [NSApp terminate:nil];
    }];
}

- (void)refreshWebOverlay {
    if (_webSnapshotInFlight || !_writer) return;
    _webSnapshotInFlight = YES;
    WKSnapshotConfiguration* cfg = [[WKSnapshotConfiguration alloc] init];
    cfg.rect = _webView.bounds;
    [_webView takeSnapshotWithConfiguration:cfg completionHandler:^(NSImage* uiImg, NSError* error) {
        self->_webSnapshotInFlight = NO;
        if (uiImg) {
            CGImageRef cg = [uiImg CGImageForProposedRect:nullptr context:nil hints:nil];
            if (cg) {
                if (self->_latestWebOverlay) CGImageRelease(self->_latestWebOverlay);
                self->_latestWebOverlay = CGImageRetain(cg);
            }
        }
    }];
}

- (void)startRecordingToPath:(NSString*)path seconds:(double)seconds {
    [[NSFileManager defaultManager] removeItemAtPath:path error:nil];
    NSURL* outURL = [NSURL fileURLWithPath:path];
    NSError* err = nil;
    _writer = [[AVAssetWriter alloc] initWithURL:outURL fileType:AVFileTypeMPEG4 error:&err];
    if (!_writer) {
        NSLog(@"Heatworks record error: %@", err);
        [NSApp terminate:nil];
        return;
    }
    _recWidth = 1536;
    _recHeight = 900;
    NSDictionary* videoSettings = @{
        AVVideoCodecKey: AVVideoCodecTypeH264,
        AVVideoWidthKey: @(_recWidth),
        AVVideoHeightKey: @(_recHeight),
        AVVideoCompressionPropertiesKey: @{
            AVVideoAverageBitRateKey: @(12000000),
            AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel
        }
    };
    _writerInput = [AVAssetWriterInput assetWriterInputWithMediaType:AVMediaTypeVideo outputSettings:videoSettings];
    _writerInput.expectsMediaDataInRealTime = YES;
    NSDictionary* bufAttrs = @{
        (id)kCVPixelBufferPixelFormatTypeKey: @(kCVPixelFormatType_32BGRA),
        (id)kCVPixelBufferWidthKey: @(_recWidth),
        (id)kCVPixelBufferHeightKey: @(_recHeight)
    };
    _pixelAdaptor = [AVAssetWriterInputPixelBufferAdaptor assetWriterInputPixelBufferAdaptorWithAssetWriterInput:_writerInput sourcePixelBufferAttributes:bufAttrs];
    [_writer addInput:_writerInput];
    [_writer startWriting];
    [_writer startSessionAtSourceTime:kCMTimeZero];

    _frameIndex = 0;
    _maxFrames = int64_t(seconds * 30.0);
    [self refreshWebOverlay];
    NSLog(@"Heatworks recording started -> %@ (%.1fs, %lld frames)", path, seconds, _maxFrames);

    _recordTimer = [NSTimer scheduledTimerWithTimeInterval:(1.0 / 30.0) target:self selector:@selector(onRecordTick:) userInfo:nil repeats:YES];
}

- (void)onRecordTick:(NSTimer*)timer {
    if (!_writer || _frameIndex >= _maxFrames) {
        [self finishRecording];
        return;
    }
    if ((_frameIndex % 2) == 0) [self refreshWebOverlay];
    if (!_writerInput.readyForMoreMediaData) return;

    CGImageRef metalImg = [_renderer copyLastMetalFrameCGImage];
    if (!metalImg) return;

    CVPixelBufferRef pxBuf = nullptr;
    CVReturn status = CVPixelBufferPoolCreatePixelBuffer(kCFAllocatorDefault, _pixelAdaptor.pixelBufferPool, &pxBuf);
    if (status == kCVReturnSuccess && pxBuf) {
        CVPixelBufferLockBaseAddress(pxBuf, 0);
        void* base = CVPixelBufferGetBaseAddress(pxBuf);
        size_t bpr = CVPixelBufferGetBytesPerRow(pxBuf);
        CGColorSpaceRef cs = CGColorSpaceCreateDeviceRGB();
        CGContextRef ctx = CGBitmapContextCreate(base, _recWidth, _recHeight, 8, bpr, cs,
                                                 uint32_t(kCGBitmapByteOrder32Little) | uint32_t(kCGImageAlphaPremultipliedFirst));
        CGColorSpaceRelease(cs);
        CGRect rect = CGRectMake(0, 0, _recWidth, _recHeight);
        CGContextDrawImage(ctx, rect, metalImg);
        if (_latestWebOverlay) {
            CGContextDrawImage(ctx, rect, _latestWebOverlay);
        }
        CGContextRelease(ctx);
        CVPixelBufferUnlockBaseAddress(pxBuf, 0);

        CMTime pts = CMTimeMake(_frameIndex, 30);
        [_pixelAdaptor appendPixelBuffer:pxBuf withPresentationTime:pts];
        CVPixelBufferRelease(pxBuf);
        _frameIndex++;
    }
    CGImageRelease(metalImg);
}

- (void)finishRecording {
    [_recordTimer invalidate];
    _recordTimer = nil;
    if (!_writer) return;
    AVAssetWriter* w = _writer;
    _writer = nil;
    [_writerInput markAsFinished];
    [w finishWritingWithCompletionHandler:^{
        NSLog(@"Heatworks recording finished: %@ (%lld frames)", self->_recordPath, self->_frameIndex);
        dispatch_async(dispatch_get_main_queue(), ^{
            if (self->_latestWebOverlay) { CGImageRelease(self->_latestWebOverlay); self->_latestWebOverlay = nullptr; }
            [NSApp terminate:nil];
        });
    }];
}

- (void)webView:(WKWebView*)webView decidePolicyForNavigationAction:(WKNavigationAction*)navigationAction decisionHandler:(void (^)(WKNavigationActionPolicy))decisionHandler {
    NSURL* url = navigationAction.request.URL;
    if ([url.scheme isEqualToString:@"heatworks"] || [url.absoluteString isEqualToString:@"about:blank"]) {
        decisionHandler(WKNavigationActionPolicyAllow);
    } else {
        decisionHandler(WKNavigationActionPolicyCancel);
    }
}

- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication*)sender {
    return YES;
}

- (void)tickOffscreenFallback {
    [_renderer renderOffscreenIfIdle];
}

- (void)applicationWillTerminate:(NSNotification*)notification {
    [_offscreenTimer invalidate];
    _offscreenTimer = nil;
    [_renderer shutdown];
}

@end
