#!/bin/sh
set -eu
"${ZIG:-zig}" c++ -target wasm32-freestanding -Oz -fno-exceptions -fno-rtti \
  -nostdlib -Wl,--no-entry -Wl,--export=shade -Wl,--strip-all \
  -o app/heroes/creator/griffin.wasm scripts/griffin.cpp
