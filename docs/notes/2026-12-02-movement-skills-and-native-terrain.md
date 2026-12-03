# Movement skills and native terrain (2026-12-02)

Roadmap 4.6. What is left of movement after terrain costs (`2026-10-17-terrain-movement-costs.md`) and roads, in five parts, one rule at a time:

- **4.6.1 Pathfinding**: what a step costs a hero with the skill.
- **4.6.2 Logistics**: the extra points the skill gives.
- **4.6.3 Native terrain**: what a step costs an army native to the terrain.
- **4.6.4 Movement points from the army's slowest creature**: the day's base points from 1300 to 2000 in place of the flat 1500. It changes every hero's points, and almost every movement test counts on 1500.
- **4.6.5 Stopping a walk**: a click while the hero walks stops them at the next tile.

Every rule below is checked against the Heroes 3 wiki's raw page source (Pathfinding, Logistics, Movement, Native terrain) and against the reference engine's skill and faction data and its pathfinding code.

## 4.6.1 Pathfinding

- Takes 25 / 50 / 75 (Basic / Advanced / Expert) off the cost of a step that leaves a tile with a terrain penalty, never below 100 (both sources; the engine: `max(100, terrain cost - discount)`).
  - Rough 125: 100 at every level.
  - Sand and snow 150: 125 / 100 / 100.
  - Swamp 175: 150 / 125 / 100.
- A diagonal step costs the lowered straight cost × √2, rounded down, as before (Basic on swamp: 212).
- Roads are not changed: a road step costs the road (both sources; the wiki lists roads among "things that ruin Pathfinding").
- What the hero is left with after a step, and the diagonal step that takes all points left, use the lowered costs too (the engine; the wiki's "Diagonal move exception" says the same for Pathfinding).
- A flying hero pays the lesser of the lowered walking cost and the flight's cost, as now with the plain walking cost (the engine).
- The hero's movement rules take the hero's Pathfinding discount as they take the flight now (`flightOf` widened to what about the hero changes a step's cost), so the route, its preview, the walk and the computer heroes' routes all use it.

## 4.6.2 Logistics

- Adds 10 / 20 / 30% (Basic / Advanced / Expert) of the hero's base movement points on land (both sources; the engine: "percent to base").
- It doesn't grow the points from artifacts (Boots of Speed, Equestrian's Gloves) or the Stables (both sources).
- The base is 1500 until 4.6.4, so: 1650 / 1800 / 1950. With the base of 4.6.4 the percentages are always whole numbers, as every base in the table ends in 0.
- The hero's full points (the maximum of the movement bar) are the base plus Logistics. A day starts with the full points plus the artifacts and the Stables, as now.
- A hero who starts the game with Logistics (Kyrre, a Rampart Ranger, has Basic), or is hired with it, starts with those points.
- A hero who learns Logistics during the day (a level-up, a Witch Hut) gets the points from the next day: the points of the day are worked out at its start (the wiki: "Base movement is calculated only at the beginning of each day"). The engine works the hero's full points out each time it needs them, so the bar's maximum and the day count on the cursor change at once, while the points left today don't.

### What we decided (4.6.2)

- The hero's full points are worked out from the hero's Logistics where a hero's points are set: at the start of the game, on hiring and at the start of each day. They are the movement bar's maximum and what the cursor's day count takes for each day after today, so both follow Logistics without new code.
- A hero who learns Logistics during the day gets the higher maximum at once, as the engine does; the points left today stay as they are.
- The day's points are the full points plus the artifacts, and the Stables add their 400 to what is left, as now: neither is grown by Logistics.
- The computer heroes' points come from the same new day, so they get Logistics too.

## 4.6.3 Native terrain

- A hero whose army is made only of creatures native to the terrain of the tile they leave pays 100 for the step, whatever the terrain's penalty (both sources). With one creature of another faction or a neutral one, the terrain's usual cost applies.
- Neutral creatures have no native terrain (both sources).
- Each faction's native terrain (both sources): Castle grass, Rampart grass, Tower snow, Inferno lava, Necropolis dirt, Dungeon subterranean, Stronghold rough, Fortress swamp, Conflux grass. All nine are in `game/data/factions.json` already; a town's creatures pick theirs up once they are in `monsters.json` with its faction. Of the terrains with a penalty, only Tower's snow is native to a faction the game has so far; Stronghold's rough and Fortress's swamp come with those towns.
- The army the hero leads when the route is worked out counts: after taking a neutral stack into an all-Tower army, snow costs 150 again (the engine reads the army each time it works out a route; the wiki doesn't say).
- Together with Pathfinding: the lower of the two, which is always 100 (the engine).
- A diagonal step costs 141 for a native army on any terrain (the engine). The wiki describes a bug of the original game where a native army's last diagonal step is checked against the terrain's cost with the penalty; we leave the bug out unless asked (to be settled when 4.6.3 is planned).

### What we decided

- Native terrains are faction data: `game/data/factions.json`, one entry per faction with creatures in `monsters.json` (`CASTLE`, `RAMPART`, `TOWER`, `INFERNO`, `NECROPOLIS`), each with its `nativeTerrain` named as in `terrain-types.js`. `NEUTRAL` has none. "Adding a town" in `2026-11-24-town-factions.md` gets the step when it is built.
- The terrains native to the whole army reach the movement rules the way the Pathfinding discount does (4.6.1).

### Planned (4.6.3)

- Only Tower's snow has a penalty among the factions built so far, so the behavior tests walk a Tower army over snow; the rule itself doesn't name a faction, so Stronghold's rough and Fortress's swamp need only their `nativeTerrain` entry.
- The original game's last-diagonal-step bug is left out: the native army's diagonal step is checked against 141, as the reference engine does.

## 4.6.4 Movement points from the army's slowest creature

- The day's base points on land come from the speed of the slowest creature in the hero's army (the reference engine's `movementPointsLand`, indexed by speed; the roadmap's 1300 to 2000 agrees). Speed 0: 1300, 1: 1360, 2: 1430, 3: 1500, 4: 1560, 5: 1630, 6: 1700, 7: 1760, 8: 1830, 9: 1900, 10: 1960, 11 and faster: 2000.
- They are worked out at the start of each day, like Logistics (4.6.2): changing the army during the day doesn't change today's points. Logistics' percentage is taken of this base, so it stays a whole number.
- A hero hired in the tavern or starting the game gets the points of their army.
- The reference engine reads the slowest creature's speed with its bonuses, so artifacts that raise creature speed (Necklace of Swiftness +1, Ring of the Wayfarer +1, Cape of Velocity +2) raise the day's points. The wiki's Movement page timed out, so this rests on the engine alone.

### Planned (4.6.4)

- The flat 1500 (`maxMovementPoints` in `boot-app.js`, the turn and tavern modules, `core-slices.js`) goes; the base comes from the army and `monsters.json` speeds.
- The speed artifacts were to be counted here; 4.6.6 decided they are for battle only.
- Most behavior tests count on 1500: the builders' default hero army becomes a test creature of speed 3, so they keep 1500 without change; the new tests build armies of other speeds.

## 4.6.5 Stopping a walk

- A click or a key pressed while the player's hero walks stops them on the tile they are stepping onto; the step under way is finished and paid for, no step after it is taken (checked against the reference engine's movement controller: any input during a walk asks for a stop, honoured after the current step). The web search found no second source that says more than "a click stops the hero".
- The rest of the route stays drawn and selected, as when the hero runs out of points: the Move button, or a click on the route's end, walks it on.
- What stands on the tile reached is visited only if it is where the route was going; a stop never ends on a guarded tile the hero would not stop on, as a guarded tile already ends a route.
- The engine doesn't stop a hero in the air or on water; we have no water walking or boats yet and a flying hero lands wherever they stand, so every tile can be stopped on for now.
- Another player's hero (the computer's) can't be stopped by the player.

### What we decided (4.6.5)

- A left click anywhere on the adventure map (the tile clicked doesn't matter) or a key stops the walk; the click does nothing else: no new route.
- The stop is not a saved fact of its own: the walk's facts already say where the hero ended.

## 4.6.6 Speed artifacts

- Necklace of Swiftness (Necklace, Treasure, 5000): +1 Speed to the hero's creatures. Ring of the Wayfarer (Ring, Major, 5000): +1. Cape of Velocity (Cape, Major, 10000): +2 (the wiki's pages; the reference engine gives the same values as a bonus to the stacks' speed).
- The bonus is for battle: every creature stack of the hero's side moves further and takes its turn by the raised speed; the creature window in battle shows the raised speed. Two Rings of the Wayfarer on both hands add up (+2).
- The day's movement points: the sources disagree. The reference engine reads the slowest creature's speed with its bonuses, so these artifacts would raise them; the wiki's pages for all three say they do not.

### What we decided (4.6.6)

- The artifacts are for battle only: the day's movement points come from the creatures' own speeds, as the wiki says. This replaces what 4.6.4 planned.
- The right-click texts are ours, in the style of the other artifacts: the game's own wording wasn't found.
- Classes from the wiki: Necklace Treasure, Ring and Cape Major.

### Planned (4.6.6)

- The three go into `game/data/artifacts.json` with a `creatureSpeed` value; battle adds the worn total to each of the hero's stacks when the battle starts. No code for a single artifact.

## Left for other parts


- The hero specialties in Logistics (Kyrre, Gunnar, Dessa) wait for hero specialties (4.4); Navigation for water and boats (7.10); the Nomads' sand walking for their creature.
- The native terrain bonus in battle (+1 Attack, Defense and Speed): with battle terrain, not planned yet.
