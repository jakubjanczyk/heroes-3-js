#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
EXPORTS="-Wl,--no-entry -Wl,--export=input -Wl,--export=output -Wl,--export=render -Wl,--export=renderVertical -Wl,--export=renderLandTile -Wl,--export=renderLandBase -Wl,--strip-all"
if command -v "${ZIG:-zig}" >/dev/null 2>&1; then
  "${ZIG:-zig}" c++ -target wasm32-freestanding -O2 -fno-exceptions -fno-rtti \
    -nostdlib $EXPORTS -o app/heroes/gradients/gradient.wasm scripts/art/gradients.cpp
else
  clang++ --target=wasm32 -O2 -fno-exceptions -fno-rtti \
    -nostdlib $EXPORTS -o app/heroes/gradients/gradient.wasm scripts/art/gradients.cpp
fi
