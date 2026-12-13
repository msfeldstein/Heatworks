#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
MAC_DIR="$ROOT/Mac"
APP="$ROOT/Heatworks.app"
BUILD_TMP="$MAC_DIR/.build"
mkdir -p "$BUILD_TMP"

if [[ "${1:-}" != "--native-only" ]]; then
  echo "==> 1/4 Building WebAssembly thermodynamic solver (sim.wasm)..."
  python3 "$MAC_DIR/build_wasm.py"

  echo "==> 2/4 Bundling Heatworks Outdoor Works & Assembly Hall controls..."
  python3 "$ROOT/Hall/bundle.py" --outdoor
  python3 "$ROOT/Hall/bundle.py"
fi

echo "==> 3/4 Preparing Metal shaders..."
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
cp "$MAC_DIR/Info.plist" "$APP/Contents/Info.plist"
cp "$MAC_DIR/Shaders.metal" "$APP/Contents/Resources/Shaders.metal"
if xcrun -sdk macosx metal -O2 -c "$MAC_DIR/Shaders.metal" -o "$BUILD_TMP/Shaders.air" 2>/dev/null \
   && xcrun -sdk macosx metallib "$BUILD_TMP/Shaders.air" -o "$BUILD_TMP/Shaders.metallib" 2>/dev/null; then
  cp "$BUILD_TMP/Shaders.metallib" "$APP/Contents/Resources/Shaders.metallib"
  echo "    Precompiled Shaders.metallib"
else
  rm -f "$APP/Contents/Resources/Shaders.metallib"
  echo "    Bundled Shaders.metal for runtime Metal compilation"
fi

echo "==> 4/4 Compiling native macOS Metal + WKWebView host (Heatworks.app)..."

clang++ \
  -std=c++20 \
  -fobjc-arc \
  -O2 \
  -Wall -Wno-unused-variable -Wno-deprecated-declarations \
  -I"$MAC_DIR" \
  "$MAC_DIR/ValleyBuilder.mm" \
  "$MAC_DIR/HeatworksRenderer.mm" \
  "$MAC_DIR/AppDelegate.mm" \
  "$MAC_DIR/main.mm" \
  -framework Cocoa \
  -framework Metal \
  -framework MetalKit \
  -framework WebKit \
  -framework QuartzCore \
  -framework AVFoundation \
  -framework CoreGraphics \
  -framework CoreMedia \
  -framework CoreVideo \
  -framework ImageIO \
  -framework UniformTypeIdentifiers \
  -o "$APP/Contents/MacOS/Heatworks"

codesign --force --deep --sign - "$APP" >/dev/null 2>&1 || true

echo "==> Build complete: $APP"
