# Monoliths (2026-12-25)

A monolith is a gate on the adventure map: a hero who steps onto it stands at once on another monolith of its set, however far away. Roadmap 7.9, work order 60. The Subterranean Gate that the underground level needs (7.21, work order 82) works on top of the same travel.

## Parts

- **7.9.1 Monoliths** (built): One Way Entrances and Exits, and Two Way monoliths, for the player's heroes.
- **7.9.2 Computer heroes through monoliths**: the computer weighs what lies on the other side; the wiki's "exit shown under the fog when an enemy hero goes through" belongs here.
- **7.9.3 Visiting again with Space**: a hero standing on a monolith, or on any other object that can be used repeatedly, uses it again without stepping off. Not only monoliths' rule, so a part of its own. 10.6 lists Space for the next hero: settle that when 7.9.3 is planned.
- With other features: the **Subterranean Gate** with the underground level (7.21), the **Whirlpool** with boats (7.10).

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Monolith`, `Subterranean_Gate`, `Adventure_Map`, `Translation_Data/ObjNames.txt`, `Translation_Data/advevent.txt`) and an open-source engine's object config, teleport and hero movement code. The footprints are from the game's object table (homm3tools' copy).

- **Three kinds, eight sets each** (both sources): "Monolith One Way Entrance", "Monolith One Way Exit", "Monolith Two Way" (`ObjNames.txt`). An entrance leads to the exits of its own set, a two-way monolith to the other two-way ones of its set.
- **Several exits**: one is picked at random on each trip (both sources; the wiki's "in a fixed order" is a fan expansion's rule). A two-way monolith never leads to itself (the engine).
- **An exit where one of the player's own heroes stands** can't be reached (both sources): it is left out of the pick (the engine). There is no exchange between the heroes, unlike at a Subterranean Gate (both).
- **An exit where an enemy hero stands** can be picked, and then there is a battle (both sources). The attacker fights from the entrance and stays there after winning (the engine only).
- **Stepping onto an exit**: "This structure is obviously a travel gate, but it no longer appears to be functioning." (the wiki's page, `advevent.txt` and the engine). No title.
- **Movement**: the step onto the monolith costs what any step costs; the trip costs nothing, and the hero goes on with the points they have left (the engine; the wiki says only that repeating the trip with the space bar is free).
- **Arriving is not a visit**: the hero stands on the other monolith and isn't sent on from it (the engine). They go back by stepping off and on again, or with the space bar (both sources; 7.9.3).
- **A monster next to the exit doesn't attack the arriving hero** (the engine). A search result quoting that engine's forum says the same of the original game; the forum itself couldn't be opened from here. The wiki says nothing. Decided: leave the hero alone, unlike Dimension Door.
- **A guarded entrance** is guarded as any other object is: the battle first, then the trip.
- **Entered from the sides or below**, not from the row above, as other buildings are (the engine: nothing marks monoliths as open from the top).
- Monoliths can't stand on water (the wiki).
- **Footprints**, by set: sets 1 to 4 are the entrance tile alone (`E`), sets 5 to 8 have a blocked tile on its right (`E#`); the same for all three kinds. The copy has no record for Two Way sets 2 and 3; they are taken to be a single tile, as those sets are for the other two kinds. Read by the table's own class and set number: the names file numbers some of them differently, and leaves the two-way ones out.

### Not confirmed

- What happens when there is no exit to go to (none on the map, or the player's own heroes on all of them). The engine does nothing and shows nothing; the wiki doesn't say. Decided: do the same, nothing happens and no message shows.
- The colours: the wiki names them only for the fan expansion's set, so they aren't used in any text.

## Decisions (7.9.1)

- **A new entity kind**, `MONOLITH`, with its data in `game/data/monoliths.json`, 24 entries: `"MONOLITH_TWO_WAY_1": { "name": "Monolith Two Way", "set": "TWO_WAY_1", "isEntrance": true, "isExit": true }`; `MONOLITH_ONE_WAY_ENTRANCE_1` and `MONOLITH_ONE_WAY_EXIT_1` share `"set": "ONE_WAY_1"`, with one flag each; sets 5 to 8 add `"footprint": [{ "x": 1, "y": 0 }]`. The rule reads only `set` and the two flags, so the Subterranean Gate can use it later.
- **Names** are the game's, without a colour or number, in the status bar and the popup. Until there are pictures (10.1) the placeholder's tile is tinted by set, so the player can see which belong together.
- **The trip is saved as the hero's move** (`fact.hero.moved` with `teleported: true`), which holds where they went, so a reload needs no new roll and there is no new fact.
- **A route ends on a monolith** and isn't planned through one: the exit may be random or under the fog.
- **Computer heroes** don't go to monoliths yet: their targets are listed by kind (`COMPUTER_HERO_TARGET_KINDS`).
- **Demo map**: a Two Way pair at (8, 11), near Valeska, and (30, 26), in the open field south-east of the Rampart town; a One Way Entrance at (28, 26) whose Exit is at (9, 12), below the first town. None of the four closes off a path or an object (checked by comparing what can be reached with and without them; (10, 15) would have shut off the Quest Guard at (9, 16)).

## For the build (7.9.1)

- **The rule**, new `game/heroes/monoliths.js`: `monolithExits({ state, definitions, monoliths, monolith, heroId })`, the exits of its set without itself and without those the player's own heroes stand on (`heroIdAt`, `heroOwner` in `game/state/queries.js`).
- **The kind**, as the Den of Thieves (`docs/notes/2026-12-21-den-of-thieves.md`): `game/heroes/entity-behaviors/monolith.js` (`requiresSteppingIntoTarget: true`), two names in `game/heroes/interaction-kinds.js`, `game/heroes/content.js`, `DEFINITIONS_KEY_BY_KIND` (`game/heroes/status-bar-text.js:4`), `game/load.js:134` with `game/load.test.js`, `app/heroes/presentation/entities/monolith.js` (`footprintLayerStyle`) and `registry.js`, `game/ui/entities.css:146`, `createGameFetch` (`tests/behavior/app.utils.js:205`), an `aMonolith()` builder in `tests/behavior/builders.js`.
- **The outcome**, `app/heroes/interaction-outcomes.js`: an exit opens the message; an entrance emits a new `APP_COMMAND_MONOLITH_ENTER_REQUESTED` (`app/events.js`), added to `heroesOutcomeEvents` (`:421`).
- **The trip**, new `app/heroes/modules/monoliths.module.js` (domain), registered in `app/heroes/content.js`. `town-gate.module.js:51` is the closest model. It picks an exit with `config.random` (as `visitable-objects.module.js:137`), then emits `APP_FACT_HERO_MOVED` with `teleported: true`. Not `APP_COMMAND_HERO_TELEPORT_REQUESTED`: `movement.module.js:49` starts the battles with monsters next to the tile, as Dimension Door wants.
- **An enemy hero on the exit**: the module emits `APP_FACT_BATTLE_STARTED` with a `BATTLE_DEFENDER_ENEMY_HERO` defender, as `interaction-outcomes.js:476` does; the hero hasn't moved.
- **Already handled by a teleported move**: the route is dropped (`selection.module.js:325`), the hero doesn't slide across the map (`entity-view.module.js:46`), the fog opens (`fog-view.module.js:64`), the camera follows (`camera.module.js:313`).
- **A guarded entrance** needs nothing new: the visit waits in `queuedInteractions` until the battle's popups close (`interaction.module.js`).
- **Tests**: new `tests/behavior/behavior.monoliths.test.js`, with the test's own `monoliths` definitions; `clickTile`, `confirmMove`, `expectHeroAt`, `isTileExplored`, `getMapViewCentreTile` (`adventure-map.utils.js`), `readMessage`, `expectMovementPoints` (`adventure-panels.utils.js`), `queryBattleScreen` (`battle.utils.js`), reloads as in `behavior.dimension-door.test.js`.
- **Merges**: PR #383 splits the event files and touches most modules; 7.22.3 and PR #370 also add lines to `scenarios/scenario.json` and `app/heroes/content.js`. Put the monoliths' lines beside the Den of Thieves', not at the end.
- No refactor first: the travel, the kind and the battle all have a place to plug into.
