# Castle lighting and materials

In Griffin Studio choose **Daylight**, **Sunset** or **Winter** beside Castle. Open **Standard game** or **Play variant**, then double-click Whitemoon. Direct game URLs accept `?castle=sunset` and `?castle=winter`. Unrecognized values use daylight. A shared Studio link carries the choice. Switching the lighting keeps the same game save. The saved Griffin library only stores the creature.

## What runs in Chrome

While the game loads, a worker fetches one compressed pack containing the landscape, card backdrop and 22 building drawings. The packer takes the 1000 × 468 landscape and building cutouts from a set of original town illustrations. It stores silhouettes separately so the edges survive compression.

The old pack discarded alternate landscape rows and reconstructed long stretches of each row from a few samples. This pulled highlights into horizontal streaks. The new pack uses an 8 × 8 discrete cosine transform for brightness. Gzip compresses the quantized coefficients grouped by frequency. Colour differences use a coarser 4 × 4 grid. The worker reconstructs brightness in both directions, softens small discontinuities at block edges and interpolates colour across adjacent cells.

C++ compiled to WebAssembly adds surface grain and adjusts sky, water, roofs and ground for daylight, sunset or winter. Daylight brightens midtones, strengthens the blue fabric and brings out greens on the hillside. The worker fades building foundations into the ground. It writes one transparent bitmap in memory with a separate rectangle for each drawing. The page decodes that sheet before opening the town. Each CSS background selects its own rectangle. No image file is downloaded and no canvas element is needed.

On HTTPS or localhost, Chrome uses the [CSS Paint API](https://developer.mozilla.org/en-US/docs/Web/API/CSS_Painting_API) for the ground under the buildings. The worklet draws shadows, paths and shrubs based on the built sites and lighting. Browsers without Paint still display the landscape, buildings and controls but omit these ground details.

The map stays visible during a pending visit. A failed download cancels the visit and the next attempt starts a fresh worker. Each built site is still one button. The Hall, Fort, building information, construction and status panel reuse the same art. The Mage Guild looks onto the landscape. Other factions keep their previous drawings.

The left ridge, bay, keep and market follow the Castle town references. The empty landscape carries the shoreline and ordinary cottages. Each tower carries its section of wall. The upper fortifications and lower street come from two aligned illustrations. The bare valley provides the land behind them. Its cottages and market square remain visible as the player adds the Stables, Blacksmith and stalls. The packer traces those outlines once and stores the points for CSS hit testing. The Tavern and Hall have separate targets, as do the Market and Silo. The golden knight represents the Brotherhood of the Sword. This adds no Grail mechanic.

## Size and lifetime

The pack is 166,988 bytes. The WebAssembly module is 3,141 bytes. Together with the loader, worker, shared bitmap helper and ground painter the files total 182,611 bytes before HTTP compression. The worker terminates after sending the sheet and its layout to the page. Chrome keeps the 4.46 MB bitmap URL for the lifetime of the document. All Castle towns, including their previews, reuse it across visits and game restarts. A failed installation revokes its URL. The bitmap size excludes the browser's own decoded copy and other renderer allocations.

## Rebuild

Pages publishes the checked-in pack and module. Run `sh scripts/build-castle.sh` with Zig 0.13 on PATH to recompile the C++ after a material change. Rebuilding the illustrations uses ImageMagick 7 and the separate authoring archive `castle-sources.zip`. The source illustrations are offline inputs. Pages only serves the packed result. Unzip the archive into a directory containing `empty.png`, `valley.png`, `complete.png`, `quarter.png`, `town.png`, `stone.png` and `extras.png`.

```sh
node scripts/pack-castle.mjs /path/to/illustrations
```

Each outline includes the parts hidden by neighbouring buildings. Where the illustration lacks a wall, `extendFacade` continues bays, windows and stonework from the same building during packing. The town layers the complete drawings by their baselines. Cards and popups display each drawing on its own.

To change a boundary, edit the polygon in `scripts/castle-layers.mjs`. Coordinates use the 1000 × 468 scene. Set the corresponding centre, baseline and width in `app/heroes/presentation/castle-landscape.js`. Inspect the site with and without its neighbours and check the same cutout in the Hall and the info popup.

## Left

The Castle uses one template for upgraded dwellings, each Mage Guild level and the higher halls where they shared drawings in #326. Other factions, creature poses and the separate recruitment courtyard are outside this renderer. Painting time and memory use on a physical phone still need measurement.
