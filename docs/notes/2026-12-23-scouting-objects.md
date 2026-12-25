# Scouting objects (2026-12-23)

Roadmap 7.18, work order 78: map objects that uncover the fog of war, or bring it back. The fog's own rules are in `docs/notes/2026-10-25-fog-of-war.md`.

## The parts

- **7.18.1 Redwood Observatory and Pillar of Fire**: built, below.
- **7.18.2 Hut of the Magi and Eye of the Magi**: the hut reveals around every eye, and the view goes to each eye in turn. Built, below.
- **7.18.3 Cartographer** on land: a price, once per player, and a reveal by terrain instead of distance. Built, below. The sea's comes with boats (7.10), the underground's with the underground level (7.21).
- **7.18.4 Cover of Darkness**, the map object and Necropolis's building: the first thing that covers explored tiles again. Planned, below.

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

# 7.18.3 Cartographer (land)

Built. The demo map has one at (23, 18).

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Cartographer`, `Translation_Data/advevent.txt`, `Translation_Data/ObjNames.txt`) and an open-source engine's object config and source. The footprint is from the game's object table (homm3tools' copy).

- **It sells a map for 1000 gold**, with a yes/no question first (both). The page's 10000 gold, also in the messages it quotes, is an expansion's price; the text file has 1000.
- **The map reveals all the land**, however far, to the hero's player: every tile but water and subterranean ground (both sources). Lava counts as land (engine).
- **Once per player** (engine only): once a player has bought one, every land Cartographer turns all of that player's heroes away with message 24. Saying No, or not having the gold, doesn't count as buying, so it asks again next time.
- **The order** (engine): already bought, then too little gold, then the question. Nothing is shown after Yes, and the question has no picture of the map.
- **The status bar and popup** (engine): "Cartographer", with "(Visited)" once the player has bought a map of that kind and "(Not visited)" until then. No line on what it gives.
- **Footprint**: `E#`, one blocked tile right of the entrance, the same for all three kinds.
- **The messages**, without a title:
  - `advevent` 26, the offer: "You find a cartographer who sells maps of the land for 1000 gold.  Would you like to buy a map?"
  - `advevent` 28, too little gold: "My maps cost 1000 gold, which you don't seem to have.  Please stop wasting my time."
  - `advevent` 24, already bought: "You've already seen all my maps laddy, now run along."

### Sources that disagree, or only one

- **Rock**: the wiki's "all tiles, except water and subterranean" would include it; the engine leaves it out. The demo map has none.
- **Once per player and for every Cartographer of the kind**: the engine only. The wiki doesn't say, and a web search found nothing more. mightandmagic.fandom.com can't be reached from the session.
- **Quote marks**: the wiki's page has one before message 28 and one after 24, its copy of the text file has none. We follow the text file.

## What we decided

- **Rock stays covered**, as the engine has it.
- **Bought once, every land Cartographer is sold out for that player**, as the engine has it.
- **The land is uncovered at once on Yes**, with no message after it.
- **Data**: `CARTOGRAPHER` in `bonus-objects.json`: `"footprint": [{ "x": 1, "y": 0 }]`, `"visits": "oncePerPlayerOfKind"`, `"cost": { "GOLD_PILE": 1000 }`, `"asksFirst": true`, `"reveals": { "terrain": "land" }` and the messages `offer`, `tooPoor`, `visited`. The sea and underground ones will need only another `terrain`.
- **A new saved fact**, `fact.map.revealed` `{ heroId, player, entityId, terrain }`. `terrain` is `land`; the sea's map will save `water`. `fact.mapObject.visited` can't stand for it: it is saved before the player answers.
- **Computer heroes don't go to it**, as for 7.18.1 and 7.18.2: it has no `rewards`, so `visitOffer` gives null. Buying a map to explore is 8.4.

## How it's built

- **Visit limit** `oncePerPlayerOfKind` (`game/heroes/visitable-objects/visits.js`): used up once the hero's player has bought a map from any object of that type. It also gives the "(Visited)" text.
- **Saying Yes** goes through `resolveAcceptedOffer` with no gains and the terrain sold (`soldMap`), and `visitable-objects.module.js` emits `fact.map.revealed` after taking the gold.
- **State**: `visitableObjectsSlice` keeps the players each object sold its map to (`mapSoldTo`); `hasBoughtMapFromKind` asks about all objects of a type.
- **Fog**: a sight in `game/state/fog.js` is a centre and a radius, or `includes`, a check of each tile of the whole map. `game/heroes/state/fog.js` says which terrains a map shows (`IS_ON_MAP_OF`); the sea and underground maps are one more entry each.
- **Views**: the fog and the minimap each listen to `fact.map.revealed`.
- **Data**: an object whose `reveals` has a `terrain` needs no `gives` message.

## Scenarios

`tests/behavior/behavior.scouting-objects.test.js`, an object that sells a map (the Cartographer)
- buying the map reveals all the land for its price (far land and lava explored; water, rock and subterranean ground not; the gold gone)
- saying No leaves the map for sale (no new tiles explored, the gold kept, "(Not visited)" in the status bar, the next visit asks again)
- once bought, every object of that kind is sold out for all the player's heroes (another hero at a second one gets the sold-out message; "(Visited)" on both)
- after a reload the map is still bought (the land explored, "(Visited)")

`tests/behavior/behavior.minimap.test.js`, fog of war
- a town on the land a bought map reveals gets its marker

One `expect` per value in brackets. The minimap's test stays apart: the minimap listens to the new fact on its own, so the others pass without it.

Already covered, so no new test: being turned away without the gold (`behavior.bonus-object-choices.test.js`), the name and the blocked tile, and a computer hero leaving alone an object that gives nothing (`behavior.computer-turns.test.js`). That one player's map reveals nothing to another can't be tested yet, as computer heroes don't buy them.

# 7.18.4 Cover of Darkness

Planned, not built.

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Cover_of_Darkness`, `Cover_of_Darkness_(Adventure_Map)`, `Lookout_Tower`, `Translation_Data/advevent.txt`, `Translation_Data/ObjNames.txt`, `Translation_Data/BldgSpec.txt`) and an open-source engine's object config, town data and source. The footprint is from the game's object table (homm3tools' copy).

- **The map object**: a visit covers the tiles within 20 of it again for every player not allied with the visitor (both). Free, for any hero, on every visit (engine: no visit limit; the wiki names none). It covers once, on the visit; it isn't renewed each day (both).
- **The building**, Necropolis's, 1000 gold, needs a Fort: covers the tiles within 20 of the town for the other players, again and again (both). In the repo since 6.5.14a, without its effect.
- **Covered tiles are unexplored tiles**: black, and explored again by walking there, as any other (both).
- **The shape** is the one a hero's sight has (engine only).
- **The message**, `advevent` 31: "{Cover of Darkness}  You touch the Cover of Darkness, and the land around you is covered in a haze which only your eyes can penetrate."
- **The status bar and popup** show only the name (engine).
- **Footprint** (object table, index 977): `E#`, the entrance and one blocked tile right of it.

### Sources that disagree, or only one

- **When the building covers**: the wiki says at the beginning of its owner's turn; the engine does it for every town as the new day starts. With the player first in turn order, the engine's way would leave what the player explored that day uncovered while the computer moves.
- **What a player still sees inside the covered land**: the engine never covers a tile that one of the player's own heroes, towns or other objects has in sight, and says it does so for its computer players' sake. The wiki says nothing of heroes or ordinary towns, but says the map object does cover the land inside a Lookout Tower's radius, until the tower uncovers it at the start of its owner's next turn. A web search found nothing more; mightandmagic.fandom.com can't be reached from the session.
- **The Lookout Tower uncovering its 20 tiles at the start of each of its owner's turns**: the wiki only.

## What we decided (to be approved)

- **The building covers as its owner's turn starts**, as the wiki has it. A tower or cover built, or a town captured, counts from its owner's next turn.
- **A player keeps what their own heroes, towns and other objects see**: a hero their own sight with Scouting, a town 5, a mine, dwelling or garrison 3. Otherwise a hero would stand in the black and couldn't walk, as routes need explored tiles.
- **A Lookout Tower's 20 tiles beyond the town's 5 are covered**, and uncovered again as its owner's turn starts.
- **Everyone but the visitor or owner is covered**: there are no teams yet.
- **A route drawn onto tiles covered since goes away**; the player plans it again. Ours.
- **No new saved fact.** The fog reads `fact.mapObject.visited`, `fact.player.turn.ended` and `fact.turn.ended`, so a reload rebuilds it. An old save with a Cover of Darkness built gets the effect on replay.
- **Computer heroes don't go to the map object**: it has no `rewards`, so `visitOffer` gives null. A computer hero forgets what is covered from it, and explores it again.

## For the build

- **Data**: `COVER_OF_DARKNESS` in `game/data/bonus-objects.json`, after `CARTOGRAPHER`: `"footprint": [{ "x": 1, "y": 0 }]`, `"visits": "always"`, `"covers": { "radius": 20 }`, `messages.gives` without the title. In `game/data/towns.json` (line 1499) `"coversRadius": 20` on the building, beside the Lookout Tower's `sightRadius` (line 738). `covers` in the table of `docs/notes/2026-10-29-visitable-objects.md`, after `reveals` (line 38).
- **Core fog**, `game/state/fog.js`: `reveal` sets tiles to 1; add its opposite, which sets the explored tiles of an area to 0 except those in a list of sights. `createFogSlice` takes what a fact covers beside `revealsOn`. Copy the array as `reveal` does, so an unchanged fog stays the same object.
- **Fog rule**, `game/heroes/state/fog.js`:
  - `fact.mapObject.visited` (line 96) also covers for `enemiesOf(previousState, player)` (`game/state/queries.js:47`).
  - `fact.player.turn.ended` and `fact.turn.ended`: the player whose turn starts. The slice sees only the state before the fact, so export `nextPlayerInGame` from `game/state/core-slices.js`; it gives null when the day is over. First uncover that player's Lookout Towers, then cover around their Covers of Darkness for the others.
  - What a player has in sight now: `heroIdsOf`, `townIdsOf`, `mineIdsOf`, `dwellingIdsOf`, `garrisonIdsOf`. `townSightRadius` (line 25) includes the tower, so the sight kept needs the plain `TOWN_SIGHT_RADIUS`.
- **Query**, `tilesExploredSince` (`game/state/queries.js:166`): the views also need the tiles covered since.
- **Fog view**, `engine/layers/fog-layer.js` and `app/modules/fog-view.module.js`: take making one cover out of `renderFogLayer` and use it for the tiles covered since; subscribe to both turn facts.
- **Minimap**, `app/heroes/modules/minimap-view.module.js`: `renderExplored` (line 184) paints the covered tiles too, and draws towns and heroes again; subscribe to both turn facts.
- **Routes**, `app/modules/selection.module.js`: routes are kept by hero (line 57) and followed as stored (line 100), so drop one whose path has an unexplored tile once a turn fact has covered it.
- **PR #383** (open) edits the import blocks of `state/fog.js`, `fog-view` and `minimap-view`, and makes the fog view listen to every fact the fog slice handles. Whichever merges second has a small conflict there; the rules don't clash.
- **Kept apart from work in progress**: 7.17.8 (`game/heroes/army-exchange.js`, the garrison window) and 7.14.6 (`quests.js`, `SEERS_HUT`). Only `bonus-objects.json`, `scenario.json` and the roadmap are shared, in other places.
- **Demo map**: a blue Necropolis with a Cover of Darkness at (47, 50), which the Hut of the Magi at (11, 20) shows through the eye at (45, 45) and which is black again the next day. Its blocked tiles (45-49, 48-50) are free in `scripts/demo-map.mjs`; check that they cut nothing off. It gives blue a second town. A Cover of Darkness on the map with `E#` on two free tiles Valeska can reach on the first days, by `scripts/demo-map.mjs`. Neither place has been tried in the app.
- **Refactor first**: none worth it. PR #383 already gathers the fog view's list of facts.
- **Tests**: definitions of their own with a small radius (not 20, nor a hero's 5), `isTileExplored`, `endTurn` as in `behavior.computer-turns.test.js`, `createMemoryEventLog` for reloads; the Lookout Tower's as in `behavior.fog-of-war.test.js`. A visit by another player can't be tested, as computer heroes don't go there, so what a visit covers shows only in what a blue hero then does.

## Scenarios

`tests/behavior/behavior.fog-of-war.test.js`, a town that covers the land around it (Necropolis's Cover of Darkness)
- another player's town covers the explored tiles within its radius and none beyond it once the player ends their turn
- the tiles the player's hero sees stay explored
- the tiles around the player's own town and mine stay explored
- tiles the player explores again are covered again the next day
- a hero walking back uncovers the tiles
- the player's own town covers nothing for the player
- a neutral town covers nothing
- a Lookout Tower's tiles within the radius are explored again when the player's turn starts
- a route drawn over tiles that are then covered goes away
- the tiles are still covered after a reload

`tests/behavior/behavior.minimap.test.js`, fog of war
- covered tiles are black again on the minimap
- a town on covered tiles loses its marker
- another player's hero on covered tiles loses their marker

`tests/behavior/behavior.scouting-objects.test.js`, an object that covers the land around it (the Cover of Darkness)
- a visit leaves the tiles around it explored for the visiting player
- a blue hero no longer goes for a pile the visit covered

`tests/behavior/behavior.computer-turns.test.js`
- a blue hero no longer goes for a pile within the radius of the player's town that covers the land

Already covered, so no new test: the message, name and blocked tile of a bonus object; no route, no popup and an empty status bar on unexplored tiles; a computer hero leaving alone an object that gives nothing.

# Looked up for the later parts

From the same sources, to be checked again when each part is planned.

- **The sea and underground Cartographers** (7.10, 7.21): as the land one in 7.18.3, with their own offer: `advevent` 25 (sea), "You find an old fisherman who has the most detailed maps of the seas that you have ever seen.  Would you like to purchase a set of maps for 1000 gold?", and 27 (underground), "You discover an old dwarven miner who has kept several sets of maps from his working days.  He is willing to sell you a map of the tunnels for 1000 gold.  Do you agree?" The sea's map shows all water; the underground's only subterranean ground, not the whole level (wiki and engine). Each kind is bought on its own. Footprint `E#`, both.
