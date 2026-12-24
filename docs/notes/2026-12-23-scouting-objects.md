# Scouting objects (2026-12-23)

Roadmap 7.18, work order 78: map objects that uncover the fog of war, or bring it back. The fog's own rules are in `docs/notes/2026-10-25-fog-of-war.md`.

## The parts

- **7.18.1 Redwood Observatory and Pillar of Fire**: built, below.
- **7.18.2 Hut of the Magi and Eye of the Magi**: the hut reveals around every eye, and the view goes to each eye in turn. Built, below.
- **7.18.3 Cartographers**: a price, once per player, and a reveal by terrain instead of distance.
- **7.18.4 Cover of Darkness**, the map object and Necropolis's building: the first thing that covers explored tiles again.

# 7.18.1 Redwood Observatory and Pillar of Fire

Built.

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Redwood_Observatory`, `Pillar_of_Fire`, `Translation_Data/advevent.txt`, `Translation_Data/ObjNames.txt`) and an open-source engine's object config and source. The footprint is from the game's object table (homm3tools' copy).

- **The visit reveals every tile within 20 of the object** to the visiting hero's player (both sources). Land, water and rock alike (the engine's config).
- **The shape** is the one a hero's sight has: the distance rounded to a whole number, at most the radius (engine only). With 20, a tile 20 across and 4 up (20.4) is revealed and one 20 across and 5 up (20.6) is not.
- **The centre** is the entrance tile, where the hero stands (engine; the wiki says "around the observatory", which is that one tile).
- **Free, for any hero, on every visit** (the engine: no visit limit; the wiki names none). A second visit shows the message again.
- **The two differ only in name, message and picture.** The Pillar is the underground's version, but either works on both levels (wiki).
- **Footprint**, the same for both: `E`, only the entrance tile. The engine's own data agrees for the Observatory.
- **The status bar and popup** show only the name, "Redwood Observatory" or "Pillar of Fire", without "(Visited)" (engine).
- **The messages:**
  - `advevent` 98: "{Redwood Observatory}  From the top of the observatory, you are able to see distant lands."
  - `advevent` 99: "{Pillar of Fire}  You discover a tall gaslight tower.  You light it, which produces enough light to penetrate the subterranean darkness."

### Not confirmed

- Whether the original game uncovers the tiles before or after the message is closed. Neither source page says.

## What we decided

- **The objects are data**, `REDWOOD_OBSERVATORY` and `PILLAR_OF_FIRE` in `game/data/bonus-objects.json`, with a new field `"reveals": { "radius": 20 }`, `"visits": "always"` and `messages.gives`. As the other bonus objects do, the message leaves out the title in braces.
- **The tiles are uncovered at once**, so they are seen around the open message. Ours, see "Not confirmed".
- **No new event or saved fact.** The fog reads the visit already saved, `fact.mapObject.visited`, so a reload rebuilds it. Old saves have none of these objects and replay as before.
- **Computer heroes don't go to them**: they have no `rewards`, so `visitOffer` gives null, as for a Sanctuary. Counting them as something to go to would send a computer hero back on every turn; weighing them by what they would reveal is 8.4.
- **No line in the popup** on what they give.

## Left for later

- Tiles a Cover of Darkness hid are revealed too, until the next day (wiki): 7.18.4.
- The computer going to one to explore (8.4), on top of its weighing of what a tile reveals (8.4.8).
- Pictures (10.1), the visit sound (10.4).

## For the build

- **Fog rule**, `game/heroes/state/fog.js`: in `revealsOn` (line 69), `'fact.mapObject.visited': ({ entityId, player }, { scenario, definitions })`. Find the entity in the scenario, its definition with `visitableDefinition` (`game/heroes/visitable-objects/definitions.js`), and return `[{ player: player ?? DEFAULT_PLAYER, center: entity.tile, radius: reveals.radius }]`, or `[]` without `reveals`. The fact is also sent for town buildings, whose id is not in the scenario: `[]`. Check that the import makes no circle.
- **Fog view**, `app/modules/fog-view.module.js`: subscribe `revealExplored` to `APP_FACT_MAP_OBJECT_VISITED` and add it to `consumes`.
- **Minimap**, `app/heroes/modules/minimap-view.module.js`: the same event, handled as `APP_FACT_HERO_FREED` is (`renderExplored`, then `renderHeroes`: an enemy hero may have come into view); add to `consumes`.
- **Not touched**: `visitable-objects.module.js`, `visits.js`, `quests.js`, `interaction-outcomes.js`, `builders.js`, which the Seer's Hut quests (7.14.4) and the Abandoned Mine (7.19.1) may change.
- **Shared data files**: 7.14.4 changes `SEERS_HUT` in `bonus-objects.json`, so put the two entries away from it, beside `FAERIE_RING`. In `scenarios/scenario.json` put the entity away from the last seer's hut and the last mine.
- **The field** goes in the table of `docs/notes/2026-10-29-visitable-objects.md`, beside `sanctuary`.
- **Demo map**: a Redwood Observatory at (17, 15), free in `scripts/demo-map.mjs`, east of Valeska's start at (10, 13); the way past it stays open along x = 16. It should reveal Elfwind (24, 22). Clear of the Altar (9, 13) in PR #370, the Abandoned Mine (21, 19) in PR #374 and the new huts (9, 15) and (10, 17) of 7.14.4. Not walked in the app yet.
- **Refactor**: none worth it. The fog view and the minimap each list the facts that reveal tiles; one more line in each is less than a shared list would cost.
- **Tests**: new `tests/behavior/behavior.scouting-objects.test.js`, with a definition of its own (a radius other than 20 and other than a hero's 5), `aBonusObject()`, `aScenario().withFogOfWar(true)`, `isTileExplored` from `adventure-map.utils.js`, `closeInteractionModal` from `adventure-panels.utils.js`, a memory event log for the reload as in `behavior.fog-of-war.test.js`. The minimap's go in the `fog of war` block of `behavior.minimap.test.js` (line 463).

## Scenarios

`tests/behavior/behavior.scouting-objects.test.js`
- a visit reveals the tiles within the object's radius and none beyond it
- the tiles are revealed while the visit's message is still open
- the revealed tiles are still explored after a reload

`tests/behavior/behavior.minimap.test.js`, fog of war
- a town on the tiles an object reveals gets its marker
- another player's hero on the tiles an object reveals gets a marker

Already covered, so no new test: the message and name of a bonus object, scenarios without fog, explored tiles staying explored and showing what is on them, and a computer hero leaving alone an object that gives nothing (`behavior.computer-turns.test.js:711`). That another player's visit reveals nothing to the player can't be tested yet, as computer heroes don't visit these objects.

# 7.18.2 Hut of the Magi and Eye of the Magi

Built.

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Hut_of_the_Magi`, `Eye_of_the_Magi`, `Translation_Data/advevent.txt`, `Translation_Data/ObjNames.txt`) and an open-source engine's object config and source. The footprints are from the game's object table (homm3tools' copy).

- **A visit to a hut reveals the tiles within 10 of every Eye of the Magi on the map** to the visiting hero's player (both sources), in the shape a hero's sight has (engine only). The hut reveals nothing around itself.
- **Free, for any hero, on every visit** (engine: no visit limit; the wiki names none).
- **The eyes are shown in turn** (engine only): once the message is closed, the view goes to the first eye for 2 seconds, then to the next, and at the end back to the hero. The player's input is ignored meanwhile. Every visit shows them again, also when nothing new is revealed.
- **With no eye on the map** the hut only shows its message (engine).
- **An eye gives nothing** (both). The hero visits it from the tile beside it (engine only).
- **The status bar and popup** show only the name, "Hut of the Magi" or "Eye of the Magi" (engine).
- **Footprints**: the hut `E.`, its right tile can be walked on, so it blocks only its entrance; the eye `E`.
- **The messages**, both without a title:
  - `advevent` 61, the hut: "You enter a rickety hut and talk to the magician who lives there.  He tells you of places near and far which may aid you in your journeys."
  - `advevent` 48, the eye: "This strange eye turns and studies you as you approach.  After a few moments, it returns to its slow scan of the area.  You can't help but feel like someone, or something, is using this eye to spy from another location."

### Not confirmed

- That the original game shows each eye in turn, for how long, in which order, and whether a click cuts it short: one source only, and a web search found nothing more.

## What we decided

- **Data**: `HUT_OF_THE_MAGI` with `"visits": "always"`, `"reveals": { "radius": 10, "around": "EYE_OF_THE_MAGI" }` and `messages.gives`; `EYE_OF_THE_MAGI` with `"visits": "always"`, `"standsBeside": true` and `messages.gives`, as the Sign has. `around` is new: the type of the objects the tiles are revealed around, in place of the object itself.
- **The tiles are uncovered at once**, behind the open message, as in 7.18.1. The engine uncovers each eye's as the view reaches it; the player sees the eye's surroundings uncovered either way. Ours.
- **The eyes are shown in the scenario's order**, 2 seconds each, and nothing cuts it short.
- **Not saved**: showing the eyes is only for the screen. A reload while they are shown starts on the hero, with the tiles explored.
- **Computer heroes don't go to them**, as for 7.18.1: no `rewards`, so `visitOffer` gives null.

## For the build

- **Fog rule**, `game/heroes/state/fog.js`, `revealsOn['fact.mapObject.visited']` (line 90): with `reveals.around`, one sight per scenario entity of that type; else the object's own tile. A small function gives the centres, shared with the view below through a query.
- **New view module** `app/heroes/modules/revealed-places-view.module.js`, registered in `app/heroes/content.js`:
  - On `APP_FACT_MAP_OBJECT_VISITED` by the viewing player's hero at an object with `reveals.around`, keep the places to show and the hero's tile. On `APP_UI_INTERACTION_MODAL_CLOSED`, show them.
  - Saved facts are replayed on load through the same bus, so `APP_UI_RESTORE_COMPLETED` must drop what is kept; otherwise the first message closed after a reload would show the eyes.
  - Each place: `APP_COMMAND_CAMERA_CENTER_ON_TILE`, then a `setTimeout` of 2000 ms; last, the hero's tile. Clear the timer on dispose.
  - Emit `APP_UI_ADVENTURE_MAP_COVERED` / `UNCOVERED` around it, which already stops map clicks, edge scrolling and arrow keys (`selection.module.js:346`, `camera.module.js:239`).
- **The sidebar and keys** (End Turn, the hero list): `app/modules/turn-input-lock.module.js` stops every input during another player's turn. Two new events, `ui.revealedPlaces.showing` and `ui.revealedPlaces.shown`, make it do the same here.
- **Minimap and fog view**: nothing to change; both already redraw on the visit's fact since 7.18.1, and the minimap's frame follows the camera.
- **Not touched**: `visitable-objects.module.js`, `quests.js` and `visits.js` (7.14.5a), `interaction-outcomes.js`, `battle-defenders.js` and the map presentation (7.17.1).
- **Shared data files**: in `bonus-objects.json` put both entries right after `PILLAR_OF_FIRE`; in `scenarios/scenario.json` right after `redwood-observatory-1`, away from the seer's huts.
- **Demo map**: a hut at (11, 20), 7 steps from Valeska, its walkable right tile on (12, 20); eyes at (45, 45) and (58, 33), outside what the Redwood Observatory at (17, 15) reveals. The tiles are free and cut nothing off, by a search of the map's tiles that also counted the spots planned in 7.14.5a, 7.16.10a and 7.17.1. Walked in the app: the hut starts under the fog, so Valeska walks to (11, 17) first.
- **`docs/notes/2026-10-29-visitable-objects.md`**: `around` in the `reveals` row.
- **Refactor**: none worth it.
- **Tests**: `behavior.scouting-objects.test.js`, with its own definitions (a hut and an eye with a radius other than 10 and other than a hero's 5). `getMapViewCentreTile` and `panCamera` from `adventure-map.utils.js`, `viewportSize` as in `behavior.camera.test.js`, a map wide enough that no eye is near an edge, `waitMs` for the 2 seconds.

## Scenarios

`tests/behavior/behavior.scouting-objects.test.js`

an object that reveals the map around others (the Hut of the Magi)
- a visit reveals the tiles within the radius of every eye on the map and none beyond it
- a visit reveals nothing more around the hut itself
- the tiles around the eyes are still explored after a reload

showing the eyes
- the view stays on the hero while the message is open
- once the message is closed the view goes to each eye in turn
- after the last eye the view goes back to the hero
- the map doesn't scroll while the eyes are shown
- End Turn does nothing while the eyes are shown
- the hero can walk on once the view is back
- a second visit shows the eyes again
- with no eye on the map the view stays on the hero once the message is closed
- after a reload, closing another message doesn't show the eyes

Already covered, so no new test: stopping beside an object that stays on the map and reading its message again (the Sign, `behavior.bonus-objects.test.js`), names, the minimap uncovering what an object reveals (`behavior.minimap.test.js`), and a computer hero leaving alone an object that gives nothing (`behavior.computer-turns.test.js`).

# Looked up for the later parts

From the same sources, to be checked again when each part is planned.

- **Cartographers**: 1000 gold; 10000 is an expansion's price, which the wiki page's quoted messages use. The land one reveals everything but water and the underground, and not rock (engine only); the sea one all water. Once a player has bought one, every Cartographer of that kind says 24 (engine only). `advevent` 24 (already bought), 25 (sea), 26 (land), 27 (underground), 28 (too little gold). Footprint `E#`, one blocked tile right of the entrance. The existing `oncePerPlayer` limit goes by a Keymaster's Tent's `key`, and a visit is saved even when the player says No, so this needs a limit of its own.
- **Cover of Darkness**: hides 20 tiles from the players not allied with the visitor, on a visit; Necropolis's building does it around the town at the start of each of its owner's turns. `advevent` 31: "{Cover of Darkness}  You touch the Cover of Darkness, and the land around you is covered in a haze which only your eyes can penetrate." Footprint `E#`. A Lookout Tower partly cancels it for its owner. Not yet clear: what the other players' heroes standing in it still see.
