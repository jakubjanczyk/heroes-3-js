# Creature art

To try the first walking unit, open [Creature studies](../../app/heroes/creator/art.html#PIKEMAN) on the running site. Switch between Pikeman and Griffin. **Pause** freezes the recruitment and map loops while the pose gallery stays still. In the demo, inspect Lord Haart’s first army slot or open Whitemoon’s Guardhouse to recruit Pikemen.

## Make another set

Ask for `$creature-art Swordsman` in a chat that has this repository’s skills. The importer can also run independently. It needs the repository’s npm dependencies and ImageMagick 7 (`magick`) on the artist’s computer. Players need only a browser.

Run these commands from the repository root, substituting a creature ID from `game/data/monsters.json` and your own sheet.

```sh
node scripts/creature-art.mjs SWORDSMAN --brief
node scripts/creature-art.mjs SWORDSMAN /path/to/swordsman.png
npm run dev:static
```

Open [the local preview](http://127.0.0.1:8080/app/heroes/creator/art.html#SWORDSMAN). To revise an existing set, repeat the import with `--replace`. The ID and both display names come from the game database. The importer writes `app/heroes/presentation/creatures/ID.js` and rebuilds the index beside it. Commit both files. The Pages build needs no art tools.

## Drawing contract

The brief describes the poses. Draw them by hand or use an art tool. Supply one square transparent PNG between 192 and 4096 pixels per side. Divide it into nine equal cells. Keep all visible pixels inside each cell with a transparent gutter. Reserve the entire first cell for the bust. Face right and use the same scale for all eight full figures.

| Row | Left | Centre | Right |
| --- | --- | --- | --- |
| 1 | Army portrait | Ready | Alternate idle |
| 2 | Left stride | Passing step | Right stride |
| 3 | Attack | Recoil | Fallen |

The compiler aligns the feet, scales the poses together, and reduces them to one palette of up to 80 colours. Check the silhouettes at 28 × 32 for the map and 64 × 64 for the portrait and battle. Small highlights and narrow strokes can vanish at those sizes. Larger changes to stance or camera angle need new drawings.

## Runtime

The source PNG stays outside the site. JavaScript turns the indexed rows into temporary transparent bitmaps shared across stacks. CSS selects a pose by moving the background. Every nearby map stack can animate. Static portraits use a transparent background. Details and recruitment reuse the Castle courtyard. Recruitment and combat share a pose strip. Reduced motion keeps the poses still.

The current template covers walking melee units. Flying, mounted or ranged animation may need different poses or timing. Griffin keeps its separate flight, map wings and Studio colour controls. Importing art leaves gameplay, stats, upgrades and saves unchanged.
