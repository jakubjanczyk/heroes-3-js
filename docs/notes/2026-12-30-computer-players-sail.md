# Computer players sail (planned 2026-12-30)

Roadmap 7.10.11, work order 61, the last of the boats. Computer heroes use boats to get to what they can't walk to. The boats' own rules are in `2026-12-26-boats.md`, how a computer hero chooses in `2026-11-15-ai-decision-making.md`, and its trips through monoliths, which this follows, in `2026-12-25-monoliths.md`.

## The parts

Each a PR of its own that leaves the game playable:

- **7.10.11a Sailing to what they know of** (below): a computer hero boards an empty boat, sails, and lands for a target its owner has explored.
- **7.10.11b Exploring by sea** (planned below): with no target left, sailing to water and shores that show unexplored tiles, and boarding a boat to do so.
- **7.10.11c Shipyards**: flagging the map's Shipyards and Lighthouses, buying a boat in a town or at a Shipyard when there is none to board, keeping the buyer's colour on the boat (`2026-12-30-boat-spells.md`), what Navigation is worth to a computer hero, and whether it casts Summon Boat or Water Walk.
- **7.10.11d Danger from the sea**: what an enemy can reach by boat, a landed hero not attacking the same day (today the shore it could land on counts as in danger), and fleeing or going back to defend a town by boat.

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

# 7.10.11b Exploring by sea (planned 2026-12-31)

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
- **Whirlpools are left alone** (to be agreed): going in costs half of the weakest stack, and the computer can't yet plan the way back through one. A sea reached only by whirlpool then stays unexplored.
- **Not weighed**: how little there is to see. A hero with nothing else to do sails out even for a few tiles, as it walks for them today.

## Building it

- **Refactor first**, in a commit of its own: move exploring out of `game/heroes/computer-heroes.js` (475 lines) into a new `game/heroes/computer-exploring.js`: `explorationTiles` (`:250`), `revealWorth` (`:260`) and the list `bestTarget` builds (`:405`). `emptyExploredTiles` (`:235`) is shared with `safeTilesToday` (`:338`), so it is exported from there. `computer-monoliths.js` keeps `monolithsToExplore`.
- **Water tiles**: `explorationTiles` also takes explored water tiles. `safeTilesToday` keeps to land: fleeing by boat is 7.10.11d. Water a hero ashore can't get to costs only the look at the tile, as the route search finds no way there.
- **Crossings**: the second `goTo` of `bestTarget` gets `tripsBeating` too, calling `weighCrossings` (`game/heroes/computer-boats.js:74`) with the exploration tiles as `openTargets`, `revealWorth` as `worthOf` and no `risk`. It needs no change itself.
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

## Left for later

7.10.11c and d above; computer heroes at banks at sea (7.13, 8.4).
