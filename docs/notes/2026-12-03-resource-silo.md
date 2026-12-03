# Resource Silo (2026-12-03)

Roadmap 6.2, the Resource Silo: "provides +1 of a specific resource per day (faction-dependent)". Follows the town income of `docs/notes/2026-10-22-town-income.md`.

## The rules, as checked

- The Resource Silo needs the Marketplace and costs 5000 gold and 5 ore (already in `game/data/buildings.json:68`).
- It pays its faction's resource every day, like a hall: Castle +1 wood and +1 ore, Rampart +1 crystal, Tower +1 gems. The faction texts already in `game/data/towns.json` (`buildings.RESOURCE_SILO.description`) say the same. The other factions, for when they come: Necropolis, Stronghold and Fortress +1 wood and +1 ore, Inferno and Conflux +1 mercury, Dungeon +1 sulfur. All nine checked against the Heroes 3 wiki's Resource Silo page and the open-source engine's faction configs, which agree.
- Like a hall built today, a Silo built today pays from the next day.
- It is not upgraded and upgrades nothing, so it adds to the hall's gold.

## What we decide

- Data only: each faction's `RESOURCE_SILO` override in `game/data/towns.json` gets an `income` (`{ "WOOD_PILE": 1, "ORE_PILE": 1 }` for Castle, `{ "CRYSTAL_PILE": 1 }` for Rampart, `{ "GEMS_PILE": 1 }` for Tower). The shared entry in `buildings.json` has none, as a faction without a Silo resource has no silo income.
- No code: `dailyIncomeOfTown` (`game/heroes/town-income.js:11`) already sums every resource of every building's `income`, `townBuildingsCatalogue` (`game/heroes/town-buildings.js:39`) merges the faction's fields over the shared building, and `dailyIncomeOfPlayer` (`game/heroes/state/kingdoms.js:37`) pays it each new day. The computer's town worth (`game/heroes/computer-worth.js:185`) values the Silo through the same function.
- The town screen's panel keeps showing gold only (`app/heroes/modules/town.module.js:279`), as the game's does.

- The adventure map's town box doesn't show the Silo's resource; left out.
- Stale roadmap ticks (3.1 week and month facts, 3.3 enemy mine, 6.2 Fort chain, Tavern and rumours) are ticked when this part ships.

## For the build

- Tests: `tests/behavior/behavior.town-income.test.js`, using its `aTownScenario`, `endTurns` and `expectResourceTotal` (`tests/behavior/adventure-panels.utils.js:166`, `:355`), and `buildInTown` (`tests/behavior/town-screen.utils.js`). Per AGENTS.md the tests build their own building definition (a town type whose Silo override pays a non-gold income) rather than read the real entries.

## Left for later

- The silo's resource shown in the Kingdom Overview (2.6) and the resource bar's income popup (3.2's income breakdown).
- The other factions' Silo resource, with each faction (6.5).
