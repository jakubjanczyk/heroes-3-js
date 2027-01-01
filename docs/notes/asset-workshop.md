# Making art for the game

Use `npm run art` from the repository root. Start with Node 22 and `npm ci`. The built-in object drafts work with Node alone. Install ImageMagick 7 (`magick -version`) for creature sheets, PNG imports and drawings that need colour reduction. The compiler runs offline. The browser receives the same compressed gradient instructions as the rest of the artwork. No model, source sheet, image server or new browser library is required.

## Try it in two minutes

```sh
npm run art -- init FIRE ../art
npm run art -- preview FIRE ../art/FIRE.json
npm run dev:static
```

Open the printed gallery link in Chrome. The first command gives you a working campfire in editable text and a drawing brief. Change the colour for `o` from `f75a0a` to `ff9238`, run preview again in another terminal and compare the two links. Each preview has a fresh directory under ignored `dist/art-*`. The playable copy uses the music files served from the project root. Only the copy gets the draft. If the server is already running, reuse it.

## Make another creature

```sh
npm run art -- init ORC ../art
# Fill the nine drawings in ../art/ORC.json.
npm run art -- preview ORC ../art/ORC.json
# After reviewing the gallery and the game copy
npm run art -- build ORC ../art/ORC.json
npm run art -- check
```

The brief takes the name, faction, tier, abilities and upgrade relationship from game data. For a new catalogue entry, ranged units use shoot, flyers use fly and the remainder use walk. A two-hex creature can have any of these motions. Only the existing Cavalier and Champion use the horse rig. Review unusual anatomy and set the scale in `game/ui/creature-art.css` when needed. The default stature is 1. Changing gameplay data, spawning a stack and adding a faction are separate tasks.

Use an existing monster ID from `game/data/monsters.json`. Build registers new art in the presentation catalogue, updates the shared packs and creates the individual motion pack where needed. Check shows whether the installed roster, motion files, Castle layers and prop dimensions agree and runs the WebAssembly renderer. It cannot judge the drawings. Review file sizes and keep the original authoring files outside the website for future edits.

## Replace one building or object

```sh
npm run art -- init TAVERN ../art
# Draw the whole building in ../art/TAVERN.json.
npm run art -- preview TAVERN ../art/TAVERN.json
```

The preview shows the individual drawing, two thumbnail sizes and the assembled Castle. Click buildings, change the selection and switch off neighbours to inspect the footprint. The building command edits just one registered layer. A base dwelling and its upgrade can have independent sources. Use the same command with `build` after review.

For objects, choose `MINE`, `MILL`, `SAILS`, `MAP_LIGHTHOUSE`, `LEAN_TO`, `PANDORAS_BOX`, `SWAN_POND`, `FIRE` or `COURT`. The shared HUD shortcuts use `HALL_1` through `HALL_4` and `FORT_1` through `FORT_3`. Each is a 48 × 48 drawing in `art-source/objects/town-icons.mjs`. Hero portraits are `PORTRAIT_LORD_HAART` and `PORTRAIT_VALESKA`, described [below](#hero-portraits). The tools in `scripts/art/` read the courtyard from `art-source/castle/courtyard.mjs` and the map objects from `art-source/objects/` when creating a draft. Keep your edited JSON for later revisions. The courtyard appears behind the recruitment and detail figures. New types of map objects need a selector, a placement rule and registration in the game. New town plots need coordinates and gameplay definitions. The workshop covers existing slots.

### Grass terrain

The four strips (`GRASS_1` through `GRASS_4`), six shaded ridges (`GRASS_RIDGE_A` through `GRASS_RIDGE_F`) and twelve marks in `GRASS_WEAR` use the same prop compiler, units pack and WebAssembly renderer as map objects. Edit [grass.mjs](../../art-source/terrain/grass.mjs) and start in a fresh draft directory to regenerate the set.

```sh
for id in GRASS_1 GRASS_2 GRASS_3 GRASS_4 GRASS_RIDGE_A GRASS_RIDGE_B GRASS_RIDGE_C GRASS_RIDGE_D GRASS_RIDGE_E GRASS_RIDGE_F GRASS_WEAR; do
  npm run art -- init "$id" ../grass-drafts
  npm run art -- build "$id" "../grass-drafts/$id.json"
done
npm run art -- check
```

Use `preview` in place of `build` to see one draft alongside the installed strips in the gallery. Each strip fills a 32-pixel map row. Keep its left and right edges opaque so every scanline repeats at the same width. Each worn patch, tuft or pebble cluster occupies a 24 × 16 cell. The map picks a cell and its position from map coordinates so both stay fixed as the camera moves.

### Hero portraits

Each portrait is an opaque 272 × 300 drawing in `art-source/portraits/`, in the proportions of the hero screen's 58 × 64 frame. Both are cut and repainted from the project's own creature busts and town landscapes, then cleaned of speckle and enlarged to twice the busts' resolution with smooth edges. The hero box shows a portrait about 90 pixels wide, so on a phone or another sharp screen a smaller drawing shows its pixels; check new ones at a device scale of 2 and 3. Shaded 3D models reduced to pixels were tried first and looked like plastic beside the creatures, so start from painted material. The same drawing fills every frame that shows the hero. Square frames and the wide ones in the hero lists crop it around a point 42% from the top, so keep the eyes, nose and mouth between 25% and 60% of the height. Check the hero list at 48 × 32 first.

A hero without a drawing keeps the initial of the name. To add one:

1. Draw `art-source/portraits/<name>.mjs` and add it to `index.mjs` there as `PORTRAIT_<ID>`.
2. Add its selector, which goes by the hero's name, to `app/heroes/gradients/unit-gradients.js`.
3. Run `init`, `preview` and `build` with that ID, then `check`. The checks expect every listed portrait in the pack, so build new portraits one at a time.

| Portrait | Reference checked | Kept | Ours |
| --- | --- | --- | --- |
| Lord Haart | [large](https://heroes.thelazy.net/index.php/File:Hero_Lord_Haart.png) and [small](https://heroes.thelazy.net/index.php/File:Hero_Lord_Haart_small.png) | fair-haired knight with blue eyes | curls, beard, no headband, mail collar, mountain sky; face from the Angel, mail from the Pikeman |
| Valeska | [large](https://heroes.thelazy.net/index.php/File:Hero_Valeska.png) and [small](https://heroes.thelazy.net/index.php/File:Hero_Valeska_small.png) | stern markswoman with arrows at her shoulder | bare head, auburn hair with a plaited crown, open collar, rocky valley; face from the Archangel, tunic and quiver from the Archer |

The older full rebuild commands read their own source directories and the original prop patterns. Reapply individual overrides after a full rebuild. For the underlying formats see [creature art](creature-art.md) and [Castle lighting](2026-12-13-castle-renderer.md).

## Style guide

### Original game references

Start by inspecting the user's supplied material and approved project art. Capture the current game at the intended size. For an existing design, look up missing references by title, faction, exact variant and view. Inspect what is actually visible. Exclude fan art, remakes and modded replacements when identifying the original variant.

Ask the user for missing key views together if reliable sources are unavailable. For example, “Could you share the upgraded town panorama and the isolated building card? The ridge hides the foundation.” For a creature request a full figure, a close army portrait and, if motion matters, a short clip. Reuse material already supplied. Continue independent work and flag any assumptions.

| Asset | Views to check | Details to record |
| --- | --- | --- |
| Creature | Adventure map, army portrait, recruitment, details and combat | Height against a neighbouring stack, portrait crop, equipment, dominant colours and stance. Watch movement, attack and recovery in motion. |
| Building | Town panorama and isolated construction or information view at each relevant level | Ground line, relative size, roof shape, neighbouring structures, what changes on upgrade and what is hidden in town |
| Map object | Map with nearby terrain and a hero or other landmark | Tile footprint, anchor, flag clearance, moving parts and their timing |

Record one line per view in the draft brief. Include the source URL or supplied filename, video timestamp when applicable, two or three identifying features and any uncertainty. Mark missing views **unverified**. For a new design with no original counterpart, identify the closest comparable asset and label it as an analogy.

Use these observations to guide an independent design. Keep the references out of the compiler and the game. Compare the preview side by side at the same gameplay scale, correct visible discrepancies and document what still differs. The workshop checks validate drawing data only.

### Shape and scale

Draw original, sharply shaded 2D pixel art. Use the project gallery to check consistency with neighbouring assets. Start with a flat silhouette at its smallest display size. A viewer should identify the creature or building before seeing its trim.

### Town composition

Use a 1000 × 468 plan. Record centre X, ground Y, width, height, draw order and visible stages for each site. Identify landmarks by function, reserve open sky and leave routes between gates, water, paths and stalls. Give a new town its own architecture, terrain and skyline. Match the camera elevation and light direction of its landscape.

1. Inspect bare terrain and the smallest settlement. Make sure a road or river still makes sense when an adjacent upgrade is absent.
2. Fit the largest silhouettes first. Check each structure against its neighbours. A training enclosure should share the ground plane and access road of the stables. Fit a waterwheel beside the water. Land the lowest masonry on the ridge, then add a narrow contact shadow.
3. Assemble the full town back to front. Inspect roof edges, doors, flags, bridges and foundations. Check base and upgrade alone, with neighbours, and in the smallest information card. Tap the visible part of each important structure at phone width. Test a mouse at desktop width.
4. Save the editable layout with its gradient pack. Keep raw artwork offline. Record compressed size, time to first painted town and repeat opening on the same device and viewport. Check both the full town and the portrait crop in a mixed army.

### Drawing in text

Each character in a row represents one colour. A space is transparent. Preserve leading spaces. Short rows have transparent ends. Use a single character per palette key and six hexadecimal digits per colour. A tiny example of a metal spear tip follows.

```json
{
  "palette": { "k": "232332", "s": "515364", "h": "fffcf4", "w": "89503c" },
  "rows": ["  h", " sh", "kshh", " ks", "  w", "  w"]
}
```

For a creature, put each array of row strings under its named key inside `frames` and share the palette. Each pose has at most 112 columns and 112 rows. Draw on the same scale throughout. The compiler crops the figures, aligns the feet and adds the gutter. For a building or prop, use `rows` on the exact width and height in the brief, starting at the upper left. Unused rows at the bottom stay transparent. Put the foundation on the ground line.

### Light, colour and materials

* Light the upper right. Use a cool, dark contact edge under a roof, arm or beak. Save the brightest marks for a blade, eye, roof edge or a fold facing the light. Leave large shapes quiet.
* Use a few connected colour clusters. Start with shadow, midtone and light for each material. Break a long edge with a deliberate one-pixel step. Avoid noise on every pixel, thick black outlines, large glows, smooth plastic bevels and blurry halos.
* For Castle steel use `232332 → 515364 → 999ba1 → fffcf4`. For blue cloth use `101647 → 172b87 → 334da1 → 98b2f3`. For brass use `3e2914 → 88602d → c6a251 → ffedb5`. Give leather broad warm patches and metal short bright edges. The creature compiler applies a final material and lighting pass. Check the browser colours.
* Pick one defining detail for an upgrade, such as a longer blade, a wing crest or a second roof tier. Keep the underlying body size and faction colours recognisable. Compare base and upgrade side by side.

### Creature poses

| First column | Second column | Third column |
| --- | --- | --- |
| portrait, close head and shoulders | ready, facing right | idle, small shift of weight |
| raised, stride or wings up | pass, weight transfers or glide | down, opposite stride or wings down |
| attack, strongest reach | recoil, absorb a hit | fallen, low and grounded |

Start with ready and check it on the 40 × 48 map drawing. Keep the head, weapon and feet apart enough to read. Reuse its body proportions in the remaining poses. Keep the shoulder attached to the wing root, the hand closed around the weapon and the hips over a supporting foot. For a horse, follow the order of hoof contacts. Avoid shifting the whole rider to suggest a gallop.

Make a separate portrait with a legible eye line, expression and signature equipment. Frame the head and shoulders for the army slot. Compare it with the ready pose before filling the rest of the sheet. Use identical lighting and materials across variants. In a flight cycle, compare the shoulder on raised, pass and down frames. Low wing tips can move the entire torso when frames are aligned by their bottom edge. Correct the pose or padding at source, keeping the flight path level and the wing beats distinct.

Check the army portrait without scenery, the hero panel, town growth, Fort, recruitment, details and combat. Pause and inspect each pose, then watch a complete loop. Check both combat directions, the baseline against neighbouring stacks and reduced motion. Griffin and Royal Griffin have separately articulated map wings in `game/ui/griffin-map.css`. Updating their creature poses leaves those map layers intact.

### Buildings and map objects

Finish every wall, corner and foundation, including parts hidden by other plots. Town placement controls overlap. Do not cut away a neighbour-shaped hole. Match rock colour and slope to the ridge, land a statue on a complete plinth and anchor stairs and columns. Keep the bay and open sky readable between roofs. Give each banner its own pole, folds and contact shadow, with the same simple heraldic symbol. Keep the windmill hub aligned with its sails and leave space above the gold mine for the ownership flag.

### Optional offline sheets

Use an original transparent PNG as an offline input for a creature or a Castle layer. A creature sheet has three rows and three columns, each dimension 192–4096 pixels. Keep each pose close to the centre of its cell and leave transparent margins. The compiler looks for two clear rows near each horizontal third, then two clear columns near each vertical third within each row. Overlapping silhouettes need to be separated before compiling. Inspect each wing tip, weapon and hoof after cropping.

For a building use one complete cutout. Review the plot aspect ratio before fitting. The regular Castle compiler applies the existing treatment. For finished painted art compare the following in separate previews.

```sh
npm run art -- preview CAPITOL ../art/CAPITOL.png
npm run art -- preview CAPITOL ../art/CAPITOL.png --detailed
npm run art -- preview ARCHANGEL ../art/ARCHANGEL.png --detailed
```

With `--detailed`, building cutouts retain graduated opacity and 1.35 times the drawing resolution inside the original plot. Terrain and vista stay at native dimensions. Supply finished daylight colours. The renderer handles sunset and winter. For creatures the option preserves the source palette through resizing and skips Castle-specific recolouring. Creatures from other factions use their own palette by default. Check highlight clipping on white coats, depth in dark wings and the final quantized colours at actual size.

Reuse the chosen flag with `build`. Check the size change printed for each pack. The workshop rejects identical raised, pass and down drawings and checks all three Castle lighting modes. Visual review still matters for anatomy, timing, clipping, obscured paths and palette. Keep the offline inputs outside the website.
