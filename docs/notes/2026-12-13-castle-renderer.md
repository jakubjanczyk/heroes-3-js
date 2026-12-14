# Castle lighting and materials

In Griffin Studio choose **Daylight**, **Sunset** or **Winter** beside Castle. Open **Standard game** or **Play variant**, then double-click Whitemoon. Direct game URLs accept `?castle=sunset` and `?castle=winter`. Unrecognized values use daylight. A shared Studio link carries the choice. Switching the lighting keeps the same game save. The saved Griffin library only stores the creature.

## What runs in Chrome

A module starts the worker while the game loads. It reads a compressed template of the landscape, card backdrop and 22 building drawings. Each row describes horizontal distances between gradient stops, the material at each stop and its brightness. The template retains the shapes, light and shade from the original artwork in #326. It takes new artwork to add another silhouette.

C++ compiled to WebAssembly paints a row at a time. It shades the stone joints, roof tiles, grass, clouds and water. At sunset the sky and sea reflect the light over the harbor. Winter adds frost to the ground and rooftops. The worker produces a CSS stylesheet in memory and exits. Chrome parses the sheet and paints the gradients. No server, image decoder or canvas is needed.

The map stays visible during a pending visit. A failed load cancels the visit and the next attempt starts a fresh worker. The game releases the temporary stylesheet URL after Chrome loads it. All Castle towns reuse that sheet until the game closes. Each built site is still one button. The Hall, Fort, building information, construction and status panel reuse the same art. The Mage Guild looks onto the landscape. Other factions keep their previous drawings.

## Measurements

The old stylesheet was 4,274,112 bytes (1,456,274 bytes gzipped). The new pack is 284,632 bytes, the WebAssembly module is 2,823 bytes and the three JavaScript modules total 4,156 bytes. Together they are 291,611 bytes before HTTP compression. The generated stylesheet is still about 3.65 MB. This is a bandwidth saving. Browser memory also includes parsed CSS and painted layers.

Chromium 156 on Linux, headless, local static HTTP with no transfer compression or network throttling. The comparison isolates the landscape and 19 visible building buttons at 1000 by 468. Five fresh pages per version after one warm-up pair, alternating order. Times in milliseconds are medians. A frame here means waiting for two animation callbacks after inserting the scene. The numbers depend on the machine and exclude game startup.

| Step | #326 CSS | Generated |
| --- | ---: | ---: |
| Request through stylesheet ready | 155 | 420 |
| Insert fully built town after preparation through frame | 436 | 359 |
| Cold request through first frame | 580 | 774 |
| Remove and reopen with stylesheet ready | 364 | 302 |

Each row has its own median. On this localhost run the cold path took longer and the prepared view opened faster. Actual Pages transfer time depends on the connection.

## Rebuild

Pages publishes the checked-in pack and module. Run `sh scripts/build-castle.sh` with Zig 0.13 on PATH to recompile the C++ after a material change. The importer takes the original CSS from the comparison commit. To recreate the pack from a checkout with that history, run these from the repository root.

```sh
git show 12f3b8cf6d7a36b87674b93285648e3b4921ecba:assets/castle-landscape.css > /tmp/castle-source.css
node scripts/pack-castle.mjs /tmp/castle-source.css
```

## Left

The Castle uses one template for upgraded dwellings, each Mage Guild level and the higher halls where they shared drawings in #326. Other factions, creature poses and the separate recruitment courtyard are outside this renderer. Further work could reduce CSS parsing cost and measure memory on a physical phone.
