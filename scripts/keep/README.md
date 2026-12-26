# Castle keep experiment

Start the game with `npm run dev` and open `http://localhost:8080/?keep=wasm`
in Chrome. Inspect the Castle upgrade in the Town Hall or open a town with
the Castle already built. The switch affects only the building ID `CASTLE`.
Omit it to use the regular painter.

## Edit and rebuild

Edit `castle.cpp`. Its local coordinates run from (0, 0) to (262, 182).
The lower edge anchors the keep to its plot. The scene uses a separate CSS
polygon for pointer hits, so update that polygon if the silhouette changes.

With Zig 0.13.0 and Node installed, run this from the repository root.

```sh
sh scripts/keep/build.sh
```

Set `ZIG` to an absolute path if Zig is outside your PATH. Reload the page
after rebuilding. The static site needs only the files under
`app/heroes/paint/keep/`. It requires a secure context or localhost.

## How it paints

The build wraps the compiled WebAssembly program in a JavaScript module
because the Paint Worklet has no fetch function in the tested Chromium.
The encoded bytes are executable code. At paint time the program computes
the towers, stone courses, lighting, gate, banners and trees from the
geometry and seeded material rules in C++.

The worklet compiles the module once per scope. Each instance has one
64 KiB memory page. A reusable 32 KiB region holds batches of drawing
commands. The matching switch in `draw.js` issues paths, rectangles and
gradients on the browser-supplied CSS paint context. Changes to operation
numbers or argument order need matching changes on both sides. Each command
has at most 16 floats including its operation number, as reserved in
`paint.h`.
