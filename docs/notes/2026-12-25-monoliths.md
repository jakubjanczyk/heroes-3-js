# Monoliths (2026-12-25)

A monolith is a gate on the adventure map: a hero who steps onto it stands at once on another monolith of its set, however far away. Roadmap 7.9, work order 60. The Subterranean Gate that the underground level needs (7.21, work order 82) works on top of the same travel.

## Parts

- **7.9.1 Monoliths** (built): One Way Entrances and Exits, and Two Way monoliths, for the player's heroes.
- **7.9.2 Computer heroes through monoliths** (built): a computer hero goes through for what lies on the other side, or to find out what does; the player's map view shows where it came out.
- **7.9.3 Visiting again with Space**: a hero standing on a monolith, or on any other object that can be used repeatedly, uses it again without stepping off. Not only monoliths' rule, so a part of its own. 10.6 lists Space for the next hero: settle that when 7.9.3 is planned.
- **7.9.4 Monoliths in the computer's danger and defence**: a computer hero fleeing or going back to defend a town counts the way through a monolith, and so does the reach it gives an enemy hero. Left out of 7.9.2 to keep it to one PR.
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
- **Demo map**: a Two Way pair at (8, 11), near Valeska, and (30, 26), in the open field south-east of the Rampart town; a One Way Entrance at (32, 26) whose Exit is at (9, 12), below the first town. None of the four closes off a path or an object (checked by comparing what can be reached with and without them; (10, 15) would have shut off the Quest Guard at (9, 16)).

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

## Plan for 7.9.2

A computer hero uses monoliths as a way to somewhere: it goes in when what lies beyond is worth more for the days than anything on its own side, or, with nothing to go to, when its owner hasn't seen where the monolith leads.

### The rules, as checked

How the original game's computer plays monoliths isn't documented: the wiki says nothing about it and two web searches found nothing (a forum thread that may discuss it couldn't be opened from here). So the choices are ours, checked against an open-source engine's computer player.

- **What the player sees** (both sources): the wiki says that when an enemy hero enters a monolith on open ground, its exit is "shown" even in a shrouded area. The engine moves the map view to the exit when the player can see either end, with a short transition. Neither says the fog lifts; in the engine only the hero's own side gets the tiles it reveals.
- **What lies beyond** (the engine): a two-way monolith is part of the computer's routes, so whatever its exits lead to is weighed with the rest. One-way ones are left out of the routes and tried on purpose, by a hero that can be spared, as there may be no way back.
- **An exit the computer hasn't seen** (the engine) is a reason to go in, as exploration.
- **A safe landing** (the engine, for one-way monoliths): every exit is in sight, one is free of its own heroes, and none lands the hero by a danger it can't beat.

### What we decided

- **Every exit explored**: the hero weighs each possible exit by the best target it could reach from there (worth over days, as 8.4.8; the days are those to the monolith and on from the exit). The trip scores the average over the exits, as the exit is picked at random; an exit with nothing beyond counts 0. The best score wins, trip or target.
- **Movement**: what is left after the step onto the monolith is what the hero has at the exit, so a target beyond may be reached the same day.
- **Danger**: a target beyond is weighed for a stronger enemy hero's reach as any other (8.4.8d).
- **An exit not explored yet**: the computer doesn't know what is there, so the monolith counts only as exploration (8.4.8b), after every target. It counts as many tiles as the hero's sight covers, times the share of its exits not explored.
- **One-way monoliths count the same as two-way ones.** Differs from the engine: no hero is picked as the one to spare, and one that can't get back goes on from where it is.
- **An enemy hero on an explored exit**: too strong for the hero, the monolith is left alone; else that exit is worth what the enemy hero is worth. On an unexplored exit the computer doesn't know, and the battle happens however strong the enemy is.
- **No exit to go to** (none on the map, or its own heroes on all of them): not a target. One Way Exits never are.
- **One trip at a time**: a second monolith beyond the first isn't planned through; the hero decides again once it is out.
- **A guarded monolith** is as any other target: the hero goes for the monster if it can beat it, then for the monolith.
- **The map view** goes to the exit when the player can see the hero go in or come out; the fog stays. It already does this (`followHero`, `app/modules/camera.module.js:80`), but steps under the fog take no time, so the view would leave at once; the computer's turn rests there for half a second.
- **No new event or saved fact**: the trip is `fact.hero.moved` with `teleported: true`, as the player's.
- **An exit whose targets are worth nothing** counts as one with nothing beyond.
- **Demo map**: unchanged. Blue's heroes start at (57, 52) and (55, 50); the Two Way monolith at (30, 26) is on open ground and leads to (8, 11) by the player's first town, so blue may come out there once it has explored that far. Checked over two weeks of play with the player's heroes standing still: blue didn't get to the monolith's far end in that time.

### For the build

- **Routes from an exit**: `createHeroRoutes` (`game/systems/hero-routes.js:19`) takes where the hero stands and its movement points from the state, in `getHero` (`:76`) and `movementPoints` (`:93`). Add an option beside `getAbsentHeroId` that puts the hero on another tile with given movement points; `routesOf(heroId, options)` (`app/heroes/modules/computer-players.module.js:94`) passes it on. Everything else (guards, fog, leaving an exit by the sides or below, flight) then works as it is.
- **The exits**: `monolithExits` (`game/heroes/monoliths.js:6`) already leaves out the monolith itself and exits with the owner's heroes. The module passes the map's monoliths to `decideComputerHeroMove` (`game/heroes/computer-heroes.js:417`) beside `targets`; they stay out of `COMPUTER_HERO_TARGET_KINDS`, as they have no worth of their own.
- **The decision**: a new `game/heroes/computer-monoliths.js`, called from `bestTarget` (`computer-heroes.js:397`). `computer-heroes.js` is long already.
- **Entering** works for any hero: the outcome's `APP_COMMAND_MONOLITH_ENTER_REQUESTED` isn't kept to the viewing player (`app/heroes/interaction-outcomes.js:456`), and `monoliths.module.js` takes the hero's owner from the state. The next move is planned after the trip (`APP_FACT_MOVE_FINISHED`, `computer-players.module.js:353`).
- **The rest at the exit**: in `computer-players.module.js`, before the next move after a teleported `APP_FACT_HERO_MOVED` with an end the player has explored; dropped on `APP_FACT_WORLD_READY`.
- **Cost**: one more route search for each exit of each monolith the hero can reach, and each enemy hero's reach for the targets beyond. Two things keep it down: the danger of a tile is worked out once in a decision, and a monolith isn't weighed when even the best target anywhere, over the days to the monolith, wouldn't beat what the hero can go to on its own side. On the demo map a decision takes 60 to 80 ms on average and up to 170 ms; with the whole map explored it takes about 1.3 to 1.7 times what it did before.
- **Tests**: new `tests/behavior/behavior.computer-monoliths.test.js`, with the monolith definitions of `behavior.monoliths.test.js`, `aMonolith()` (`builders.js:287`), `withRockAround` (`builders.js:476`) to close off the far side, the resource piles and prices of `behavior.computer-weighing.test.js`, `RIGGED_CREATURES`, `endTurn` and `playWithAutoCombat` (`computer-attack.utils.js`), and `getMapViewCentreTile` as in `behavior.computer-turns.test.js` ("the map follows a blue hero ...").
- **Merges**: PR #383 rewrites the waiting part of `computer-players.module.js`. No other open PR touches these files.

Refactor first (small, its own commit): `goTo` (`computer-heroes.js:363`) plans, scores, checks the danger and picks in one go. Split off the weighing, which gives scored candidates for a set of routes, from the pick, so the targets beyond an exit are weighed by the same code. Covered by `behavior.computer-weighing.test.js` and `behavior.computer-threats.test.js`.

### Scenarios

`tests/behavior/behavior.computer-monoliths.test.js` (new)

Going for what lies beyond
- blue's hero goes through a Two Way monolith to a mine it can only reach that way, and flags it the same day
- blue's hero goes through a One Way Entrance to a pile beyond its Exit
- blue's hero reaches a monolith too far for one day on the next day, and goes through
- blue's hero takes a pile on its own side before one of the same worth farther away through the monolith
- with several exits, blue's hero takes a pile on its own side worth more than the exits' average, though less than the best of them
- blue's hero leaves the monolith alone when there is nothing to go to beyond it
- blue's hero leaves the monolith alone when a stronger red hero could reach the pile beyond it next turn
- blue's hero leaves the monolith alone when blue's other hero stands on its only exit

An exit blue hasn't explored
- with nothing to go to, blue's hero goes through to see what is there
- blue's hero picks up the pile it finds on the other side
- blue's hero goes to a pile it knows of before trying the monolith
- once through, blue's hero explores on from there instead of going back

An enemy hero on the exit
- blue's hero attacks a weaker red hero on the exit: the battle screen opens
- after winning, blue's hero is still at the entrance, and the player's turn comes
- blue's hero leaves the monolith alone when the red hero on the exit is too strong for it
- blue's hero runs into a red hero on an exit blue hasn't explored, however strong

What the player sees
- the player sees blue's hero go in: the map view moves to the exit, and the fog stays over it
- the map view rests at the exit before blue goes on
- blue's hero coming out of the fog onto ground the player has explored is shown there
- when the player can see neither end, the map view stays where it was
- no window opens for the player when blue's hero goes through
- after a reload during blue's turn, blue's hero goes on from where it came out

Already covered, so no new test: a guarded entrance and several exits' rolls (the same code for every hero), and the danger rules in themselves (`behavior.computer-threats.test.js`).

## Plan for 7.9.4

A computer hero counts monoliths when it works out where a stronger enemy hero could be next turn, when it keeps away from one, and when it goes back to a town in danger. Follows 8.4.7 and 8.4.8d (`docs/notes/2026-11-15-ai-decision-making.md`); only the ways to get somewhere are new.

### The rules, as checked

How the original game's computer does this isn't documented: the wiki says nothing about it. Checked against the open-source engine's computer player only.

- **An enemy hero's reach** (the engine) goes through two-way monoliths whose exits that hero's owner sees, at no cost for the trip, and any of the exits counts. One-way monoliths are left out, as the exit is picked at random.
- **Keeping away and going back to defend** (the engine) use the same routes, two-way monoliths included. A threatened hero never escapes into a one-way entrance.
- **A hero standing on a two-way monolith** goes through again for no movement points (the wiki: the space bar; 7.9.3).

### What we decided

- **One-way monoliths count the same as two-way ones**, as in 7.9.2. Differs from the engine.
- **An enemy hero's reach**: every tile it can walk to with a new day's movement points, and every tile it can walk to from each possible exit with what is left after the step onto the monolith; the exit itself too. No battle on either walk. With several exits every one counts, as it may come out at any.
- **Which monoliths an enemy hero can use**: those whose entrance, and the exit in question, its owner has explored, as its routes already keep to its owner's explored tiles. An exit with one of its own heroes on it is closed to it; so is one where another of the computer player's heroes stands, as that means a battle. The hero that is deciding counts as gone, as it does now.
- **An enemy hero standing on a monolith** can go through at once with all its movement points.
- **Keeping away through a monolith**: only when every possible exit is explored by the hero's owner, none has an enemy hero on it, and from each the hero can get to a safe tile today, or is safe on the exit itself. It costs the walk to the monolith and the longest of the walks from the exits; the cheapest way wins, on foot or through, and on foot on a tie.
- **Going back to defend through a monolith**: under the same conditions, when the town can be reached today from every exit.
- **The rest of the danger rules** use the same reach, so they change with it: targets left alone or weighed down (8.4.8d), and a threatened town building its walls first (`threatenedTownIds`).
- **One trip at a time**, for the enemy hero's reach too, as in 7.9.2.
- **A computer hero standing on a monolith** doesn't go through again without stepping off: 7.9.3's key is the player's.
- **What the player sees**: nothing new; the trip and the map view are 7.9.2's.

### For the build

- **Refactor first** (small, its own commit): `waysThrough` and `movementPointsAtExit` (`game/heroes/computer-monoliths.js:19`, `:42`) move to a new `game/heroes/monolith-trips.js` that takes any hero and its owner, so the danger, the escape, the defence and the weighing share them. `computer-threats.js` then needn't import the weighing. Covered by `behavior.computer-monoliths.test.js`.
- **The reach**: `addDangerAt` in `createDangerMap` (`game/heroes/computer-threats.js:19`) also plans from each exit, with `routesOf(enemy.id, { absentHeroId, standingAt })`; `routesOf` (`app/heroes/modules/computer-players.module.js:105`) already takes both together. Leftover points are the new day's maximum less `routeCost` of the path to the monolith. From an exit use `chargeStepsToday`, not `reachesOnNewDay`, which reads the maximum and ignores `standingAt` (`game/systems/hero-routes.js:135`).
- **Own tile**: `planRoutes` gives null for the tile the hero stands on (`game/systems/movement-system.js:246`), so the exit itself, and a monolith an enemy hero already stands on, need handling of their own.
- **`monolithExits`** (`game/heroes/monoliths.js:6`) leaves out only exits with the hero's own heroes; the exits its owner hasn't explored and those with another hero on them are filtered by the caller.
- **The monoliths** are passed to `createDangerMap` from `decideComputerHeroMove` (`game/heroes/computer-heroes.js:389`) and to `threatenedTownIds` from `buildInTowns` (`computer-players.module.js:289`).
- **Escape and defence**: `safeTilesToday` (`computer-heroes.js:291`) and `defendTown` (`:272`) each get the ways through as further candidates, whose move is the walk to the monolith. The hero decides again once it is out, with what it has left, so nothing has to be remembered. `computer-heroes.js` is long: put the trips' part in `computer-monoliths.js`.
- **Cost**: one more route search for each enemy hero and exit it can get to. Work out each enemy's ways through once in a decision, and skip the exits when the monolith is out of its reach. 7.9.2 measured 60 to 80 ms a decision on the demo map; measure again the same way.
- **Tests that change**: in `behavior.computer-monoliths.test.js`, "blue's hero leaves the monolith alone when a stronger red hero could reach the pile beyond it next turn" and "... when the red hero on the exit is too strong for it" use a Two Way pair, through which that red hero now threatens blue's hero where it stands. They get a One Way pair, which red can't come back through; what they check stays.
- **Test helpers**: the walled map, `aTwoWayPair`, `aOneWayPair` and `startBlueTurn` of `behavior.computer-monoliths.test.js` are needed by the new file too: move them to `computer-monoliths.utils.js`. Towns as in `behavior.computer-threats.test.js` (`aBlueTown`, a gate and its footprint).
- **Merges**: PR #383 also changes `computer-players.module.js`; PR #414 ticks 7.9.3, the line above this one in the roadmap. No other open PR touches these files.

### Scenarios

`tests/behavior/behavior.computer-monolith-threats.test.js` (new)

A red hero's reach
- blue's hero keeps away from a stronger red hero that could reach it next turn through a Two Way monolith
- blue's hero keeps away from a stronger red hero that could reach it through a One Way Entrance
- blue's hero keeps away from a stronger red hero standing on a monolith, though stepping off and on again would leave red too few movement points
- with several exits, blue's hero keeps away from one red might come out at
- blue's hero leaves alone a pile on its own side that a stronger red hero could reach through a monolith
- blue's hero takes a pile too far from the exit for what red's day has left
- blue's hero takes its pile when red hasn't explored the monolith's exit
- blue's hero takes its pile when blue's other hero stands on the only exit

Keeping away through a monolith
- with no safe tile on its own side, blue's hero goes through and stops out of red's reach
- blue's hero walks to a safe tile nearer than the way through
- blue's hero doesn't go through when one of the exits leaves it in red's reach
- blue's hero doesn't go through to an exit blue hasn't explored

Going back to defend a town
- blue's hero goes through a monolith into its town that a red hero could take next turn
- blue's hero goes back to its town that a red hero could reach only through a monolith
- blue's hero goes on to its pile when its town is too far for today even through the monolith
- blue's hero goes on to its pile when only one of the exits is near enough to its town

`tests/behavior/behavior.computer-towns.test.js`, "a threatened town"
- blue's town that a red hero could reach only through a monolith builds its Citadel first
