#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
"${ZIG:-zig}" c++ -target wasm32-freestanding -Oz -fno-exceptions -fno-rtti \
  -nostdlib -Wl,--no-entry -Wl,--export=input -Wl,--export=output -Wl,--export=render -Wl,--export=plumage \
  -Wl,--strip-all -o app/heroes/creator/gradient.wasm scripts/castle/gradients.cpp
