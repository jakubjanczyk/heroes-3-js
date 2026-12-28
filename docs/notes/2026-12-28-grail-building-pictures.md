# The Grail buildings' pictures (planned 2026-12-28, postponed)

**Waiting for the towns' visuals.** They are worked on separately, and the Grail buildings are to be drawn once they are in, to match them. Until then every town keeps the plain block. The plan below was made for today's town art and was not approved: check its sizes, places, files and scenarios against the new visuals first.

Roadmap 7.11.3c, moved to 10.1 (work order 57). Each town's Grail building drawn on its town picture, in place of the plain block it has had since 7.11.3a. The building's rules are in `2026-12-26-grail.md`; this has a note of its own because other parts are writing in that one now.

Art only: no rule, text, number, event, saved fact or data file changes.

## Parts

The plan was the eight towns but Castle in one PR, and Castle's Colossus after its new art: PRs 326 and 337 both rewrite `castle-town-art.js`, and neither draws the Colossus. Until then Castle keeps the plain block.

## What they look like

Checked against the Heroes 3 wiki's own pictures of each building (the `Grail` page, `File:Grail <Town> <Building>.gif`, a 150x70 cut of each town's picture). The places and drawing order were compared with an open-source engine's town data: every `picture.GRAIL` in `game/data/towns.json` already matches it.

| Town | Building | What it is | Place (x, y, z) |
|---|---|---|---|
| Rampart | Spirit Guardian | a tall totem pole of carved, pale wooden faces, one on another, with spread wings at the top and roots at its foot | 0, 54, -3 |
| Tower | Skyship | a wooden ship with small towers on its deck, hanging in the sky under two balloons striped blue and white | 237, 14, -2 |
| Inferno | Deity of Fire | a horned giant of glowing red and yellow fire, seen from the waist up, both arms raised, a pentagram in a circle at its waist | 24, 10, -1 |
| Necropolis | Soul Prison | a slim grey obelisk on a low, rough base, with a pale golden pyramid, point down, over its tip | 410, 88, 0 |
| Dungeon | Guardian of Earth | a giant of brown rock growing out of the cave's wall, head, chest and spread arms, with glowing orange cracks | 562, 24, 1 |
| Stronghold | Warlords' Monument | a huge sword standing point up, with a torn red banner hanging from each side of its guard | 321, 105, 3 |
| Fortress | Carnivorous Plant | a red flower with a toothed mouth on a round, spotted yellow-brown bulb, its roots spread over the water | 468, 260, 5 |
| Conflux | Aurora Borealis | bands of pale yellow, pink and blue light hanging in the sky | 307, 2, 0 |

Not confirmed: how big each one is on the game's picture. The sizes below are ours, chosen to fit our own drawings. The user's screenshot of Necropolis (`2026-11-24-town-factions.md`, 6.5.14b) also shows the obelisk with its golden pyramid.

## Proposed

- **Our own drawings** in SVG, as every other building's, in each town's colours. The game's pictures only say what to draw.
- **No animation** (the flames, the ship's bobbing, the aurora's shimmer): 10.3.
- **Only the drawn shape** takes the mouse, as for every building. For the Aurora Borealis that is its bands of light.
- **No other building may be hidden** by the Grail building: some of it must still show, to point at and click.

## Building it

- **Art**: a function per building and a `GRAIL` entry in `BUILDING_ART` of the eight files in `app/heroes/presentation/`: `rampart-town-art.js:416`, `tower-town-art.js:297`, `inferno-town-art.js:309`, `necropolis-town-art.js:284`, `dungeon-town-art.js:258`, `stronghold-town-art.js:278`, `fortress-town-art.js:284`, `conflux-town-art.js:234`. `renderBuilding` (`app/heroes/modules/town-screen-view.module.js`) already draws `art.buildings[buildingId]`, else the plain block; nothing there changes.
- **Room for each**, from the building's own place (0, 0), tried as filled boxes over towns with every building standing:

| Town | Box (x, y, width, height) | Around it |
|---|---|---|
| Rampart | 8, 0, 56, 108 | its foot goes behind the Dwarf Cottage |
| Tower | 0, 0, 64, 96 | sky left of the castle's first spire |
| Inferno | 0, 0, 190, 140 | the sky left of the castle, over the sun; the waist ends behind the Capitol |
| Necropolis | 2, 0, 26, 116 | in front of the Mage Guild, a third of which it covers at level 5: keep the obelisk slim |
| Dungeon | 0, 0, 124, 150 | in front of the Dragon Cave, a third of which it covers: leave the dragon's eyes and the lamps on the right free |
| Stronghold | 0, 0, 78, 130 | the gap between two towers; a corner of the Hall of Valhalla's cliff is behind it |
| Fortress | 0, 0, 104, 82 | the water left of the Hydra Pond |
| Conflux | 0, 0, 290, 96 | the sky between the Mage Guild and the Altar of Air |

With these boxes every other building still had some of itself showing.

- **Refactor first** (small, its own commit): `ellipse` is copied, word for word, in all eight files. Move it to `town-art-shapes.js`. The drawings must come out the same: compare the SVG text of every building and backdrop before and after.
- **Tests**: `tests/browser/town.spec.js`. A town of each type with every building of its `picture` in `game/data/towns.json` (`aTown().withType(...).withBuildings(...)`), opened as the test there does. `document.elementFromPoint`, as `adventureButtonsNotFullyVisible` in `adventure-map.spec.js` uses it, finds which buildings show nowhere. No jsdom test: `behavior.town-grail.test.js` already checks that the building stands on the picture, and jsdom can't see a drawing.
- **Screenshots**: the eight towns with their Grail building, on desktop and phone, each next to the wiki's picture when checking them. The scenario for `scripts/screenshot.mjs` gives the demo map's towns to red with every building.
- **Other branches** (2026-12-28): 7.11.4a (`claude/practical-bohr-qvdm4g`) changes `towns.json` and the Necromancy and town defence rules, PR 430 the tavern's rumours, PR 431 the boats, PR 427 the saves. None touches the eight art files, nor do 326 and 337. 7.11.4a edits the line after this part's in the roadmap, so the second to merge may have that one to put right.

## Scenarios

`tests/browser/town.spec.js`

- given a town with every building, its Grail building too, when the player looks at its picture then no building is hidden behind the others (Rampart, Tower, Inferno, Necropolis, Dungeon, Stronghold, Fortress, Conflux)

It passes with today's plain block too, so it is checked by breaking it: a drawing made big enough to cover a neighbour must turn it red.

## Left for later

- The Colossus; animation (10.3); real sprites (10.1); a click showing the building's description (69c).
