#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
out=$(mktemp)
trap 'rm -f "$out"' EXIT
"${ZIG:-zig}" c++ -target wasm32-freestanding -Oz -fno-exceptions -fno-rtti \
  -nostdlib -Wl,--no-entry -Wl,--export=buffer -Wl,--export=castle \
  -Wl,--strip-all -Wl,-z,stack-size=8192 \
  -o "$out" scripts/keep/castle.cpp
# Chrome's paint scope can instantiate WebAssembly but has no fetch().
node --input-type=module - "$out" <<'JS'
import {readFileSync,writeFileSync} from 'node:fs'
const code = readFileSync(process.argv[2])
const module = new WebAssembly.Module(code)
for (const imp of WebAssembly.Module.imports(module)) {
  if (!['sine','cosine','flush'].includes(imp.name)) throw Error(imp.name)
}
const encoded = code.toString('base64')
writeFileSync('app/heroes/paint/keep/program.js',
  "// Generated from scripts/keep/castle.cpp with sh scripts/keep/build.sh\n" +
  "export const program = Uint8Array.fromBase64(\n  '" + encoded + "'\n)\n")
JS
