# Making art for the game

Use `npm run art` from the repository root. Start with Node 22 and `npm ci`. Compiling a drawing also needs ImageMagick 7 (`magick -version`). The compiler runs offline. The browser receives the same compressed gradient instructions as the rest of the artwork. No model, source sheet, image server or new browser library is required.

## Try it in two minutes

```sh
npm run art -- init FIRE ../art
npm run art -- preview FIRE ../art/FIRE.json
npm run dev:static
```

Open the printed gallery link in Chrome. The first command gives you a working campfire in editable text and a drawing brief. Change the colour for `o` from `f75a0a` to `ff9238`, run preview again in another terminal and compare the two links. Each preview has a fresh directory under ignored `dist/art-*`. It contains a playable copy without music. Only the copy gets the draft. If the server is already running, reuse it.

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

For objects, choose `MINE`, `MILL`, `SAILS`, `FIRE` or `COURT`. Init starts from the original text patterns under `scripts/castle/units`. Keep your edited JSON for later revisions. The courtyard appears behind the recruitment and detail figures. New types of map objects need a selector, a placement rule and registration in the game. New town plots need coordinates and gameplay definitions. The workshop covers existing slots.

The older full rebuild commands read their own source directories and the original prop patterns. Reapply individual overrides after a full rebuild. For the underlying formats see [creature art](creature-art.md) and [Castle lighting](2026-12-13-castle-renderer.md).

## Style guide

### Original game references

Before drawing or revising an asset, find and visually inspect the same asset in the original Heroes of Might and Magic III. Start with any original game screenshots the user provided. For missing views, search by game title, faction, exact asset name, upgrade level and view. Open the screenshot or gameplay footage and check the variant. Exclude fan art, remakes and modded replacements. For example, distinguish the Stronghold Orc from the Orc Chieftain.

| Asset | Views to check | Details to record |
| --- | --- | --- |
| Creature | Adventure map, army portrait, recruitment, details and combat | Height against a neighbouring stack, portrait crop, equipment, dominant colours and stance. Watch movement, attack and recovery in motion. |
| Building | Town panorama and isolated construction or information view at each relevant level | Ground line, relative size, roof shape, neighbouring structures, what changes on upgrade and what is hidden in town |
| Map object | Map with nearby terrain and a hero or other landmark | Tile footprint, anchor, flag clearance, moving parts and their timing |

Record one line per view in the draft brief. Include the source URL or supplied filename, video timestamp when applicable, two or three identifying features and any uncertainty. Mark missing views **unverified**. For a new design with no original counterpart, identify the closest comparable asset and label it as an analogy.

Use these observations to guide an independent design. Keep the references out of the compiler and the game. Compare the preview side by side at the same gameplay scale, correct visible discrepancies and document what still differs. The workshop checks validate drawing data only.

### Shape and scale

Draw original, sharply shaded 2D pixel art. Use the project gallery to check consistency with neighbouring assets. Start with a flat silhouette at its smallest display size. A viewer should identify the creature or building before seeing its trim.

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

Check the army portrait without scenery, the hero panel, town growth, Fort, recruitment, details and combat. Pause and inspect each pose, then watch a complete loop. Check both combat directions, the baseline against neighbouring stacks and reduced motion. Griffin and Royal Griffin have separately articulated map wings in `game/ui/griffin-map.css`. Updating their creature poses leaves those map layers intact.

### Buildings and map objects

Finish every wall, corner and foundation, including parts hidden by other plots. Town placement controls overlap. Do not cut away a neighbour-shaped hole. Match rock colour and slope to the ridge, land a statue on a complete plinth and anchor stairs and columns. Keep the bay and open sky readable between roofs. Give each banner its own pole, folds and contact shadow, with the same simple heraldic symbol. Keep the windmill hub aligned with its sails and leave space above the gold mine for the ownership flag.

### Optional offline sheets

The same preview and build commands accept an original transparent PNG as an offline input for a creature or Castle layer. For a creature use a square 192–4096 pixels across with the nine poses in the table above, each centred in one equal cell with a clear transparent margin. The building input is one complete, unoccluded cutout. The compiler trims the cutout and fits the plot. Keep these sources outside the site. No source image is shipped.
