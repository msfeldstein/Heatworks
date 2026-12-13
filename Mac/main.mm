#import <Cocoa/Cocoa.h>

@interface HeatworksAppDelegate : NSObject <NSApplicationDelegate>
@end

int main(int argc, const char* argv[]) {
    @autoreleasepool {
        NSApplication* app = [NSApplication sharedApplication];
        [app setActivationPolicy:NSApplicationActivationPolicyRegular];
        HeatworksAppDelegate* delegate = [[HeatworksAppDelegate alloc] init];
        [app setDelegate:delegate];
        [app run];
    }
    return 0;
}
