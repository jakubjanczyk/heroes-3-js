# Castle lighting and materials

Start with the [asset workshop and style guide](asset-workshop.md) for a single draft, isolated preview or incremental build.

Run `npm run dev:static` and double-click Whitemoon in [the local game](http://localhost:8080/) in Chrome. Add `?castle=sunset` or `?castle=winter` for alternative lighting. The default is daylight.

## What Chrome draws

See [Profiling CSS gradients in Chromium](chromium-gradients.md) for measured stylesheet costs and proposed browser experiments.

The town list preloads the landscapes of the current player’s towns once per document. Opening a Castle building card or showing Castle troops in large army slots also loads Castle artwork on demand. A worker downloads the compressed gradient instructions and the WebAssembly module in parallel. Each building has its own palette, outline and list of colour stops per row. The positions are stored as distances between stops. The C++ code applies the season and lighting to those colours and emits CSS linear gradients. Each row overlaps the next by a pixel to avoid seams at fractional scales.

The valley, its miniature and the creature meadow use a five-row filter during gradient generation. Each row has different colour stops. The renderer interpolates between stops to sample adjacent rows at the same horizontal position. Similar colours blend vertically to soften streaks, while sharp colour changes keep their edges. The filter only runs for opaque backgrounds. Buildings, creatures and animation frames keep their original colours. The packed drawings stay unchanged.

The worker sends each set of CSS rules as a local stylesheet Blob. Chrome loads it through a temporary URL, which the page revokes after loading. If the browser blocks the URL, the page reads the same CSS into a constructed stylesheet. The town waits for the sheet to load. After leaving Castle or Rampart, the game keeps one invisible, inert town screen mounted for up to 60 seconds so the browser can reuse the painted scene. Opening another town, hiding the page or ending the session discards it. Reopening refreshes the panels and building actions and replaces changed layouts. The same CSS rules draw a building in the landscape, in the construction grid and in the information panel. Chrome may still need to rasterize the gradients if it has evicted the painted layer. Reusing the sheet saves downloads and parsing, but repainting can be expensive.

The Castle uses HTML buttons with CSS polygon hit areas. Only the sites present in the town are mounted. Their ground lines and stacking order control overlap. Walls only join built neighbours. The towers and connecting walls share one hillside contour. The full valley stays behind the plots so empty building sites still show terrain. The worker retries a network error or HTTP 5xx response once. If the Castle still cannot load, the current screen stays open. Entering the town again starts a fresh attempt.

The gradients encode **fixed artwork**. The lighting is calculated in the browser. The shapes are sampled offline from the project's original separate art layers. No source PNGs, bitmap atlas, SVGs or canvas elements are needed by this Castle renderer. Other town types use their own renderers.

The optional `drawing` pair gives the width and height of a detailed layer in CSS pixels before scaling to its plot. These layers have daylight colours and one opacity byte per stop following the palette indices. This preserves fine edges at different scales. Older layers use the plot dimensions and palette index zero for transparency. Use the workshop to replace an individual site without overwriting the detailed drawings.

## Rebuild or change a site

The site runs directly from the repository. The existing drawing packs use standard gzip. A one-time lossless pass with Zopfli reduced the size of the checked-in packs. New packs from the workshop use ordinary gzip and work without that pass.

The in-game event panel stays available. Append `?bus-log` to mirror bus traffic to the browser console when profiling or debugging.

1. For layout, edit the centre, ground line, width and height in `app/heroes/presentation/castle-sites.js`. For overlap, hillside contours and wall positions, edit `castle-landscape.js`. Rebuild the gradients after changing drawing dimensions.
2. For a full rebuild from the legacy sources, run `node scripts/art/compile.mjs /path/to/castle-art` from the repository root with ImageMagick 7. The source directory is external to the site. It contains complete transparent layers named after the site IDs, plus `land.png`, `WALL.png` and `STREET.png`. The seven dwelling upgrades use the detailed source without the UPG_ prefix. The base variants use the simpler shapes in `basePieces`. The compiler writes `app/heroes/gradients/castle.gradients.gz`.
3. After editing `scripts/art/gradients.cpp`, `light.h` or `scenery.h`, run `sh scripts/art/build.sh` with Zig on PATH or set ZIG to its executable. This builds `app/heroes/gradients/gradient.wasm`.
4. Run `node scripts/screenshot.mjs scripts/inspect-castle.mjs --out /tmp/castle-review` with Playwright and Chromium available. Check both screen sizes, the information panel, the construction grid and each isolated building. Verify the starting town separately.

## Building previews

The Fort, construction grid and building information windows use the town's `LAND` gradients. The worker splits the rows into overlapping tiles once per season. Each tile retains the original colour stops on both sides of its boundary, including the positions needed to interpolate the edges. This lets the browser skip offscreen terrain without losing detail when a card zooms in. `VISTA` is the smaller valley used for army portraits.

The cards and town share `placeBuilding` in `castle-landscape.js`. It applies each site's coordinates, scale and hillside contour. The card frames the plot and moves the crop inward at the town edges. The Brotherhood includes the Tavern and Village Hall, and the eastern plots include the street. Other buildings and connecting walls stay out of the card. The statue uses its larger `BASTION_CARD` drawing at the town's scale.

The small Hall and Fort buttons use the same seven level icons for all towns. The larger town portrait still uses the town's artwork. The workshop sources for the buttons are in `art-source/objects/town-icons.mjs`.
