# Creature drawing guide

Start with the [asset workshop and style guide](asset-workshop.md) for a single draft, isolated preview or incremental build.

Run `npm run dev:static` in the repository root and open [Creature studies](http://localhost:8080/app/heroes/creator/art.html#GRIFFIN) in Chrome. Choose a creature to see its portrait, map figure, recruitment animation and combat poses.

## How it works

The same WebAssembly module that draws Castle buildings turns compressed lists of gradient stops into CSS. The artwork comes from the project's original separate pose sheets, processed offline. Each portrait and each pose uses a 112 by 112 drawing in a 64 by 64 layout box. The runtime has no source sheets, image URLs, SVG or canvas elements for these drawings.

The page preloads `units.gradients.gz` for portraits, map drawings, standing poses, Griffin Studio poses, the courtyard, the mine, the windmill and the campfire. Battle and recruitment request `motion/<ID>.gradients.gz` only for the creatures they show. The regular Griffin already has its poses in the base pack. Stacks created together share one worker and one stylesheet. If a batch needs every motion pack, the worker fetches the combined `motion.gradients.gz` in one request. Returning to a creature reuses its rules for the rest of the session. The CSS Paint drawings serve as a fallback if the base worker fails.

CSS changes `--pose` in discrete steps. Combat also drives it through the Web Animations API. A style query on the sprite selects the gradient drawing on its pseudo-element. Portraits use a separate static drawing. Recruitment, the Fort and creature details place the courtyard behind the creature.

| Pose | Meaning |
| --- | --- |
| 0 | Ready |
| 1–3 | Ground stride or wing beats |
| 4 | Attack or cast |
| 5–7 | Recoil, fallen and idle |
| 8–15 | Eight phases of a mounted stride |

On the map, the standard and Royal Griffins retain separate body and wing gradients in `game/ui/griffin-map.css`. Keep colour under the wing pivot so the shoulder stays solid as it turns. At 160 nearby Griffins the game groups the wings into three shared layers. Below 96 it restores individual motion. Custom Griffins use the Studio poses. Other guards share four staggered groups. A single timer changes the idle pose at the boundaries of each group’s watch interval. Leaving the viewport removes a guard from the timer, and reduced motion pauses it.

## Add or replace one drawing

1. Match the ID, singular, plural and motion to the existing unit in `app/heroes/presentation/creatures/index.js`. Register it there if necessary. Keep game rules separate.
2. Prepare an original square transparent source sheet named after the ID outside the site. Leave a transparent gutter around each of nine equal cells. Use a consistent side view facing right, the same relative scale for every body pose and a distinct silhouette for upgrades.
3. Put the portrait, ready and idle poses in the top row. Put three movement phases in the middle row. Put attack, recoil and fallen in the last row.
4. With ImageMagick 7 installed, run `node scripts/castle/units/compile.mjs /path/to/sheets CAVALIER` from the repository root. Replace CAVALIER with the target ID. This updates both shared packs and only that unit’s individual motion pack. Omit the ID to rebuild from the complete external source collection.
5. Check the material colours in `scripts/castle/units/colours.mjs`, relative height in `game/ui/creature-art.css` and movement in `scripts/castle/units/movement.mjs`. The current mounted stride uses the Cavalier and Champion saddle positions. Adjust the joints for any different mount. Recompile after changing the offline scripts.
6. Only changes to the C++ renderer or its headers require `sh scripts/castle/build.sh` with Zig installed. The normal static site build copies the precompiled files.
7. Check the gallery, map, hero panel, both army rows, Fort, recruitment, details and battle on desktop and phone. Look for clipped weapons, changes in scale, loose wings and feet sliding between poses. Check reduced motion and a custom Griffin in Studio.
