# Creature art

Open [Creature studies](../../app/heroes/creator/art.html#PIKEMAN) on the running site. Pick any of the 14 Castle units. The gallery pairs each base unit with its upgrade on wide screens. Scroll down to see the Gold Mine, Windmill and Campfire. **Pause** freezes the recruitment and map loops while the pose gallery stays still. In the demo, inspect Lord Haart’s first army slot or open Whitemoon’s Guardhouse to recruit Pikemen.

## Castle references

Compare the [standing figures](https://github.com/theheuman/HOMM3Guide/tree/HEAD/img/Castle) and [army portraits](https://github.com/Archibaldero/heroes3-creatures/tree/HEAD/assets/units) at game size. Keep the horse in both cavalry portraits, the crossbows visible at rest and the monks hooded. Separate the bronze Griffin from the pale Royal Griffin even at map scale. Match the town’s blue cloth, warm highlights and cool stone shadows.

## Make another set

Ask for `$creature-art Goblin` in a chat that has this repository’s skills. The importer can also run independently. It needs the repository’s npm dependencies and ImageMagick 7 (`magick`) on the artist’s computer. Players need only a browser.

Run these commands from the repository root, substituting a creature ID from `game/data/monsters.json` and your own sheet.

```sh
node scripts/creature-art.mjs GOBLIN --brief
node scripts/creature-art.mjs GOBLIN /path/to/goblin.png
npm run dev:static
```

Open [the local preview](http://127.0.0.1:8080/app/heroes/creator/art.html#GOBLIN). To revise an existing set, repeat the import with `--replace`. The ID and both display names come from the game database. The importer writes `app/heroes/presentation/creatures/ID.js` and rebuilds the index beside it. Commit both files. The Pages build needs no art tools.

For the current Castle sheets, add `--castle` to the import command. For example, run `node scripts/creature-art.mjs GRIFFIN /path/to/GRIFFIN.png --replace --castle`. The importer applies the colours in `scripts/castle-colours.mjs` before it builds the palette. The masks use the source colours and the position within each figure to distinguish cloth, metal, feathers and skin. Check them again if the drawing changes. Omit the option to keep the sheet’s original colour treatment.

## Drawing contract

The brief describes the poses. Draw them by hand or use an art tool. Supply one square transparent PNG between 192 and 4096 pixels per side. Divide it into nine equal cells. Keep all visible pixels inside each cell with a transparent gutter. Reserve the entire first cell for the bust. Face right and use the same scale for all eight full figures.

| Row | Left | Centre | Right |
| --- | --- | --- | --- |
| 1 | Army portrait | Ready | Alternate idle |
| 2 | Left stride | Passing step | Right stride |
| 3 | Attack | Recoil | Fallen |

The compiler aligns the feet, scales the poses together, and reduces them to one palette of up to 80 colours. Check the silhouettes at 40 × 48 for the map and 64 × 64 for the portrait and battle. Small highlights and narrow strokes can vanish at those sizes. Larger changes to stance or camera angle need new drawings.

## Runtime

The compiler records the visible height of the ready pose. Each Castle unit and its upgrade share a relative height in `creature-art.css`. The map measures its own first pose once per sheet. Portraits use the available frame independently. CSS uses it to size the whole animation strip so a wider attack never shrinks the standing figure. Map guards keep their original interaction area and can extend above the tile. The Studio Griffin still uses separate 28-pixel-wide body and wing layers with a shared anchor.

The source PNG stays outside the site. JavaScript turns the indexed rows into temporary transparent bitmaps shared across stacks. CSS selects a pose by moving the background. Every nearby map stack can animate. Static portraits use a transparent background. Details and recruitment reuse a meadow overlooking the town’s keep. Recruitment and combat share a pose strip. Reduced motion keeps the poses still.

The importer reads the creature’s abilities. For flyers, draw raised wings, a glide and lowered wings in row two. For riders use three phases of a gallop. For shooters draw the release in the attack cell. The default Griffin now uses the same importer for its portrait and full-body poses. Its map drawing still lives in `griffin-map.js`. Custom designs use `app/heroes/creator/griffin-template.js` because the Studio shader identifies feathers and fur by their original colours. Importing art leaves gameplay, stats, upgrades and saves unchanged.

## Adventure map objects

Run `node scripts/creature-art.mjs --landmarks /path/to/landmarks.png` to replace both drawings in `app/heroes/presentation/landmarks.js`. Use a transparent square with the Gold Mine in the top half, the Windmill tower in the lower left and sails in the lower right. Leave clear gutters. Centre the hub of the sails in their visible bounds so they turn in place. Both landmarks retain their original tile footprints. The mine stays unflagged until capture. Its pennant uses the owner’s colour. The 40 × 48 Windmill tower and its sails share a scale of 1.1. The tower overhangs its entrance tile, with the axle 29 source pixels above the base. Keep the adjacent Campfire clear when changing the scale. The Campfire uses a hand-drawn palette in `app/heroes/presentation/campfire.js`. Only the sails rotate, and only near the viewport with motion enabled.
