# Special weeks and months (2026-12-03)

Roadmap 6.3, "Week of the X" and plague weeks, and 7.23: each new week is named, and some weeks and months change how many creatures the towns' dwellings have.

## The rules, as checked

Checked against the Heroes 3 wiki (`Growth`, section "Special Weeks & Months", and its copy of `ARRAYTXT.TXT`) and the reference engine's new-turn code and settings.

- **Every new week has a name**, said in a window at the start of the week (day 1 of weeks 2, 3, 4 of a month; day 1 of a month is the month's window instead, below). The first week of the game has none.
- **A special week** (25%): a random creature of a town faction. That creature's town dwellings grow 5 more that week, a flat +5 not doubled by the Citadel or Castle. Only that exact creature: a week of the Griffin does nothing for a dwelling already upgraded to Royal Griffins (the engine applies it to the dwelling's highest built creature only; the wiki: "Gorgons +5 only increases Gorgons, not the upgraded Mighty Gorgons").
  Window: `Astrologers proclaim week of the %s.  %s growth +5.  All dwellings increase population.` (`core.arraytxt.134`, the creature's singular name twice).
- **Otherwise** (75%) the week is named after an animal, with no effect: Squirrel, Rabbit, Gopher, Badger, Rat, Eagle, Weasel, Raven, Mongoose, Dog, Aardvark, Lizard, Tortoise, Hedgehog, Condor (`core.arraytxt.42`–`56`).
  Window: `Astrologers proclaim week of the %s.  All dwellings increase population.` (`core.arraytxt.133`).
- **A new month** (day 1 of week 1, from month 2): 40% a creature's month, 10% the Plague, 50% an insect's month.
  - Creature's month: one of the creatures the game marks for it (in the towns we have: Griffin, Centaur, Pegasus, Gremlin). Each town dwelling of that creature, or its upgrade, ends the week with double what it would have had (left over plus the week's growth, times two). Window: `Astrologers proclaim month of the %s.  %s population doubles!  All dwellings increase population.` (`core.arraytxt.131`). The creature also appears in groups on the map (each free land tile 0.5%): left for 7.23.
  - Plague: every town dwelling's pool is halved, rounded down, and that week's growth is not added. Window: `Astrologers proclaim month of the PLAGUE!  All populations are halved.` (`core.arraytxt.132`).
  - Insect's month, no effect: Grasshopper, Ant, Ladybug, Spider, Butterfly, Bumblebee, Locust, Earthworm, Hornet, Beetle (`core.arraytxt.31`–`40`). Window: `Astrologers proclaim month of the %s.  All dwellings increase population.` (`core.arraytxt.130`).
- **Map dwellings are not affected** by any of these (the wiki; the engine only changes town pools).

## What we decide

- The week is rolled when the new week starts and saved as a fact (`fact.week.named`: the turn, the kind, the creature or animal), before the turn's growth, so a reload shows the same week and the towns grow from it.
- The roll comes from a config random, as the other rolls do, so tests can pick the week.
- The window replaces today's "A new week begins. Week N" stand-in. Its title stays our own ("New week", "New month"): the game shows the text alone.
- The week's creature may be an upgraded one (a week of the Royal Griffin); it then helps only upgraded dwellings.
- The town screen's growth numbers ("+14") stay without the +5, as the game's do.

## Parts

1. **6.3.5 Special weeks**: done. The week's name and window, the +5 for a creature's week. A new month already gets its window with an insect's name (no effect yet).
   - The rules are in `game/heroes/special-weeks.js`; the roll is saved as `fact.week.named` and kept by the `weekName` slice; the towns read it when the new week's growth arrives. The roll comes from the `weekRandom` config.
2. **6.3.6 Special months** (done): the month's name and window, the doubled creature and the Plague.
   - The roll: `rollWeekName` (`game/heroes/special-weeks.js:56`) already returns `kind: 'insect'` for day 1 of week 1; it grows to 40% `{ kind: 'creature-month', creature }`, 10% `{ kind: 'plague' }`, 50% `{ kind: 'insect', name }`, from the same `weekRandom` (first roll the kind, second the creature or insect), saved in the same `fact.week.named`.
   - Which creatures can have a month: a `monthOfCreature: true` flag in `game/data/monsters.json` on Griffin, Centaur, Pegasus and Gremlin (data, so a new faction adds its own). The base creature is named; its dwelling doubles whether or not it is upgraded.
   - Growth: `endTurn` in `game/heroes/state/towns.js:118` passes the week's creature to `growCreatures` (`:45`); it gets the month as well. Creature's month: a dwelling of that creature (base or upgraded tier, i.e. the creature's tier in its own faction's town) ends with `(left + growth (+5 if also...)) * 2`; Plague: `floor(left / 2)` and no growth. Other dwellings grow as usual. Map dwellings (7.4) are not touched.
   - Window: `weekNameMessage` (`special-weeks.js:65`) gets the two new texts; the title is "New month" for all three kinds (`app/heroes/modules/turn.module.js:61`).
   - Tests: `tests/behavior/behavior.special-weeks.test.js` (its `rollsInTurn`, `pickOf`, `startSecondWeek`, `availableInWhitemoon` helpers), a new `describe('special months')` there, with a `startSecondMonth` helper (27 `endTurns` then `clickEndTurn`). It uses the real `monsters.json`, as the weeks' tests do, so the creature list is read from the data flag.
3. **7.23** The creature's month bringing new wandering groups onto the map, and the month creatures of the factions added since. Planned, see the end of this note.

## Left out

- The Inferno Grail's week of the Imp (7.11, with Inferno).
- Neutral towns growing half as fast: the engine does it, the wiki doesn't say; to be checked on its own.

# 7.23 New wandering groups in a creature's month (planned 2026-12-24)

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Growth`, "Special Weeks & Months"; `Wandering_creature`) and an open-source engine's new-turn code and creature data. "Engine only" and "wiki only" mark what one of them says alone. A web search found nothing more.

- **On the first day of a creature's month**, "any free tile except water has a 0,5% chance for a title creature troop to appear" (wiki). The engine places one group per 200 free tiles instead, at random.
- **No other month or week brings groups** (both; the Inferno Grail's month of the Imp waits for 7.11).
- **Free** (engine only): land that can be walked on, with nothing on it. The engine also leaves out tiles next to a wandering monster, and its comments say that is for its own AI.
- **How many in a group**, by creature (wiki):

| Creatures | In a group |
|---|---|
| Centaurs, Gremlins, Troglodytes | 40-100 |
| Hobgoblins | 40-60 |
| Gogs, Harpies, Wolf Riders, Lizardmen | 32-60 |
| Griffins, Wights, Serpent Flies | 24-50 |
| Pegasi | 20-40 |

- **These 12 are all the creatures that can have a month** in Armageddon's Blade and Shadow of Death (both). The repo has four of them (Griffin, Centaur, Pegasus, Gremlin), as the other factions came later.
- **The group is like any other**: aggressive, mood 1-10 (both), grows weekly and may flee or join (engine only). It is new that day, so it first grows a week later.
- **A Hobgoblin month** doubles the Goblins' dwelling whether or not it is upgraded (engine only). Hobgoblin is the only upgraded creature with a month.
- **No text** says that groups have appeared (both have only the month's window).

### Where the sources disagree

- **How many groups**: 0.5% for each tile (wiki), or exactly one per 200 free tiles (engine). The average is the same. The demo map has 2537 free tiles, so about 12 groups.
- **Group size**: the engine adds the usual minimum to a roll of the usual range, which stays below the wiki's upper number.

## What we decided (to confirm)

- The wiki's 0.5% for each tile, and the wiki's sizes, every number in the range equally likely.
- A group may appear next to another one, a hero or a town. Appearing next to a hero starts no battle; the hero's next step onto a tile it guards does, as with any monster.
- A group under fog of war stays hidden until its tile is explored.
- A Hobgoblin month doubles the Goblins' dwelling too.

## How to build it

**Refactor first**, as the PR's first commit. Everything on the map is read from the scenario when the world is ready, in five places that each keep their own list, so an object that appears later would have to be added to each:
- `app/modules/entity-view.module.js:30` (`scenarioEntities`), `app/modules/interaction.module.js:28` (`entitiesById`), `app/heroes/map-objects.js:14`, `game/systems/hero-routes.js:27` and `:173` (`staticOccupancy`, `guards`), `app/heroes/modules/computer-players.module.js:299` (`targets`).
- One helper, `game/systems/map-entities.js`, created with `getState`: `onWorldReady(world)`, `all()`, `byId(id)`, `objectAt(tile)`. All five use it. No change in behavior; the monster, computer battle, status bar and pathfinding tests cover it.

Then the feature:
- **Fact**: `fact.entities.added` `{ entities }`, saved, in `app/events.js` next to `APP_FACT_MONSTER_MOOD_ROLLED` (185, 360). Each entity is `{ id, kind: 'MONSTER', type, count, tile }`, its id from the turn number and an index.
- **State**: `mapObjectsSlice` (`game/state/core-slices.js:151`) keeps `addedEntities`. Its `fact.hero.hired` and `fact.entity.removed` handlers build a new object and must keep them. `map-entities.js` adds them to the scenario's, indexed by tile and rebuilt only when that list changes, as route searches ask for every tile.
- **Count and growth**: `fact.monster.count.changed` for each group, which `monsterCountsSlice` already takes (`game/heroes/state/map-objects.js:259`), so that file doesn't change. Both facts go after `fact.turn.ended`, so the groups don't grow on the day they appear.
- **The roll**: `game/heroes/month-groups.js`, given the free tiles, the creature and `random`. `startNewDay` (`app/heroes/modules/turn.module.js:51`) calls it when the month's kind is `creature-month`. The random is a config of its own, `monthGroupsRandom`, so the week rolls of existing tests stay as they are; `tests/behavior/app.utils.js:322` sets one that brings no groups.
- **Views**: `entity-view.module.js` renders on the new fact, as on `fact.hero.hired`. Hero routes index the guarded tiles again when groups are added, not only when something is removed (`currentRemovedIds`, 36).
- **Data**: in `game/data/monsters.json`, `monthOfCreature` changes from `true` to `{ "min": 24, "max": 50 }`, and the eight missing creatures get it: GOG, TROGLODYTE, HARPY, WIGHT, HOBGOBLIN, WOLF_RIDER, LIZARDMAN, SERPENT_FLY.
- **Hobgoblins**: `isOfMonthCreature` (`game/heroes/state/towns.js:51`) also matches a creature that upgrades to the month's.
- **Test helpers**: `monthOfCreature`, `startSecondMonthAndClose` in `behavior.special-weeks.test.js`; `getMonsterEntity`, `expectMonsterAt` in `adventure-map.utils.js`; `hoverTile`, `expectStatusBarText`. Free tiles are rolled row by row, so a random can pick the tile.
- **Screenshots**: the demo map needs no change, but the month comes on day 29 and only 40% of the time, so the screenshot steps have to fix the page's random and end 28 days.

## Left for later

- The Inferno Grail's month of the Imp (7.11).

## Scenarios for 7.23

`tests/behavior/behavior.special-weeks.test.js`

New groups on the map in a creature's month
- a group of the month's creature appears on a free tile
- every free tile rolls for its own group
- no group appears on water, on an object or on a hero
- an ordinary month brings no groups
- the Plague brings no groups
- the group's size word fits the creature's smallest group
- the group's size word fits the creature's largest group
- the group stays hidden under fog of war until a hero explores its tile
- the group first grows a week after it appeared
- a hero who steps next to the group has to fight it
- a beaten group is gone from the map
- after a reload the group is still where it appeared
- after a reload a beaten group is still gone

Growth in towns
- a Hobgoblin month doubles the Goblins of a dwelling that isn't upgraded

`tests/behavior/behavior.computer-battles.test.js`

Choosing a fight
- blue's hero fights a group that appeared with the month
