# Battlefield obstacles (2026-12-03)

Roadmap 5.3: "Obstacles on combat grid". Rocks, trees, craters and the like that block hexes of the battlefield. Built in two parts.

Checked against an open-source engine's battle setup and its obstacle table (126 obstacles, each with the terrains it appears on, width, height and blocked hexes). The wiki's Combat page and a web search say only that obstacles block movement; nothing else confirms the placement numbers below, so they rest on one source (see open questions).

## Rules

- Placed when the battle starts, from the battle's map tile: the same tile always gives the same obstacles, as the monster's split does (`monster-stacks.js`).
- 5 to 12 hexes are blocked. Obstacles are drawn from the set of the battlefield's terrain and placed one by one until that many hexes are covered.
- No obstacle blocks a hex in the first two or last two columns, nor overlaps another one, so both armies' starting hexes stay free.
- With 40% odds, a large obstacle of fixed position (a cliff, a ravine) is placed first, counting half its hexes (part 5.3.2).
- A blocked hex can't be walked onto nor through; flyers fly over (already in 5.5); shots pass over obstacles (only siege walls block shots, 5.6).
- No obstacles in a siege of a town with a Fort.

## Parts

1. **5.3.1 Obstacles that block** (this part): the usual obstacles of each terrain as data (`game/data/battle-obstacles.json`: terrains, width, height, blocked hexes), placed from the tile, drawn as placeholders, blocking walking, the computer's stacks and Auto combat going around them; kept on reload.
2. **5.3.2 The large fixed obstacles** (cliffs, ravines), and the special battlefields (beach, magic plains, ...) when they come.

## Decisions

- A scenario monster may give `"battlefieldObstacles"`: a list of `{ "type", "hex" }` (rows and columns from 0, the hex the obstacle's blocked offsets count from) in place of the roll; `[]` means none. It is saved in `fact.battle.started`.
- Behavior tests load their own definitions, so a battle there has no obstacles unless the test gives `battleObstacles`; the battle tests that exist keep a clear field without a switch.
- Obstacle pictures come with sprites (10.1); a placeholder rock for now. The game names no obstacle, so hovering one shows nothing.
- An obstacle type is keyed by its picture's name (`OBDINO1`), the only name the sources give it.
- Spells that make or clear obstacles stay in 5.8.

## Open questions

- The placement numbers (5–12 hexes, 40% large obstacle, columns kept clear) come from one source only.

## Built (5.3.1)

- The rules are in `game/heroes/battle-obstacles.js`: the roll from the tile and the hexes an obstacle blocks, from `game/data/battle-obstacles.json` (55 obstacles, the large fixed ones left out). A blocked offset counts on a 17-hex row (an edge column each side); landing an odd row's obstacle on an even row moves it one hex left.
- The battle keeps `obstacles` with their hexes; a stack can't stand on one, so walking, the computer's stacks and Auto combat go around them, and flyers land past them.
- A siege of a walled town has none.
- Tests: `tests/behavior/behavior.battle-obstacles.test.js`.

## Plan (5.3.2): the large fixed obstacles

Checked against the same engine's battle setup and obstacle table (its 34 large obstacles, 23 of them for a terrain and 11 for the special battlefields). The wiki has no page on obstacles and its Combat page names none, so these rest on one source too.

- A large obstacle (a cliff, a ravine, a lava crack, a sunken ship on a beach) has no position of its own: its blocked hexes are fixed hexes of the battlefield, counted on the same 17-hex rows as the usual ones' offsets. It stands where its picture is drawn.
- Each terrain has its own: dirt 5, grass 2, snow 2, swamp 3, lava 2, rough 9 (one cliff listed twice; we keep it once, so each of the 8 is equally likely). Sand, water and subterranean have none.
- When the battle starts, with 40% odds one large obstacle of the terrain is placed first; none if the terrain has none. Its blocked hexes count as half (rounded down) of the 5–12 the usual obstacles then fill, and they place around it.
- Its hexes may stand in the columns the usual obstacles keep clear (none of them reaches the two outer columns on each side, so no army start hex is blocked).
- Rolled from the tile, as the rest: the same tile gives the same large obstacle.
- Walking, flying and shots treat it as any obstacle (5.3.1).

Decisions:

- Kept in `game/data/battle-obstacles.json` with `"fixed": true` and `blocked` holding the hexes themselves (17-hex-row indexes, as the offsets).
- A scenario's `battlefieldObstacles` names one as `{ "type": "OBDTL04" }`, with no hex.
- Drawn as a placeholder cliff over its hexes until sprites (10.1); hovering shows nothing.

Left for later:

- The special battlefields (Magic Plains, Cursed Ground, Holy Ground, Clover Field, Fiery Fields, Lucid Pools, Evil Fog, Rocklands, Magic Clouds) and their own obstacle sets: they come with the map objects that make them (a new roadmap line under 7.x). The table already says which obstacles belong to each. The beach, the deck and ship to ship are built (7.10.3b, `2026-12-26-boats.md`).

## Built (5.3.2)

- `game/heroes/battle-obstacles.js` rolls the large obstacle before the usual ones; `getObstacleHexes` reads a fixed one's hexes as they are.
- 22 large obstacles added to `game/data/battle-obstacles.json` with `"fixed": true`.
- Tests: the "large fixed obstacles" block of `tests/behavior/behavior.battle-obstacles.test.js`.

## Left

- 5.3.2's special battlefields (above), and a behavior test that a walled siege has no obstacles (the rule is one line; the siege set-up is long).
