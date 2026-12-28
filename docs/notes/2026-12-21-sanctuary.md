# Sanctuary (2026-12-21)

Roadmap 7.16.8, work order 74: a map object that shelters the hero standing in it. No enemy hero can attack them there.

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Sanctuary`, `Translation_Data/advevent.txt`, `Translation_Data/ObjNames.txt`) and the reference engine's object and pathfinding code. The footprint is from the game's object table (homm3tools' copy).

- **The visit** is free, for any hero of any player, and shows `advevent` 114 with OK every time a hero enters: "You enter the sanctuary and immediately feel as if a great weight has been lifted off your shoulders.  You feel safe here." It gives nothing, is never used up and has no owner. The text is in both sources; that it shows on every visit is the engine's.
- **The shelter.** A hero in it can't be attacked by enemy heroes, for as long as they stay (wiki). In the engine the tile is blocked for every player but the hero's own, so an enemy can't even plan a route there.
- **One hero at a time** (wiki). A tile holds one hero anyway, so this needs no rule.
- **The player's own heroes** can still meet a hero in it (the engine blocks the tile only for other players; the wiki doesn't say).
- **Footprint**, one blocked tile left of the entrance:

  ```
  #E
  ```

- The status bar and the popup show the name, "Sanctuary", with no "(Visited)" (the engine).

## What we decided

- **The object is data**: `SANCTUARY` in `game/data/bonus-objects.json`, with `"footprint": [{ "x": -1, "y": 0 }]`, `"visits": "always"`, a new field `"sanctuary": true`, no `rewards`, and `messages.gives` (114). The Sign already has no rewards, so the visit works as it is.
- **An enemy hero in a Sanctuary is no target for a route**, so clicking them plans nothing, the cursor over them is the arrow, and a computer hero doesn't consider them. The right-click popup still works. No message says why: neither source has one.
- **A computer hero doesn't go to an object that gives nothing.** Today it does: such an object is worth 0, but any target is taken before exploring. Tried on a copy of the app with fog of war: a blue hero alone on an 80-tile strip walks 38 → 23 → 8 while exploring, but with an object that gives nothing at 36 it went 38 → 39 → 40 → 27 → 42. Signs and Keymaster's Tents have this problem now, and a Sanctuary would add to it.

## Left for later

- A computer hero sheltering in a Sanctuary, and knowing it is safe in one: its danger map (`game/heroes/computer-threats.js:19`) takes the deciding hero off the map, so a blue hero the scenario puts in a Sanctuary still walks away from a stronger red hero (8.4).
- A route planned to a Sanctuary before an enemy hero moves in. It can't happen while computer heroes never enter one. When they do, `planMove` (`game/systems/movement-system.js:317`) has to check the target again, as it trusts the planned path.
- Its picture (10.1), and its visit and ambient sounds (10.4).

## For the build

- `game/heroes/state/map-objects.js`: the `visitableObjects` slice keeps `sanctuary: true` from the definition, as `standingBeside` (line 144) does for `standsBeside`; `isSanctuary(state, entityId)` beside `isStoodBeside` (line 336).
- `game/heroes/entity-behaviors/hero.js`: `arrivalInteraction` gets `isSheltered({ entity, state, heroId, standsOn })`: true when the two heroes' owners differ and `standsOn` is a Sanctuary.
- `game/domain/entity-behaviors.js`: `isSheltered(entity, context)`, false for a kind that doesn't have it, so the core code knows nothing of Sanctuaries.
- `game/systems/movement-system.js:197`: `canTarget` refuses a sheltered occupant, passing `occupancy.getObjectAt(toTile)` as `standsOn`. The player's routes, the cursor, the computer's targets and its danger map all go through it.
- `game/heroes/visitable-objects/visits.js`: `visitOffer` returns null for an object that gives nothing: no `rewards`, `choices`, `rewardChances`, `holdsContents` or `bank`. The Wagon, Pandora's Box and the banks stay as they are.
- `docs/notes/2026-10-29-visitable-objects.md`: the `sanctuary` field in the table.
- No new event, module or saved fact. Old saves replay as before.
- Demo map: entrance (11, 16), blocked tile (10, 16), south of Valeska's start at (10, 13). Both are free in `scripts/demo-map.mjs`. The blue heroes start far away, so the screenshots of a sheltered hero need a changed copy of the scenario.
- Tests: `tests/behavior/behavior.sanctuary.test.js` (new), with `aBonusObject()` and a definition of its own, `clickEndTurn` and `waitMs` as `behavior.computer-attacks.test.js` uses them (its scenario and helpers are at lines 185-250), `getMapCursor`, `expectNoPreview` and `queryHeroExchange`; one test in `behavior.computer-objects.test.js` or beside the exploring tests in `behavior.computer-turns.test.js:690`.
