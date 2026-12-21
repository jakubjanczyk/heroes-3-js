# Castle lighting and materials

In Griffin Studio choose **Daylight**, **Sunset** or **Winter** beside Castle. Open **Standard game** or **Play variant**, then double-click Whitemoon. Direct game URLs accept `?castle=sunset` and `?castle=winter`. Unrecognized values use daylight. A shared Studio link carries the choice. Switching the lighting keeps the same game save. The saved Griffin library only stores the creature.

## What runs in Chrome

While the game loads, a worker fetches one compressed pack containing the 1000 × 468 landscape, card backdrop, two foreground layers, one connecting wall and 22 complete buildings. The packer sizes each building from its own transparent source. It stores silhouettes separately so the edges survive compression.

The old pack discarded alternate landscape rows and reconstructed long stretches of each row from a few samples. This pulled highlights into horizontal streaks. The new pack uses an 8 × 8 discrete cosine transform for brightness. Gzip compresses the quantized coefficients grouped by frequency. Colour differences use a coarser 4 × 4 grid. The worker reconstructs brightness in both directions, softens small discontinuities at block edges and interpolates colour across adjacent cells.

C++ compiled to WebAssembly adds surface grain and adjusts sky, water, roofs and ground for daylight, sunset or winter. Daylight brightens midtones, strengthens the blue fabric and brings out greens on the hillside. The worker fades building foundations into the ground. It writes one transparent bitmap in memory with a separate rectangle for each drawing. The page decodes that sheet before opening the town. Each CSS background selects its own rectangle. No image file is downloaded and no canvas element is needed.

On HTTPS or localhost, Chrome uses the [CSS Paint API](https://developer.mozilla.org/en-US/docs/Web/API/CSS_Painting_API) for the ground under the buildings. The worklet draws shadows, paths and shrubs based on the built sites and lighting. Browsers without Paint still display the landscape, buildings and controls but omit these ground details.

The map stays visible during a pending visit. A failed download cancels the visit and the next attempt starts a fresh worker. Each built site is still one button. The Hall, Fort, building information, construction and status panel reuse the same art. The Mage Guild looks onto the landscape. Other factions keep their previous drawings.

The landscape contains the shoreline, ordinary cottages and the full summit beneath the Griffin Bastion. Only the golden griffin and its stone steps belong to the building. Every buildable site has its own layer. The town draws the buildings in ground-line order so nearer buildings can cover more distant ones. The artwork includes the hidden parts. Cards and popups display the whole building. The blue cloth, crowns, hangers and shadows are part of each drawing. They need no extra elements.

The ridge has four possible wall spans between the Griffin Tower, Barracks, Guardhouse, Archers Tower and Brotherhood of the Sword. Each span sits behind its two neighbours and appears only when both are built. It has no click target. A clipped copy of the same landscape puts the nearest rocks and shrubs in front of those foundations. Its stacking order of 236 places it between the high castle and the waterfront. Adjust the clip path in `game/ui/town.css` when the terrain changes. Two transparent foreground layers add ridge outcrops and street cottages. Their positions and stacking order are in the foreground table in `castle-sites.js`. They receive no pointer events. The Shipyard card zooms in on the bay and the Portal of Glory card on the sky. The golden knight represents the Brotherhood of the Sword. This adds no Grail mechanic.

## Size and lifetime

The pack is 261,816 bytes. The WebAssembly module is 3,141 bytes. Together with the loader, worker, shared bitmap helper and ground painter the files total 277,633 bytes before HTTP compression. The worker terminates after sending the sheet and its layout to the page. Chrome keeps the 5.82 MB (1000 × 1456) bitmap URL for the lifetime of the document. All Castle towns, including their previews, reuse it across visits and game restarts. A failed installation revokes its URL. The bitmap size excludes the browser's own decoded copy and other renderer allocations.

## Rebuild

Pages publishes the checked-in pack and module. Run `sh scripts/build-castle.sh` with Zig 0.13 on PATH to recompile the C++ after a material change. Rebuilding the illustrations uses ImageMagick 7 and the separate authoring archive `castle-sources.zip`. The source illustrations are offline inputs. Pages only serves the packed result. Unzip the archive to get the `art/` directory. It contains `land.png`, `WALL.png`, `RIDGE.png`, `STREET.png` and one transparent PNG per building in `app/heroes/presentation/castle-sites.js`.

1. Draw each site in full with a transparent margin. Include the foundation, both sides and hardware for any cloth. Check that windows have dark interiors and that genuinely open arches show the scenery. Keep nearby buildings, the connecting walls and ground shadows out of the drawing.
2. Set the horizontal centre, ground line, width and height in `castle-sites.js` using the 1000 × 468 coordinate system. Moving a building only changes its centre and ground line. Repack after changing dimensions or artwork. For the eleven sites in the `detailed` set in `scripts/castle-layers.mjs`, the packer stores 1.5 times the width and height so the thin arches and window edges remain clear. This leaves their size in town unchanged. The packer trims the margin and traces the top and bottom edges every three pixels for CSS hit testing.
3. Rebuild and review the game in Chromium from the repository root.

```sh
node scripts/pack-castle.mjs /path/to/art
node scripts/screenshot.mjs scripts/inspect-castle.mjs --out /tmp/castle
```

The review scenario opens Whitemoon with all sites built. It captures the town, Capitol information and construction menu on desktop and phone. The last desktop shot shows all 22 drawings individually through the game's building card renderer. Check the regular starting town separately for missing neighbours and exposed edges.

## Left

The Castle uses one template for upgraded dwellings, each Mage Guild level and the higher halls where they shared drawings in #326. Other factions, creature poses and the separate recruitment courtyard are outside this renderer. Painting time and memory use on a physical phone still need measurement.
