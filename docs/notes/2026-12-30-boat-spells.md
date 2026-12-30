# Boat spells and digging at sea (2026-12-30)

What is left of the hero's side of boats: the spells that bring a boat, sink one or walk over water, and what holes and digging have to do with the sea. Roadmap 7.10.10. Boats themselves are in `2026-12-26-boats.md`, casting on the map in `2026-11-06-adventure-map-spells.md`.

## Parts

Each one is a PR of its own (split approved):

- **7.10.10a Summon Boat**. Built 2026-12-30, below.
- **7.10.10b Scuttle Boat**, aimed at a boat on the map, with its own cursor; and the two spells the Sea Captain's Hat gives while worn. Built 2026-12-30, below.
- **7.10.10c Water Walk**. Planned 2026-12-30, below; waiting for approval.
- **7.10.10d Holes and digging**: no landing on a hole, "Try looking on land!" when digging at sea.

The hat's spells wait for 7.10.10b because the Whirlpool (7.10.9), built at the same time, may edit the same artifact.

# 7.10.10a Summon Boat

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Summon_Boat`, its "priority scheme" picture, `Boat`, `Translation_Data/GENRLTXT.TXT`, `Translation_Data/SPTRAITS.TXT`) and an open-source engine's spell config and Summon Boat code. In both, unless the line says otherwise:

- **Water, level 1**, 8 / 7 / 7 / 7 spell points (already in `game/data/spells.json`). Cast at once from the book, with no aiming.
- **It works** 50% of the time without Water Magic and at Basic, 75% at Advanced, always at Expert.
- **Where the boat comes**: the first free water tile around the hero, north first and then clockwise (N, NE, E, SE, S, SW, W, NW). The wiki's picture numbers the tiles this way and the engine tries them in the same order.
- **A free tile**: the wiki asks for an unoccupied one. The engine passes over objects, but takes a tile with a boat or another hero on it; we follow the wiki. A tile with an unused event isn't free (`2026-12-25-map-events.md`).
- **Which boats can come**: any boat on the map with nobody aboard, however far and explored or not, that is neutral or the player's own; never another player's. A boat the map maker placed is neutral.
- **No boat to bring**: without Water Magic and at Basic the spell fails; at Advanced and Expert a new boat is made.
- **The order of the checks**: the hero is aboard already; no free water tile; the chance; no boat to bring. So with no boat on the map a hero may lose spell points before being told there is none.
- **Spell points**: spent when it works and when the chance fails, kept in the other three cases. (That being aboard or having no place costs nothing is the engine's; the wiki says only that a failed chance costs and "no boats to summon" doesn't.)

| When (`genrltxt`) | Text |
|---|---|
| Aboard (333) | %s is already in a boat. |
| No free water tile (334) | There is no place to put the boat. |
| No boat to bring (335) | There are no boats to summon. |
| The chance failed (336) | %s tried to summon a boat, but failed. |

Only the engine says:

- **Which of several boats comes**: the one the caster last sailed, else the nearest, counting steps across plus steps down; of equally near ones, the last one on the map's list. The wiki says "one of your hero's boats", else another hero's, and that "the closest unoccupied boat" disappears, which fits but is vaguer.
- It takes no movement points and needs none, has no limit of casts a day, and shows no message when it works.

Left out:

- **The limit of 64 boats on a map** (wiki): no map of ours comes near it.
- **Summon Boat and Scuttle Boat missing from guilds on maps without water**: the wiki gives it as Horn of the Abyss's rule.

## Decided

- **Another player's boat** is one last sailed by a hero of another player. A computer hero who starts at sea may land to explore (from reading `explorationTiles`, `game/heroes/computer-heroes.js:243`; not tried) and leave one. A boat built in a Shipyard and never sailed counts as neutral, which is the same thing until computer players build boats: 7.10.11 adds the buyer's colour.
- **The boat a hero last sailed** is kept with the boat from this part on. Summoning a boat counts as sailing it, so it becomes the player's (the wiki). In an older save, the replayed moves fill it in.
- **The route planned before the cast is dropped**, as for Fly: it may lead to the boat that just left.
- **The boat appears at once**, without sailing across the map.
- One picture for every boat, as before (the game draws a summoned one as Necropolis's).
- Computer heroes don't cast it (7.10.11).

## How it is built

- **Data**: `summonBoat` on `SUMMON_BOAT` in `game/data/spells.json`: the chance, and whether a new boat is made, by skill level.
- **Rules**: `decideSummonBoat` (`game/heroes/adventure-spells.js`) makes the checks in the order above; `game/heroes/boats.js` has the water beside the hero, which boat comes and the ids of new boats.
- **Free tiles**: `heroRoutes.isClear` (`game/systems/hero-routes.js`): not taken and no event the hero would set off.
- **Saved fact**: `fact.boat.summoned` `{ heroId, boatId, tile }`. A new boat is `fact.entities.added` first, as a Shipyard's.
- **State**: a boat's `lastHeroId` in the `boats` slice, and through that hero its owner. A hero may have sailed several boats: any of them comes before other boats, the nearest first.
- **Tests** set the roll with `summonBoatRandom` in the app's config, and draw their map with `aScenario().withTerrain('gww', …)`.
- The cursor needs nothing: it is worked out again when the mouse comes back from the spell book.
- **Demo map**: Valeska knows the spell. The small lake is at x 4–8, y 28–29, its boat at (8, 28); the big lake's boat is at (59, 24).

## Scenarios (approved)

`tests/behavior/behavior.summon-boat.test.js` (new)

Which boat comes

- a hero next to water summons an empty boat to the water beside them
- the spell costs its spell points and no movement points
- a boat the player hasn't discovered yet comes too
- of two empty boats, the nearest comes
- of two equally near boats, the last one on the map's list comes
- the boat the hero last sailed comes, though another is nearer
- a boat with another hero aboard stays where it is, and an empty one farther away comes
- a boat a computer player's hero landed from stays where it is, and an empty one farther away comes

Where it comes

- the boat comes to the water north of the hero first, then clockwise (one case for each of the eight tiles)
- a water tile with an object, an empty boat, a hero at sea or an unused event on it is passed over
- with no free water beside the hero, "There is no place to put the boat." and the spell points are kept
- a hero in a boat is told they are "already in a boat" and keeps their spell points

When it fails

- the spell works 50% of the time without Water Magic and at Basic, 75% at Advanced and always at Expert
- when it fails, the message says the hero tried, the boat stays and the spell points are spent
- with no empty boat, a hero without Water Magic or with Basic is told there are none, and keeps their spell points
- with no empty boat, a failed try still says the hero tried and spends the spell points
- with no empty boat, a hero with Advanced or Expert Water Magic gets a new one
- with an empty boat on the map, a hero with Advanced Water Magic gets that one, not a new one

Afterwards

- the hero can board the summoned boat the same day
- a route planned before the cast is dropped
- after a reload the summoned boat is where it came
- after a reload the new boat is still there

# 7.10.10b Scuttle Boat, and the Sea Captain's Hat's spells

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Scuttle_Boat`, `List_of_spells`, `Spell`, `Tricks`, `Cursors`, `Sea_Captain's_Hat`, `Combination_artifact`, `Spell_scroll`, `Translation_Data/GENRLTXT.TXT`, `Translation_Data/SPTRAITS.TXT`) and an open-source engine's spell and artifact config and its code for the spell. In both, unless the line says otherwise:

- **Water, level 2**, 8 / 6 / 6 / 6 spell points (already in `game/data/spells.json`).
- **Aimed at a boat with nobody aboard**: the spell book closes and the next click on such a boat casts it.
- **It works** 50% of the time without Water Magic and at Basic, 75% at Advanced, always at Expert. The boat is then gone for good.
- **When it fails**: "%s tried to scuttle the boat, but failed." (`genrltxt` 337); the boat stays. That the spell points are spent all the same is the engine's; the wiki doesn't say.
- **Any player's boat**, not only the caster's: the wiki's `Scuttle_Boat`, `Spell` and `Tricks` pages speak of sinking enemy boats, and the engine doesn't look at whose it is. The spell's own description says "Destroys a boat you own".
- **A cursor of its own** over a boat it can sink (a ship going down).
- **The Sea Captain's Hat** gives Summon Boat and Scuttle Boat while worn, and casts both at Expert whatever the hero's Water Magic: they always work, Summon Boat makes a boat when there is none, and they cost the lower price (7 and 6). Expert is the engine's (its hat gives both at level 3) and the wiki's on `Combination_artifact`, listing what the hat brings to the Admiral's Hat; the wiki's page on the hat names no level.

Only the engine says:

- **The range**: 9 tiles left and right and 8 up and down from the hero, as Dimension Door. The wiki says only "in the visibility zone".
- It takes no movement points and needs none, has no limit of casts a day, and shows no message when it works. It can be cast from a boat.

Not settled:

- **A boat under the fog**: the wiki's "visibility zone" rules it out; the engine's config says the fog counts, but its check skips that for a hero.
- **Without a spell book**: the wiki says artifacts' spells can be cast on the map without one (it names scrolls, Tomes and the Spellbinder's Hat), and so does a comment in the engine's code. Here every artifact's spells need a book (`2026-12-05-spell-scrolls.md`).

Left out: the computer never casts it (wiki); the sound (10.4); the Admiral's Hat (7.8.15).

## Decided

- Any player's empty boat can be sunk.
- The boat must stand on a tile the player has explored; over any other tile the cursor is the arrow, so it gives nothing away.
- The hat needs a spell book, as scrolls and Tomes do here.
- Clicking anything else while aiming does nothing; Escape or a right-click stops aiming, as for Dimension Door.
- The caster's planned route is dropped when a boat sinks, as for Summon Boat. Another hero's route to it can't be followed: a stored path is checked again before the walk (`game/systems/movement-system.js:12`).
- The cursor is our own pixel art.

## How it is built

- **What an aimed spell does to a tile** is one function, `aimedSpellAt` (`game/heroes/adventure-spells.js`): it returns the outcome and its cursor, or nothing. The casting and the cursor modules both ask it, so a new aimed spell is added there.
- **An artifact's spells at Expert** are its `expertSpells` (`game/data/artifacts.json`): they are in the book while it is worn, and `spellSkillLevel` (`game/heroes/spell-book.js`) gives Expert for them. A spell given at the hero's own level stays in `spells`.
- **The roll** is `scuttleBoatRandom` in the app's config.
- **A sunk boat** is saved as `fact.entity.removed` with the boat's id, with no new event; `boatsSlice` drops it. A new boat never takes its id.
- **Tests**: `behavior.scuttle-boat.test.js`, and "spells at Expert" in `behavior.artifacts-spells.test.js`.
- **On the demo map** the hat lies at (7, 31), three tiles from the small lake's boat at (8, 28).

# 7.10.10c Water Walk (planned)

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Water_Walk`, `Fly`, `Terrain`, `Boots_of_Levitation`, `Tricks`, `Restoration_of_Erathia_Manual`, `Translation_Data/SPTRAITS.TXT`, `GENRLTXT.TXT`) and an open-source engine's spell config, pathfinder and hero movement code. In both, unless the line says otherwise:

- **Water, level 4**, 12 / 8 / 8 / 8 spell points; the costs, texts and Mage Guild chances are already in `game/data/spells.json`.
- **Lasts one day**, until the hero's next day starts.
- **Over water only**, on foot: rock and objects still block the way. Movement on land doesn't change.
- **Penalty over water**: 40% without Water Magic and at Basic, 20% at Advanced, none at Expert. (The manual words it as moving "up to 60%" and "80%" of the hero's movement; it does the same for Fly, where we follow the wiki too.)
- **Ends on land**: "You must end your movement on dry land." (the spell's text); the wiki adds "an unoccupied location". A lake too wide for what is left today can't be crossed.
- **No text of its own** for a refusal or for casting: `GENRLTXT` has none.

Only the engine says:

- It is cast at once from the book, takes no movement points and has no limit of casts a day.
- Nothing can be visited or attacked from the water, and no boat boarded from it: the hero has to be on land.
- A water tile guarded by a monster at sea, or with something blocking on it, can't be walked over.
- Whatever else lies on the water under the route isn't visited.
- A stop asked for over the water waits until the hero is on land.

The sources disagree, or only one says:

- **Water under the fog**: the wiki's `Terrain` page says the hero can walk or fly over unexplored water when both shores are explored. The engine doesn't let them, and Fly here doesn't either.
- **Landing on a shore tile a monster guards**: the engine gives no route there from the water. The wiki doesn't say, except that Horn of the Abyss makes a hero land and fight first before taking a guarded object.
- **Cast in a boat**: the engine allows it. The wiki rules out Fly in a boat and says nothing of Water Walk.
- **Which step pays the penalty**: the engine takes it on the step onto a water tile, as a share of the cost of the tile left; the wiki's table for Fly takes it on the step off water.

## Decided

- **The penalty is on steps off water**, 140 / 120 / 100 and × √2 on a diagonal, as for Fly (agreed with the user then). The step from the shore onto water costs what the shore's terrain does.
- **Objects on water** are walked around, those a boat would sail onto (Buoy, Whirlpool) too.
- **An event on water** the route goes over doesn't happen, as under a flying hero.
- **With Fly cast too**, the hero flies, and pays the lower of the two penalties off water.
- **The planned route is dropped** on casting, as for Fly.
- **Computer heroes** don't cast it (7.10.11).

To confirm with the user (what the plan assumes):

- Unexplored water can't be crossed.
- A guarded shore tile can be landed on, and the battle starts, as walking or flying there does.
- It can be cast in a boat, for its spell points, with no effect at sea. It is no use after landing either, as landing takes the rest of the day.

## A bug found on the way

A click or key that stops a walk also stops a **flying** hero over a lake: they stay on the water (`walk` in `game/systems/movement-system.js:375` stops after any step). Seen in a throwaway test: a stop in the first step of a flight over two water tiles leaves the hero on the first. Water Walk would do the same, so this part fixes both: the hero goes on to the first tile they can stand on. In the copy, `canStandOn(currentTile) && !isTakenByOther(currentTile, hero)` beside `isStopRequested` was enough.

## Building it

- **Data**: `"waterWalk": { "penalty": [40, 40, 20, 0] }` on `WATER_WALK` (`game/data/spells.json:259`), as `fly` has.
- **Casting**: `canCastOnMap` and a function beside `flightOf` (`game/heroes/adventure-spells.js:37`, `:54`); `castLastingSpell` and `cast` (`app/heroes/modules/adventure-spells.module.js:183`, `:265`). No new event: the cast fact carries `waterWalk`, as it does `flight`.
- **State**: `waterWalk` on the hero in `game/heroes/state/hero-details.js`, set by `castAdventureSpell` and cleared by `forgetAdventureCasts`, beside `flight`.
- **Costs**: `straightStepCost` (`game/heroes/movement-rules.js:44`) and `movementOf` (`:115`), passed through `stepCost` and `chargeSteps`.
- **Routes**: `heroMovement`, `getStepCost`, `chargeSteps`, `maxCostOnNewDay` (`game/systems/hero-routes.js:153-207`): only today's steps, and nothing in a boat. In `game/systems/movement-system.js`: `canCross` (`:122`), `routeRules` (`:128`), and `firstStopStep`, which must pass over water tiles but not land ones: on land the hero meets guards and events as usual, unlike a flying one. `garrisons.module.js:135` needs nothing, as the hero isn't flying.
- **Refactor first** (small, its own commit): the route search knows only flying, through `getFlightPoints` and `canFlyOver`. Have `hero-routes.js` hand the movement system one description of today's crossing instead (the points it has, which tiles it crosses, whether it passes over guards and objects), null for a hero on foot. Water Walk is then a second description rather than a second set of checks beside each of Fly's. `behavior.fly.test.js` covers it.
- **Tests**: `behavior.water-walk.test.js` (new), with `castSpellFromMap` (`adventure-spells.utils.js`), `withTerrain`, `aBoat`, `anEvent`; `behavior.fly.test.js` for the bug, with `movementStepDelayMs` and `waitMs` as `behavior.stop-walk.test.js` does.
- **Demo map**: teach Valeska the spell. The small lake's row y = 29 is free water from x 4 to 8, between free land at (3, 29) and (9, 29).
- **Screenshots**: the route over the lake, before and after the cast, and a recording of the walk.

Tried in a throwaway copy, without the refactor: the crossing, its costs, the lake too wide for today, the guarded strait and shore, boats, an event on water, both spells, the fog, the reload and the stop worked as described, and the tests of Fly, boats, Summon Boat, the cursor, stopping a walk and computer turns passed.

Left for later: the Boots of Levitation, Water Walk at Expert while worn (7.8.15); computer heroes (7.10.11); the sound (10.4).

## Scenarios (waiting for approval)

`tests/behavior/behavior.water-walk.test.js` (new)

Casting

- the spell costs 12 spell points, 8 with Basic Water Magic, and no movement points
- a route planned before the cast is dropped
- a hero in a boat can cast it too, and sails on as before

Walking over water

- a hero crosses a lake and stops on the far shore
- a route can't end on water
- rock and objects on land still block the way
- the route goes around a boat or an object on the water
- the route doesn't go through water guarded by a monster at sea
- the route doesn't cross unexplored water
- an event on water under the route doesn't happen
- an event on land on the way still happens

Costs

- a step off water costs 140 with no Water Magic or Basic, 120 at Advanced and 100 at Expert
- with Fly cast too, a step off water costs the lower of the two penalties

Landing

- a lake too wide for today's movement points has no route across
- when the route goes on for more days, only the steps on land after today are left for them
- landing next to a monster starts the battle
- a monster with only water around it can't be attacked from the water
- a boat can't be boarded from the water, only from the shore
- a stop asked for over the water takes effect on the first tile of land

Afterwards

- the next day water has no route again
- after a reload the hero still crosses the lake

`tests/behavior/behavior.fly.test.js`

- a stop asked for over a lake takes effect where the hero can land

# The later parts, as read so far

Read on the wiki's pages and in the same engine while planning 7.10.10a; checked again when each is planned.

- **Holes**: a boat can't land on a tile with a hole; a hero can board a boat from one.
- **Digging in a boat**: "Try looking on land!" (`genrltxt` 60).
