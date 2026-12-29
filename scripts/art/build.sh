#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
"${ZIG:-zig}" c++ -target wasm32-freestanding -O2 -fno-exceptions -fno-rtti \
  -nostdlib -Wl,--no-entry -Wl,--export=input -Wl,--export=output -Wl,--export=render \
  -Wl,--strip-all -o app/heroes/gradients/gradient.wasm scripts/art/gradients.cpp
