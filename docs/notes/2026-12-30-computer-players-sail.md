# Computer players sail (planned 2026-12-30)

Roadmap 7.10.11, work order 61, the last of the boats. Computer heroes use boats to get to what they can't walk to. The boats' own rules are in `2026-12-26-boats.md`, how a computer hero chooses in `2026-11-15-ai-decision-making.md`, and its trips through monoliths, which this follows, in `2026-12-25-monoliths.md`.

## The parts

Each a PR of its own that leaves the game playable:

- **7.10.11a Sailing to what they know of** (below): a computer hero boards an empty boat, sails, and lands for a target its owner has explored.
- **7.10.11b Exploring by sea** (below): with no target left, sailing to water and shores that show unexplored tiles, and boarding a boat to do so.
- **7.10.11c Shipyards** (below): flagging the map's Shipyards and Lighthouses, and buying a boat in a town or at a Shipyard when there is none to board.
- **7.10.11d Danger at sea** (below): where an enemy hero can attack at sea and from the shore, no longer counting the shore an enemy could only land on, and fleeing by boat. Going back to defend a town by boat is left out, as landing ends the day.
- **7.10.11e Summon Boat** (below): a computer hero with no boat to board casts it, a boat bought at a Shipyard belongs to its buyer, and what Navigation is worth to a computer hero.
- **7.10.11f Water Walk** (below): a computer hero casts it to cross water on foot that day.

## What the sources say

- **No source describes how the original's computer players choose to sail.** The wiki's `AI_Behavior`, `Difficulty_level`, `Boat`, `Shipyard` and `Summon_Boat` pages and the original's changelogs don't mention it, and a web search found nothing.
- **They do sail and use Shipyards**: the Horn of the Abyss changelog on the wiki lists fixes to computer heroes boarding, landing and counting on Shipyards. That expansion is built on the original's program, but the list may include its own changes.
- **An open-source engine's computer** plans one route over land and sea: any empty boat on the way can be boarded, and a Shipyard it may use and can pay counts as a boat waiting there.
- The rules of boarding and landing (the rest of the day's movement points, a clear shore tile without a hole) are built and were checked in `2026-12-26-boats.md`.

So how the computer weighs a crossing is **our own rule**, in line with 8.4.8.

## What happened before 7.10.11a

Tried on 2026-12-30 in a copy of the app, a 30 by 4 map with water six tiles wide and the blue hero's four turns played:

- Ashore, with an empty boat at the shore and a mine across: the hero never moves.
- At sea, with a Wood pile four tiles inland: the hero stays in the boat. It can plan a route to the shore, but not past it.
- At sea in the fog: it lands to explore, and doesn't use the boat again.

From reading: `routeCost` (`game/systems/hero-routes.js:236`) charges a route with endless movement points, and boarding or landing takes all that are left (`chargeSteps`, `game/heroes/movement-rules.js:108`). So such a route costs `Infinity`, every landing scores 0 and which one is taken doesn't depend on what it shows. Costing the days instead mends this too.

# 7.10.11a Sailing to what they know of (built)

## Rules

- **Targets** are those a computer hero has today (`openTargets`), now also at sea or across it: taken by route from the hero, to a boat, over the water, and from a landing tile on.
- **Boats**: any empty boat the hero can walk to, whoever left it, as for the player's heroes.
- **Worth over days**, as 8.4.8. A crossing's days are the days to the boat, the day of boarding counted whole; the days at sea at the hero's movement points at sea, the day of landing counted whole; and the walk on. A target ashore therefore usually wins, and a boat is taken when what is across is worth the days.
- **Where it lands**: the explored shore tile that makes the whole way cheapest, not the nearest shore. Not next to a monster that would attack on landing.
- **Danger**: a boat or landing tile where a stronger enemy hero could reach the hero next turn is left out, as the hero has to spend the night there. The target itself is weighed as today.
- **Each day it chooses again**, so a hero at sea may change its mind; one with nothing to go to stays in its boat, as today.
- **Not in this part**: exploring at sea, beyond the landing to explore it does today; it doesn't board to explore.

## Building it

- **`game/heroes/computer-boats.js`** (new), beside `computer-monoliths.js`: `weighCrossings(decision, { openTargets, worthOf, risk, scoreToBeat })` gives candidates of the same shape as `weighMonoliths` (`computer-monoliths.js:68`): `{ target, tile, path, cost, score }`, with `path` the first leg only (to the boat, or to the landing tile). `bestTarget` (`game/heroes/computer-heroes.js:393`) adds them to `tripsBeating`. No new event, command or saved fact: a leg is an ordinary `command.move.requested`.
- **Routes from a boat the hero isn't in yet**: `standingAt` (`hero-routes.js:28`, `:88`, `:163`; `computer-players.module.js:104-125`) gains `aboard` and the maximum movement points there. `isHeroAboard` (`hero-routes.js:92`) asks it first, and `arrivalContext` (`:264`) passes it on, as `entity-behaviors/boat.js:7` reads the state itself.
- **Movement points** ashore and at sea: `fullMovementPoints` and `fullMovementPointsAtSea` (`game/heroes/movement-points.js:41`, `:52`). Days: `travelDays` (`hero-routes.js:242`), which already ends a day on boarding and landing.
- **Searches**: one from the hero, one over the water, one over the land beyond, each for all targets. The last has many starting tiles, so `findPaths` (`engine/pathfinding.js:195`) takes several starts, each with its cost so far, instead of being run once per landing tile. `planRoutes` (`game/systems/movement-system.js:232`) passes them on. As with monoliths, no search is made when the best worth over the days to the boat can't beat `scoreToBeat`.
- **Landing tiles**: explored tiles where `boardingOrLanding(tile).lands` holds (holes are left out already), with no guards.
- **Measured** in Chromium on the demo map with no fog, the most a computer turn holds the page in one go over five days: 526 ms before and 575 ms after on a day whose boats are too far to matter, 487 and 636 ms on one when a crossing is weighed. The walk to the boats was the slow search, so it stops where no target could still beat the best one found without a boat.

## Refactor first

`routeCost` is used only by the computer (`computer-weighing.js:39`, `monolith-trips.js:64`). In a first commit, make boarding and landing cost the rest of the day instead of `Infinity`, and let `findPaths` start from several tiles with a cost each. The first changes where a computer hero who explores from a boat lands, and scenario "lands where it sees the most" covers it. The second changes nothing seen, and gets a unit test beside the ones in `engine/`.

## Tests

Helpers there: `computer-monoliths.utils.js` (`aMapWithWalls`, `aBlueHero`, `aRedHero`, `aPile`, `setupApp`, `startBlueTurn`, `expectBlueHeroAt`), `computer-attack.utils.js` (`endTurn`, `RIGGED_CREATURES`), `aBoat()`, `aMine()`, `WATER` in `terrain-codes.js`. `aMapWithWalls` needs a sibling with water in place of rock. A hero who starts at sea has an `aBoat()` on its tile. Also run `behavior.{boats,computer-*,summon-boat,lighthouses,map-shipyard,cursor,fly}.test.js` and `tests/architecture`.

`tests/behavior/behavior.computer-boats.test.js` (new)

- going across
  - given a mine across the water and an empty boat at the shore when blue's turns pass then its hero sails there, lands and flags the mine
  - given a boat too far to reach in one day when blue's turns pass then its hero gets to it on the next day and boards it
  - given a pickup on the water when blue's turns pass then its hero boards the boat and takes it
  - given a weaker red hero across the water when blue's turns pass then its hero lands and attacks them
  - given a pile on its own side and one of the same worth across when blue's turn comes then its hero takes the one on its own side
  - given mountains between the near shore and the mine when blue's turns pass then its hero lands on the shore the mine can be reached from
- staying ashore
  - given nothing to go to across the water when blue's turn comes then its hero leaves the boat alone
  - given a mine across the water that no shore leads to when blue's turn comes then its hero leaves the boat alone
  - given a stronger red hero who could reach the boat next turn when blue's turn comes then its hero doesn't board it
  - given two blue heroes and one boat when blue's turn comes then only one of them boards it
- at sea
  - given a hero who starts at sea and a pile inland when blue's turns pass then they land and take it
  - given a monster too strong for the hero beside the nearest shore tile when blue's turns pass then they land out of its reach
  - given a hero at sea with unexplored land on both shores when blue's turn comes then they land where they see the most
  - given a hero at sea when the page reloads then they still land and take the pile

`engine/pathfinding.test.js`

- given several starts with different costs so far when routes are searched then each goes from the start that makes it cheapest

# 7.10.11b Exploring by sea (built 2026-12-31)

## What happens today

Tried on 2026-12-31 in a copy of the app, in the fog, on small maps with a strip of water, 4 to 8 of blue's turns played:

- Ashore, with its own side explored and an empty boat at the shore: the hero never moves again.
- At sea with open water ahead: it doesn't sail on. It turns back, lands on the shore it knows, explores the last tiles there and stays.
- Only shore tiles count as places to explore from when the hero is in a boat, as `emptyExploredTiles` leaves out water (`map.isPassable`).

## What the sources say

- **No source describes how the original's computer players explore the sea.** The wiki's `AI_Behavior` page says only that an Explorer "will sequentially explore the map", and its `Boat` and `Whirlpool` pages don't mention the computer. A web search found nothing either.
- **An open-source engine's computer** scores water tiles as it does land ones: the hidden tiles seen from there, squared, over the movement the way costs, boarding included. A whirlpool with an exit it can't see is a reason to go in, worth 50 hidden tiles.

So this is **our own rule** again, the one of 8.4.8b carried over the water.

## Rules

- **When**: as today, only with no target left, on its own side or across the water.
- **Where to**: explored, empty tiles that would show the hero's owner something new, now water as well as land. Scored as in 8.4.8b: the unexplored tiles in the hero's sight from there, squared, over the days of the whole way.
- **By boat**: the days count as in 7.10.11a, with the day of boarding and the day of landing counted whole. So a hero explores its own side first, unless little is left to see there, and sails past a shore that shows less than the open water does.
- **After landing** it explores on foot, and boards again when the water or another shore shows more for the days.
- **Danger** as in 7.10.11a: no boarding or landing where a stronger enemy hero could reach it next turn.
- **Nothing left to see**: it stays where it is, in its boat if it is in one.
- **Whirlpools are left alone** (agreed): going in costs half of the weakest stack, and the computer can't yet plan the way back through one. A sea reached only by whirlpool then stays unexplored.
- **Not weighed**: how little there is to see. A hero with nothing else to do sails out even for a few tiles, as it walks for them today.

## Building it

- **Exploring has its own file**, `game/heroes/computer-exploring.js`: `placesToExplore`, `revealWorth`, and `emptyExploredTiles`, which `safeTilesToday` in `computer-heroes.js` uses too. `computer-monoliths.js` keeps `monolithsToExplore`.
- **Water tiles**: `placesToExplore` also takes explored water tiles. `safeTilesToday` keeps to land: fleeing by boat is 7.10.11d. Water a hero ashore can't get to costs only the look at the tile, as the route search finds no way there.
- **Crossings**: `bestPlaceToExplore` in `computer-heroes.js` passes the places to explore to `weighCrossings` (`game/heroes/computer-boats.js`) as its `openTargets`, with `revealWorth` as `worthOf` and no `risk`.
- **No new event, command or saved fact**, and no data or screen changes.
- **Tried** in that copy: with these two changes the hero sails out, lands, explores inland and comes back to its boat, and the tests of computer heroes, boats and whirlpools listed below pass, but for one in `behavior.summon-boat.test.js` (below).
- **Measured** in Chromium on the demo map with only the heroes, the blue player's own objects, obstacles, boats and whirlpools left on it, so that blue's heroes explore all the time, one of them starting beside a boat: over 14 days a decision took 94 ms on average and 280 ms at most before, 106 and 311 ms after. On the demo map itself blue's heroes have targets for a long time, so exploring by sea is rarely seen there. Screenshots and the recording need a scenario of their own.

## Tests

In `tests/behavior/behavior.computer-boats.test.js`, with its helpers and `withFogOfWar(true)`. Blue's hero sees 5 tiles, so a strip of water wider than that hides the far shore. Also run `behavior.computer-{turns,weighing,monoliths,monolith-threats,threats,objects,grail}.test.js`, `behavior.{whirlpools,summon-boat}.test.js` and `tests/architecture`.

- exploring by sea
  - given its own side explored and a boat at the shore when blue's turns pass then its hero boards the boat and sails out
  - given much unexplored land on its own side and a boat at the shore when blue's turn comes then its hero explores the land first
  - given a pile on its own side and unexplored water when blue's turn comes then its hero takes the pile first
  - given a hero at sea with open water ahead and a known shore behind when blue's turn comes then they sail on
  - given a mine hidden across the water when blue's turns pass then its hero finds it, lands and flags it
  - given unexplored land across the water when blue's turns pass then its hero lands and explores inland
  - given a hero who has explored the land they sailed to when blue's turns pass then they board their boat again

One test's setup changes, `behavior.summon-boat.test.js:188` (a boat a computer player's hero landed from): its enemy hero lands only to explore, and now sails on along the water instead. A pile ashore at (14, 0) gives it a reason to land, and what the test checks stays the same. Tried in the copy: it passes.

Already covered: a boat in a stronger hero's reach, landing where the hero sees the most, and a reload partway (7.10.11a's tests, which go through the same code).

# 7.10.11c Flagging Shipyards and Lighthouses, and buying boats (built 2026-12-31)

## What happened before

Before this part, a computer hero passed by Shipyards and Lighthouses, as `COMPUTER_HERO_TARGET_KINDS` (`game/heroes/computer-heroes.js:69`) has neither, and nothing but the Shipyard window asks for a boat. So a computer player with no empty boat to walk to never leaves its shore. A computer town may build its Shipyard, last of all, but gets nothing from it.

## What the sources say

- **No source describes how the original's computer players use Shipyards.** Checked again on 2026-12-31: the wiki's `AI_Behavior`, `Difficulty_level`, `Shipyard`, `Lighthouse`, `Boat` and `Navigation` pages, and a web search.
- **An open-source engine's computer** counts each Shipyard it may use as a boat waiting on its water. It gives a visit to a Shipyard a worth of 1000 and to a Lighthouse 500. It buys the boat when its hero gets there, from what it hasn't set aside for something else, and when it is short it can make the price something to save for.
- **The rules of buying** are built and were checked in `2026-12-26-boats.md`, and read again on the wiki: 1000 gold and 10 wood; the owner needs no hero there; only the first clear water tile in the Shipyard's order counts, and any boat on it blocks the Shipyard.

So when the computer buys is **our own rule**.

## Rules

- **Flagging**: a Shipyard or Lighthouse its owner doesn't have, neutral or an enemy's, is a target like a mine, worth 1000 and 500. One on the water is a target for a hero in a boat. A Shipyard with no water for a boat is not a target.
- **Where it buys**: in its own towns with a Shipyard and at the map's Shipyards it owns, visited or not, under the player's rules.
- **When it buys for something it knows of**: with nothing left to go to on its own side or with a boat that is already there, and when what the hero could get to with the new boat is worth more altogether than the boat: 3500, the 1000 gold and 10 wood at the resource prices. So a gold mine (5000) across the water is enough, and one pile of wood is not. This comes before exploring.
- **When it buys to explore**: with nothing left to go to or explore otherwise, and none of its owner's heroes at sea.
- **What it pays with**: what is left after the day's building and what is kept for the next one, as for recruits and objects. Nothing is saved for a boat.
- **The boat is bought on the day the hero boards it**, just before the hero's move. Until then the hero walks to the shore beside its tile. So no boat waits for someone else to take, and the buyer's colour isn't needed yet.
- **Danger** as in 7.10.11a: no boat where a stronger enemy hero could reach the hero that night.

**What follows from paying for buildings first**: a computer player starts with 7500 gold and 10 wood, just enough wood for one boat, and its town usually spends some on the first day. In the trial below, blue with a Castle town had 5 wood left after its first building and none on day 3, and never bought. It needs a sawmill or piles of wood first. One without a town buys at once.

## Building it

- **Targets**: `SHIPYARD_VISIT` and `LIGHTHOUSE_VISIT` (`game/heroes/interaction-kinds.js:19`, `:10`) in `COMPUTER_HERO_TARGET_KINDS` and `isWorthGoingTo` (`computer-heroes.js:69`, `:208`), asking `shipyardOwner` and `lighthouseOwner` (`state/map-objects.js:490`, `:494`); their worth in `WORTH_OF_KIND` (`computer-worth.js:293`). The visits already flag for any player and open windows only for the viewing one (`shipyard.module.js:100`, `lighthouses.module.js:20`).
- **Boats on offer**: `computer-players.module.js` passes `decideComputerHeroMove` the boats the owner's towns and Shipyards can build now, `boatsForSale`, as `{ id, tile }` with the builder's id.
- **Buying has its own file**, `game/heroes/computer-boat-buying.js`. It weighs each boat on its own, with `weighCrossings` from `computer-boats.js`, adds up the worths of the distinct targets that boat leads to and compares them with `resourcesWorth(BOAT_COST)`.
- **Routes to a boat that isn't there yet**: `routesOf` takes `offeredBoats`, which `game/systems/hero-routes.js` lets a hero board as if they were there. The danger map is built anew with them, as an enemy only reaches the tile if there is a boat to board.
- **Order**: `bestTarget` in `computer-heroes.js` tries what the hero can already get to, then a boat for what it knows of, then exploring, then a boat to explore.
- **Buying**: the move has `buysBoatAt` when the hero boards today; the module sends `command.shipyard.build.requested`, then the move, and the shipyard module checks the owner, the tile and the price again. Otherwise the path is cut before the boat's tile.
- **No new event, command or saved fact.** The module's `produces` gains the command.
- **Measured** in Chromium on a 64 by 64 map with no fog, two blue heroes and 80 piles, all across the water: the most a computer turn holds the page in one go was 981 ms with a boat to buy, and 810 ms before with an empty boat on the same tile. One run each. With anything to go to on the hero's own side no boat is weighed for buying.

## Refactor first

Whether a town or Shipyard can build a boat now (its tile, what blocks it, who may use it) was worked out inside `shipyard.module.js`. Moved to `game/heroes/shipyard.js` as pure functions in a first commit, so the computer asks the same rule. Nothing seen changes; `behavior.town-shipyard.test.js` and `behavior.map-shipyard.test.js` cover it.

## Tests

`tests/behavior/behavior.computer-shipyards.test.js` (new). The map helpers in `behavior.computer-boats.test.js` (`aSeaMapWith`, `aMapWith`, `playBlueTurns`, the tiles) moved to a shared `computer-boats.utils.js`; the definitions in `computer-monoliths.utils.js` gain `shipyards` and `lighthouses`. A computer player's starting resources can't be set (`starting-resources.js:13`), so "can't pay" uses two heroes and the 10 wood for one boat. Read the boats with `readBoatTiles`, flags with `readOwnerFlags`.

- flagging
  - given a Shipyard nobody owns when blue's turn comes then its hero flags it
  - given a red Shipyard when blue's turn comes then its hero flags it
  - given a Lighthouse nobody owns when blue's turn comes then its hero flags it
  - given a Lighthouse on the water and a hero at sea when blue's turn comes then its hero flags it
  - given a Shipyard with no water around it when blue's turn comes then its hero stays where it is
- buying a boat
  - given a mine across the water and blue's own Shipyard when blue's turns pass then its hero sails over in a new boat and flags the mine
  - given a mine across the water and a Shipyard nobody owns when blue's turns pass then its hero flags the Shipyard and sails to the mine
  - given a mine across the water and a Shipyard in blue's town when blue's turns pass then its hero sails to the mine
  - given a Shipyard too far to board at today when blue's turns pass then the boat appears only on the day its hero boards it
  - given piles across the water worth more together than a boat when blue's turn comes then its hero buys one
  - given its own side explored and nothing it knows of across when blue's turn comes then its hero buys a boat to explore
  - given a hero who has just bought a boat when the page reloads then they still sail to the mine
- not buying
  - given a single pile across the water when blue's turn comes then no boat is bought
  - given an empty boat its hero can board when blue's turn comes then no boat is bought
  - given two heroes and wood for one boat when blue's turn comes then only one boat is bought
  - given a town that spends blue's wood on a building when blue's turn comes then no boat is bought
  - given unexplored land on its own side when blue's turn comes then its hero explores it and buys no boat
  - given another blue hero at sea and nothing known across when blue's turn comes then no boat is bought to explore
  - given a stronger red hero who could reach the new boat next turn when blue's turn comes then no boat is bought

Also run `behavior.computer-*`, `behavior.{boats,town-shipyard,map-shipyard,lighthouses,summon-boat,whirlpools,cursor,fly}.test.js` and `tests/architecture`.

# 7.10.11d Danger at sea (built 2026-12-31)

## What happened before

Tried on 2026-12-31 in a copy of the app, on small maps with no fog, a blue hero with 5 Knights and a red one with 20:

- **A shore an enemy in a boat could land on counts as in its reach**, though landing ends the day. Blue's hero on the shore walks inland from a red one in a boat, and doesn't board a boat for a mine across the water when red could land on the far shore.
- **The water an enemy ashore could attack doesn't count.** Blue's hero in a boat at the shore stays beside a red hero ashore, and sails to a pile at the shore in red's reach. Only a tile with an empty boat counts, as the enemy could board there.
- **A hero never flees over water.** With no safe tile on land it stays where it is, with a boat beside it or open water behind it.

## What the sources say

- **Boarding and landing** take the rest of the day (wiki, `Boat`, read again on 2026-12-31; an open-source engine's source).
- **A hero in a boat can't attack a hero or enter a town ashore**: it has to land first (the engine; the wiki doesn't say). A hero ashore can attack one in a boat (the wiki's `Combat` page, in its ship's deck battlefield; the engine). Both are built (7.10.3a, `2026-12-26-boats.md`).
- **No source describes how the original's computer players judge danger at sea** or flee by boat. The wiki's `AI_Behavior` page doesn't mention boats or danger.
- **The engine's computer** plans every enemy hero's routes over land and sea alike, several days ahead, and weighs the danger by the day it comes. Ours looks one turn ahead (8.4.7), so what it does at sea is **our own rule**.

## Rules

- **From a boat**, an enemy hero reaches next turn the water it can sail to, and no land. So a hero ashore and a town are safe from it until it has landed.
- **From the shore**, it reaches the water next to the land it can walk to, whether or not a boat is there: it could attack a hero in a boat there. This counts through a monolith too.
- **Everything that asks for danger uses this**: targets, exploring, boarding, landing and buying a boat.
- **Fleeing** from a stronger hero stays as in 8.4.7, to the nearest safe place by what the way costs today, now also:
  - from the shore, an empty boat the hero can board today;
  - from a boat, safe water. It could already land.
- **A boat is a late choice**: boarding and landing cost all the movement points left that day, so a safe tile the hero can walk or sail to with points to spare comes first.
- **No boat is bought to flee.**

## Left out

- **Defending a town by boat.** A hero goes back to a town only when it gets into it today (8.4.7), and one who boards or lands gets no further that day. It would take a computer that looks two turns ahead.
- **An enemy who could land today and attack tomorrow** isn't a danger until it has landed. The computer then still has its own turn to answer, as with an enemy who comes on foot.
- **Enemies through a whirlpool, or casting Summon Boat or Water Walk**: not counted. A hero already walking on water today is.

## How it's built

- **The reach**: `createDangerMap` (`game/heroes/computer-threats.js`) asks only for the water tiles for an enemy hero aboard. For one ashore, on foot or from a monolith's exit, every water tile is offered as a boat to board, so a route may end there.
- **Offered boats are a lookup**: `routesOf` takes `offeredBoatIdAt(tile)`, which replaces the list `offeredBoats` of 7.10.11c.
- **Buying a boat** no longer needs a danger map of its own, as the new boat's tile counts without it.
- **Fleeing**: `placesToFleeTo` (`game/heroes/computer-heroes.js`) adds water for a hero aboard, and empty boats for one ashore.
- **`map.isWater(tile)`** (`engine/map.js`) says whether a tile is water. The files this part didn't touch still write it out.
- **Measured** in Chromium, the most a computer turn holds the page in one go over five days, two runs each: on the demo map with no fog 930 and 805 ms before, 839 and 719 ms after; on a 64 by 64 map with a sea 48 tiles wide, 80 piles on it, three blue heroes and two stronger red ones, 1061 and 1174 ms before, 1104 and 1133 ms after.

## Tests

Helpers: `computer-boats.utils.js` (`aMapWith`, `land`, `water`, `boatAt`, `mineAt`, `aBlueHeroAtSea`), `computer-monoliths.utils.js` (`aBlueHero`, `anotherRedHero`, `aPile`, `aTwoWayPairAt`, `KNIGHTS`, `startBlueTurn`, `expectBlueHeroAt`). A hero of Knights walks 16 tiles a day there and sails 15. A second `aBoat()` needs its own id.

`tests/behavior/behavior.computer-sea-threats.test.js` (new)

- an enemy in a boat
  - given a stronger red hero in a boat who could land beside blue's hero when blue's turn comes then its hero stays on the shore
  - given a mine across the water and a stronger red hero who could land on the far shore when blue's turn comes then its hero boards its boat
- an enemy ashore
  - given a pile on the water beside a shore a stronger red hero can walk to when blue's turn comes then its hero at sea leaves the pile
  - given a stronger red hero who could come through a monolith to the shore beside blue's boat when blue's turn comes then its hero sails out of reach
- fleeing by boat
  - given a stronger red hero ashore beside blue's boat when blue's turn comes then its hero sails out of reach
  - given a stronger red hero in a boat and open water behind when blue's turn comes then its hero sails out of reach
  - given a stronger red hero in a boat and no safe water when blue's turn comes then its hero lands
  - given no safe land and a boat out of red's reach when blue's turn comes then its hero boards it
  - given a safe tile on land nearer than a boat when blue's turn comes then its hero walks there
  - given no safe land and a boat in red's reach when blue's turn comes then its hero doesn't board it

The last two passed before too, and guard the new choice. Each was seen red by breaking the code.

Already covered: a town's defence and fleeing on land (`behavior.computer-threats.test.js`), a boat in a stronger hero's reach (`behavior.computer-boats.test.js`), a new boat in one's reach (`behavior.computer-shipyards.test.js`). Also run `behavior.computer-*`, `behavior.{boats,town-shipyard,map-shipyard,lighthouses,summon-boat,whirlpools,cursor,fly}.test.js` and `tests/architecture`.

## Left for later

Defending a town by boat, buying a boat to flee, and enemies through a whirlpool or casting Summon Boat or Water Walk ("Left out" above); 7.10.11f; saving for a boat before a building (8.4.11); computer heroes at banks at sea (7.13, 8.4).

# 7.10.11e Summon Boat (built 2026-12-31)

## What happened before

- A computer hero never cast a spell on the map: `computer-players.module.js` sent no cast command. It can know Summon Boat, from its Mage Guild or a scenario.
- A boat bought at a Shipyard and not sailed yet counts as nobody's (`fact.entities.added` leaves `lastHeroId` null, `game/state/core-slices.js:230`), so another player's hero could summon it away.
- A computer hero's routes already count its Navigation (`fullMovementPointsAtSea`), but the skill's `worth` is 0 in `game/data/secondary-skills.json`: it is learnt on a level-up only when every offer is worth 0 (the first is taken then), and a Witch Hut known to teach it is passed by.

## What the sources say

- **Whose a boat is** (the wiki's `Summon_Boat`): "one of your hero's" if any of your heroes landed from it or summoned it, or if you bought it in a shipyard. An enemy's can't be summoned.
- **The original's computer casts Water Walk**: the wiki's `Water_Walk` page lists a bug, "AI could fly using the Water Walk spell". Nothing says when it casts it.
- **No source says whether it casts Summon Boat**, or what Navigation is worth to it. Checked on 2026-12-31: the wiki's `AI_Behavior`, `Summon_Boat`, `Navigation`, `Boat` and `Shipyard` pages, and a web search.
- **An open-source engine's computer** plans with Summon Boat only where it always works and makes a new boat (Expert), counting a boat on the one tile it would come to from each place on the shore. It plans Water Walk and Fly into its routes. It rates Navigation among the worst skills for its main heroes, with Mysticism, Estates and five others, and gives it nothing for the rest.
- The spell's own rules are built and were checked in `2026-12-30-boat-spells.md`.

So when the computer casts it is **our own rule**.

## Rules

- **When**: where it would think of buying a boat (7.10.11c), and before buying: with nothing left to go to on its own side or with a boat that is already there; and again with nothing left to explore otherwise. Any target across the water is enough, as the boat costs no gold. To explore, it may cast even with another of its owner's heroes at sea.
- **At any skill level.** When the chance fails it tries again while it has the spell points, and goes on the next day if it still has or regains them.
- **Only when a boat can come**: at Advanced and Expert always, as one is made. Without Water Magic and at Basic only when its owner has explored the tile of an empty boat that may come, so it doesn't use a boat it can't know of.
- **On the day it boards**: until then it walks to the shore it will cast from. The boat comes to the first free water tile around that shore tile, and only that one counts.
- **Not from an Anti-Magic Garrison**, where no spell can be cast.
- **Danger** as in 7.10.11a: no boat where a stronger enemy hero could reach the hero that night. It isn't cast to flee.
- **The player reads no message** when a computer hero's cast fails.
- **A bought boat is its buyer's** until a hero sails it; then it is that hero's player's, as today. This holds for every player's Summon Boat. Boats bought in older saves whose fact names no player stay nobody's.
- **Navigation stays worth 0**: it would take one of the eight skill slots.

## How to build it

- **Choosing** goes in a new file, `game/heroes/computer-boat-summoning.js`, beside `computer-boat-buying.js`. `bestTarget` (`game/heroes/computer-heroes.js`) tries it before `bestTripWorthABoat`, and `bestPlaceToExplore` before `bestExplorationInNewBoat`.
- **Places to board**: for each shore tile the hero can reach (`exploredShore` in `computer-boats.js`), the tile the boat would come to. The hero must board from that shore tile, so an offered boat alone isn't enough: `routesOf`'s `offeredBoatIdAt` would let it board the same water from another shore tile, from which the boat would come elsewhere. Build each place as the path to the shore plus the water tile, cost it with `routeCost` with the boat offered there, and keep the cheapest for each water tile. `weighCrossings` then takes these places in place of `boats`, which it routes to itself.
- **Where the boat comes**: `waterBesideHero` (`game/heroes/boats.js:15`) takes a tile instead of a hero, so both the cast and the choice ask it. Its `isFree` is `heroRoutes.isClear`, which `routesOf` (`computer-players.module.js`) has to pass on.
- **Which boats can come**: `canCome` inside `boatIdToSummon` (`boats.js:28`) moves out, for "has explored one".
- **Casting**: the decision returns `{ casts: 'SUMMON_BOAT' }` (the id of the known spell with `summonBoat`) when the hero stands on the shore tile and has the movement points to board today, otherwise the walk to the shore. `playNextMove` sends `command.hero.adventureSpellCast.requested` and decides again for the same hero: with the boat there it is an ordinary crossing. Every refusal that spends nothing (aboard, no place, no boat, blocked magic, too few points) must be ruled out before casting, or the loop never ends.
- **Known spell and points**: `knownSpells`, `spellCost`, `spellSkillLevel` (`game/heroes/spell-book.js`), and `isMagicBlockedAt` (`game/heroes/state/map-objects.js:477`) for the shore tile.
- **Messages**: `castSummonBoat` (`app/heroes/modules/adventure-spells.module.js`) opens its notice only when the hero is the viewing player's, as `hero-levels.module.js:82` does.
- **The buyer**: `boatsSlice` keeps `buyer: player ?? null` from `fact.entities.added`, which has carried `player` since 9.5.3a. `canCome` asks the last hero's owner, or else the buyer. `moveBoat` and `fact.boat.summoned` drop it, as the hero says whose it is from then on.
- **No new event or saved fact.** The computer players' `produces` gains the cast command.
- **Speed**: one more search over the shore, only for a hero who knows the spell and has nothing else to go to. A failed try is repeated without choosing the move again.
- **Measured** in Chromium on a 64 by 64 map with no fog, two blue heroes, a blue Shipyard and 80 piles, all across the water, over four days, two runs each: the most a computer turn holds the page in one go was 621 and 437 ms where one hero buys a boat, 1142 and 1035 ms where both summon one. The move is chosen again once the boat is there, in the same go.

## Refactor first

None worth a commit of its own. `waterBesideHero` by tile and `weighCrossings` by places to board are small and part of the work.

## Tests

Helpers: `computer-boats.utils.js` (`aSeaMapWith`, `aMapWith`, `inTheFog`, `playBlueTurns`, `mineAt`, `boatAt`, `START`, `INLAND`, `expectMineOfBlue`), `computer-monoliths.utils.js` (`aBlueHero`, `anotherRedHero`, `aPile`, `startBlueTurn`; its `definitions` need the spell, and `setupApp` needs `summonBoatRandom` beside `random`), `readBoatTiles` (`adventure-map.utils.js:99`). The spell's definition and `aCaster` are in `behavior.summon-boat.test.js:67-86`; the definition is in `summon-boat.fixtures.js`.

`tests/behavior/behavior.computer-summon-boat.test.js` (new)

- casting it
  - given a mine across the water and a hero with Expert Water Magic when blue's turns pass then they sail over in a new boat and flag the mine
  - given a hero too far from the shore to board today when blue's turns pass then the boat comes only on the day they board it
  - given a hero without Water Magic and an empty boat out of reach when blue's turn comes then the boat comes and they board it
  - given a try that fails when blue's turn comes then they try again and board the boat
  - given every try fails when blue's turn ends then the hero is still ashore and the player has read no message
  - given its own side explored and nothing known across when blue's turn comes then its hero summons a boat to explore
  - given blue's own Shipyard and a hero who can summon a boat when blue's turn comes then the boat comes to the hero and none is built
  - given a hero who has just boarded the summoned boat when the page reloads then they still sail to the mine
- not casting it
  - given a pile on its own side when blue's turn comes then its hero takes it and summons no boat
  - given an empty boat its hero can board when blue's turn comes then they board it and it isn't moved
  - given a hero without Water Magic and no boat its owner knows of when blue's turn comes then none comes
  - given too few spell points when blue's turn comes then no boat comes
  - given a stronger red hero who could reach the boat next turn when blue's turn comes then no boat comes
  - given a hero in an Anti-Magic Garrison at the shore when blue's turn comes then no boat comes
- a bought boat
  - given a boat the player bought and hasn't sailed when blue's hero could summon one then it stays at the Shipyard

`tests/behavior/behavior.summon-boat.test.js`

- given a boat the player bought and hasn't sailed when their hero summons a boat then it comes

The last one passes before the change too, and guards the new owner. Also run `behavior.computer-*`, `behavior.{boats,town-shipyard,map-shipyard,scuttle-boat,water-walk,whirlpools,fly}.test.js`, `tests/architecture` and the reload property test.

**Recording**: on a small map made for it, a blue hero walking to the shore, the boat coming, and the crossing.

# 7.10.11f Water Walk (planned 2027-01-01)

## What happens today

A computer hero never casts Water Walk, though it can learn it in its Mage Guild. One who knows it, with a mine across four tiles of water and nothing else to do, stays where it is.

## What the sources say

- **The original's computer casts it**: the wiki's `Water_Walk` page lists a bug, "AI could fly using the Water Walk spell", fixed in an expansion. Nothing says when it casts it. Checked on 2027-01-01: the wiki's `Water_Walk`, `Fly`, `AI_Behavior` and `Boots_of_Levitation` pages, and a web search.
- **An open-source engine's computer** plans the cast into any route: at the step from land onto water, when the hero has the spell points there and magic isn't blocked on that tile. It does the same with Fly.
- **The bug isn't copied** (our decision): computer heroes follow the player's rules.
- The spell's own rules are built and were checked in `2026-12-30-boat-spells.md`, 7.10.10c: 12 / 8 / 8 / 8 spell points, the penalty off water 40 / 40 / 20 / 0%, until the next day, no stop on water, none of it in a boat.

So when the computer casts it is **our own rule**, in line with 7.10.11e.

## Rules

- **When**: with nothing left to go to on its own side, through a monolith or with a boat that is already there; and again with nothing left to explore otherwise. So it isn't cast to shorten a way the hero can walk.
- **Before Summon Boat and before buying a boat**: the hero crosses the same day, while boarding and landing take a day each. Water too wide to cross in a day leaves it to them.
- **Where to**: any target or place to explore the spell opens a way to, weighed by worth over days as in 8.4.8. It may be more days' walk past the far shore; only the water has to be crossed on the day of the cast.
- **Cast only when the hero gets over the water that day** with the movement points it has left. Otherwise it walks to a shore it can cross from with a full day's points, and decides again there.
- **Once**: until the next day its routes go over water, so it may go on to other targets across it.
- **Not** in a boat, when already flying or walking on water, with too few spell points, or from an Anti-Magic Garrison.
- **Danger**: not when a stronger enemy hero could reach the tile where the hero would end that day, nor the shore it would wait on.
- **No way back is kept.** The hero leaves no boat behind, so on a small island it may have to wait for its spell points. That is why the spell waits until nothing is left on its own side. To be agreed.

## Left out

- **Casting it to defend a town, or to flee**, and computer heroes casting **Fly, Dimension Door and Town Portal**: a new part, 8.4.14.
- **Enemies who could cast Water Walk** aren't counted as a danger until they have; one walking on water already is. A computer player can't know which spells an enemy hero has.
- **The Boots of Levitation** (7.8.15).

## How to build it

Tried on 2027-01-01 in a throwaway copy, about 80 lines: the scenarios below were played there and came out as listed, except these, not tried or not settled by it: the Shipyard, the reload, the single cast for two lakes, the way around the water and the garrison's missing message, and the 643 tests of computer heroes, boats, Summon Boat, Water Walk, Fly, whirlpools and architecture passed.

- **Routes as if it were cast**: `createHeroRoutes` (`game/systems/hero-routes.js`) gains `getCastCrossing`, whose `{ waterWalk: { penalty } }` `heroMovement()` lays over what `movementOf` returns. `routesOf` in `computer-players.module.js` gains the option `castCrossing`, beside `standingAt` and `offeredBoatIdAt`. `crossingOf` (`game/heroes/adventure-spells.js:60`) gives its value.
- **Choosing** goes in a new file, `game/heroes/computer-water-walk.js`, beside `computer-boat-summoning.js`. `bestTarget` and `bestPlaceToExplore` (`game/heroes/computer-heroes.js`) try it before `bestTripInSummonedBoat`. Two searches:
  1. From where the hero stands, as if cast now: `weighTargets` over `reachableByCost`, keeping routes that cross water and whose last step today (`chargeStepsToday`) ends on a safe tile. The best one returns `casts`.
  2. With none, from every safe shore tile the hero can walk to (`exploredShore`, its own tile included, without those where magic is blocked), as if cast there with a full day's points: one search with several `starts`, all at cost 0, as a crossing is priced from the start of a day. The walk to the shore is added to the cost in whole days, and the hero walks to that shore. Each target gets its narrowest crossing, not always the soonest.
- **Casting**: the decision returns `{ casts }`, and after the cast `playNextMove` decides again, with the water now open to ordinary routes. `castUntilBoatComes` repeats a cast while no boat has come, so Water Walk must not go through that loop: it would spend all the hero's spell points.
- **No message to the player**: a cast that works shows none. The Anti-Magic refusal opens a window whoever casts, so it is ruled out before casting.
- **No new event, command or saved fact.**
- **Speed** isn't measured yet: up to two more searches, only for a hero who knows the spell and has nothing else to go to. Measure in Chromium on the 64 by 64 map of 7.10.11e.

## Refactor first

Small, in a first commit: `decideComputerHeroMove` tells the kinds of trip apart by the fields they carry (`casts`, `buysBoatAt`), and both Summon Boat and Water Walk would carry `casts`. Let each trip bring its own way of turning into a move (`toMove`), so the function no longer branches on them. Nothing seen changes; `behavior.computer-{summon-boat,shipyards,boats}.test.js` cover it.

## Tests

Helpers: as for 7.10.11e. The Water Walk definition in `behavior.water-walk.test.js:43` moves to a fixtures file beside `summon-boat.fixtures.js`, and goes into the `definitions` of `computer-monoliths.utils.js`. A hero of Knights walks 16 tiles a day there; water four tiles wide can be crossed in a day, 18 can't.

`tests/behavior/behavior.computer-water-walk.test.js` (new)

- casting it
  - given a mine across narrow water when blue's turn comes then its hero crosses on foot and flags it the same day
  - given a shore too far to cross from today when blue's turns pass then its hero walks to the shore and crosses the next day
  - given a mine more than a day's walk past the far shore when blue's turns pass then its hero crosses on the first day and flags it on the next
  - given its own side explored and unexplored land across when blue's turn comes then its hero crosses to explore
  - given two lakes on the way to a pile when blue's turn comes then its hero crosses both for one cast
  - given a hero who also knows Summon Boat when blue's turn comes then they cross on foot and no boat comes
  - given blue's own Shipyard when blue's turn comes then its hero crosses on foot and no boat is bought
  - given a hero who has walked to the shore when the page reloads then they still cross the next day
- not casting it
  - given a pile on its own side when blue's turn comes then its hero takes it before crossing
  - given an empty boat its hero can board when blue's turn comes then they board it
  - given a mine its hero can walk to around the water when blue's turn comes then they walk around
  - given water too wide to cross in a day when blue's turns pass then its hero stays ashore
  - given water too wide to cross in a day and a hero who also knows Summon Boat when blue's turn comes then they board a summoned boat
  - given too few spell points when blue's turn comes then its hero stays ashore
  - given a stronger red hero who could reach where its hero would spend the night when blue's turn comes then they stay ashore
  - given a hero in an Anti-Magic Garrison at the shore when blue's turn comes then they stay there and the player reads no message

"Walk around" needs a way round that takes longer than a day, so that the two ways end on different tiles. "Both for one cast" gives the hero spell points for one.

Also run `behavior.computer-*`, `behavior.{boats,summon-boat,water-walk,fly,whirlpools}.test.js`, `tests/architecture` and the reload property test.

**Recording**: on a small map made for it, a blue hero walking over the water to a mine in the player's sight.
