# Creature drawing guide

Start with the [asset workshop and style guide](asset-workshop.md) for a single draft, isolated preview or incremental build.

Use the gallery link printed by `npm run art -- preview ID FILE`. Choose a creature to see its portrait, map figure, recruitment animation and combat poses.

## How it works

The same WebAssembly module that draws Castle buildings turns compressed lists of gradient stops into CSS. The artwork comes from the project's original separate pose sheets, processed offline. Each portrait and each pose uses a 112 by 112 drawing in a 64 by 64 layout box. The runtime has no source sheets, image URLs, SVG or canvas elements for these drawings.

The page preloads `units.gradients.gz` for portraits, map drawings, standing poses, Griffin poses, the courtyard, the mine, the windmill and the campfire. Battle and recruitment request `motion/<ID>.gradients.gz` only for the creatures they show. The regular Griffin already has its poses in the base pack. Stacks created together share one worker and one stylesheet. If a batch needs every motion pack, the worker fetches the combined `motion.gradients.gz` in one request. Returning to a creature reuses its rules for the rest of the session. The worker retries a network error or HTTP 5xx response once. A failed base pack is removed from the cache so the next request can reload it.

CSS changes `--pose` in discrete steps. Combat also drives it through the Web Animations API. A style query on the sprite selects the gradient drawing on its pseudo-element. Portraits use a separate static drawing. Recruitment, the Fort and creature details place the courtyard behind the creature.

| Pose | Meaning |
| --- | --- |
| 0 | Ready |
| 1–3 | Ground stride or wing beats |
| 4 | Attack or cast |
| 5–7 | Recoil, fallen and idle |
| 8–15 | Eight phases of a mounted stride |

On the map, the standard and Royal Griffins retain separate body and wing gradients in `game/ui/griffin-map.css`. Keep colour under the wing pivot so the shoulder stays solid as it turns. At 48 nearby Griffins the game groups the wings into three shared layers. Below 32 it restores individual motion. While the layers are active, Chrome gets a compositing hint for nearby guards so a pose change can repaint one stack at a time. Other guards share 16 staggered groups. Each 8 by 4 region alternates two groups to keep adjacent guards out of sync. A single timer changes the idle pose at the boundaries of each group’s watch interval. Leaving the 24 px margin around the map viewport removes a guard from the timer, and reduced motion pauses it.

On maps with at least 1,024 objects, Chrome mounts nearby stationary objects in 8 × 8 tile regions. The camera keeps two tiles of extra space on each side before rounding out to whole regions. The sprite observer controls animation separately, so a region can be ready before its creatures start moving. The order of overlapping objects still comes from the scenario.

For a new stationary object, `windowOffsets` in `app/heroes/presentation/entities/registry.js` can return every tile the picture covers, relative to its anchor. Leave moving objects and objects with live owner flags unlisted so their elements stay available for updates. Derive animation timing from tile coordinates because sibling positions change as the player pans.

## Add or replace one drawing

1. Match the ID, singular, plural and motion to the existing unit in `app/heroes/presentation/creatures/index.js`. Register it there if necessary. Keep game rules separate.
2. Prepare an original square transparent source sheet named after the ID outside the site. Leave a transparent gutter around each of nine equal cells. Use a consistent side view facing right, the same relative scale for every body pose and a distinct silhouette for upgrades.
3. Put the portrait, ready and idle poses in the top row. Put three movement phases in the middle row. Put attack, recoil and fallen in the last row.
4. With ImageMagick 7 installed, run `node scripts/art/units/compile.mjs /path/to/sheets CAVALIER` from the repository root. Replace CAVALIER with the target ID. This updates both shared packs and only that unit’s individual motion pack. Omit the ID to rebuild from the complete external source collection.
5. Check the material colours in `scripts/art/units/colours.mjs`, relative height in `game/ui/creature-art.css` and movement in `scripts/art/units/movement.mjs`. The current mounted stride uses the Cavalier and Champion saddle positions. Adjust the joints for any different mount. Recompile after changing the offline scripts.
6. Only changes to the C++ renderer or its headers require `sh scripts/art/build.sh` with Zig installed. The normal static site build copies the precompiled files.
7. Check the gallery, map, hero panel, both army rows, Fort, recruitment, details and battle on desktop and phone. Look for clipped weapons, changes in scale, loose wings and feet sliding between poses. Check reduced motion.

## Battle facing and projectiles

The [Heroes III tutorial](https://wiki.hotameta.com/wiki/Tutorial) describes choosing an attack side. The [Harpy Hag example](https://www.youtube.com/watch?v=xAdr2ncwLcM) describes both figures turning for a rear attack and returning to their original facing. A battle animation implementation also distinguishes melee from indirect hits. We turn the moving or firing sprite towards its destination, turn the primary melee target towards the attacker, and leave the target of a projectile facing its own way. The turn affects just the drawing. The count and the two-hex footprint stay anchored.

The travel arc, speed, size and release timing are visual choices. We have no exact frame timings for the original. Chrome can move an existing stack between hexes with `moveBefore` while the stride keeps running. A shot adds flight time to the presentation of each strike. The saved action and damage stay unchanged. Choose a projectile in `app/heroes/presentation/projectile.js` when adding a shooter. The default is an arrow. Check both long shots and adjacent melee attacks, including retaliation, on both sides.

## Rampart

Use `node scripts/art/units/compile.mjs /path/to/sheets RAMPART` to rebuild all seven pairs from the external sheets. The compiler keeps their authored colours and crops the meadow backdrop from the packed Rampart landscape. It keeps existing Castle poses when the faction is selected. Run `npm run art -- check` after rebuilding.

The full figures and the portrait chart establish different poses. Both male archers sight along the arrow, one in profile and one turned towards the viewer. Keep the riders and mounts together in the Pegasus portraits. The Unicorn lowers its head while the War Unicorn rears. Check the army slots at their smallest size so the count leaves the faces visible. The movements use the game's existing walk, flight and shooting timings inferred from still references.

For the Rampart portrait sheets, keep pixels with source alpha of at least 226 out of 255 and clear the rest before resizing. This removes the pale background around the bows and hair while retaining bright highlights on the mounts and armour. Apply this cutoff only to these source portraits. The compiler shades the two outer rows of pixels along each silhouette after resizing. Check the packed portraits on a dark background.
