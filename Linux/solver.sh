#!/usr/bin/env bash
# Linux counterpart of Hall/Outdoor/solver.cmd. Uses Zig when present, otherwise clang + wasm-ld.
# Optional argument: output path relative to Game (default ../Hall/Outdoor/sim.wasm).
set -euo pipefail
cd "$(dirname "$0")/../Game"
OUT="${1:-../Hall/Outdoor/sim.wasm}"
FLAGS=(-Wl,--no-entry -Wl,--export-memory -Wl,-z,stack-size=524288 -O2 -g0 -fno-exceptions -fno-rtti -fno-builtin)
ZIG="${HEATWORKS_ZIG:-$(command -v zig || true)}"
if [[ -n "$ZIG" ]]; then
  exec "$ZIG" c++ -target wasm32-freestanding -nostdlib "${FLAGS[@]}" -o "$OUT" Preview/bridge.cpp
fi
for dir in /usr/lib/llvm-*/bin; do [[ -x "$dir/wasm-ld" ]] && PATH="$dir:$PATH"; done
if ! command -v wasm-ld >/dev/null || ! command -v clang++ >/dev/null; then
  echo "Install Zig 0.15.2 or clang with lld (for example: sudo apt-get install clang lld)." >&2
  exit 2
fi
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
clang --target=wasm32 -O2 -c -o "$TMP/libc.o" ../Linux/libc.c
clang++ --target=wasm32 -nostdlib "${FLAGS[@]}" -o "$OUT" Preview/bridge.cpp "$TMP/libc.o"
