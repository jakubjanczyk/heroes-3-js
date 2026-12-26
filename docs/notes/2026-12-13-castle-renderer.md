# Castle lighting and materials

Start with the [asset workshop and style guide](asset-workshop.md) for a single draft, isolated preview or incremental build.

Run `npm run dev:static` and double-click Whitemoon in [the local game](http://localhost:8080/) in Chrome. Use HTTPS or localhost for CSS Paint. Add `?castle=sunset` or `?castle=winter` for alternative lighting. The default is daylight.

## What Chrome draws

The map preloads the Castle once per document. A worker downloads the compressed gradient instructions and the WebAssembly module in parallel. Each building has its own palette, outline and list of colour stops per row. The positions are stored as distances between stops. The C++ code applies the season and lighting to those colours and emits CSS linear gradients. Each row overlaps the next by a pixel to avoid seams at fractional scales.

The worker sends the CSS rules as one local stylesheet Blob and exits. Chrome loads it through a temporary URL, which the page revokes after loading. If the browser blocks the URL, the page reads the same CSS into a constructed stylesheet. Griffin Studio uses an editable stylesheet throughout. Chrome parses the sheet and the town waits for it and the Paint Worklet to be ready. The same CSS rules draw a building in the landscape, in the construction grid and in the information panel. Chrome still has to rasterize these gradients when a town is opened. Reusing the sheet saves downloads and parsing, but repainting can be expensive.

The Castle uses HTML buttons with CSS polygon hit areas. Only the sites present in the town are mounted. Their ground lines and stacking order control overlap. Walls only join built neighbours. The ground painter supplies contact shadows and paving. The default route fetches only this painter. Chrome loads the other painters when a gradient pack fails or a worklet variant is selected. The alternative `?townArt=paint` uses the simpler hand-coded worklet drawings, which also serve as a fallback if the gradient worker fails. The separate `?keep=wasm` experiment replaces just the keep.

The gradients encode **fixed artwork**. The lighting is calculated in the browser. The shapes are sampled offline from the project's original separate art layers. No source PNGs, bitmap atlas, SVGs or canvas elements are needed by this Castle renderer. Other town types use their own renderers.

## Rebuild or change a site

The site runs directly from the repository. The existing drawing packs use standard gzip. A one-time lossless pass with Zopfli reduced the size of the checked-in packs. New packs from the workshop use ordinary gzip and work without that pass.

The in-game event panel stays available. Append `?bus-log` to mirror bus traffic to the browser console when profiling or debugging.

1. For layout, edit the centre, ground line, width and height in `app/heroes/presentation/castle-sites.js`. For overlap, shadows and wall positions, edit `castle-landscape.js`. Rebuild the gradients after changing drawing dimensions.
2. To regenerate the stops, run `node scripts/castle/compile.mjs /path/to/castle-art` from the repository root with ImageMagick 7. The source directory is external to the site. It contains complete transparent layers named after the site IDs, plus `land.png`, `WALL.png`, `RIDGE.png` and `STREET.png`. The seven dwelling upgrades use the detailed source without the UPG_ prefix. The base variants use the simpler shapes in `basePieces`. The compiler writes `app/heroes/creator/castle.gradients.gz`.
3. After editing `scripts/castle/gradients.cpp` or `light.h`, run `sh scripts/castle/build.sh` with Zig on PATH or set ZIG to its executable. This builds `app/heroes/creator/gradient.wasm`.
4. Run `node scripts/screenshot.mjs scripts/inspect-castle.mjs --out /tmp/castle-review` with Playwright and Chromium available. Check both screen sizes, the information panel, the construction grid and each isolated building. Verify the starting town separately.

## Building previews

The full Castle compile makes a second, 240 × 112 gradient drawing of the valley called `VISTA` from the same terrain source. All the building cards reuse it with different framing for hills, sky and water. Keep it in the Castle pack when updating individual sites. The preview fits the whole group of layers inside the frame. The Brotherhood borrows the stone foundation from the Village Hall and a complete adjoining gable from the Tavern. Both Griffin Tower cards use the foreground stairs and rocks from `GRIFFIN_CRAG`. The town keeps its own permanent mountain. The full compile also makes a larger `BASTION_CARD` drawing for the statue. If updating the Bastion individually, refresh this separate preview layer too.

When a site relies on another building or a slope to finish an edge, give it a complete portrait in `castlePortrait` in `building-picture.js`. Keep the actual construction independent. Check the full silhouette in both the construction grid and the enlarged building window, including the unbuilt and upgraded versions.
