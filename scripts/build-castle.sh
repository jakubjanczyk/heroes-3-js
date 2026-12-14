#!/bin/sh
set -eu
"${ZIG:-zig}" c++ -target wasm32-freestanding -Oz -fno-exceptions -fno-rtti \
  -nostdlib -Wl,--no-entry -Wl,--export=input -Wl,--export=output -Wl,--export=render -Wl,--strip-all \
  -o app/heroes/creator/castle.wasm scripts/castle.cpp
