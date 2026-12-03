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
3. **7.23** The creature's month bringing new wandering groups onto the map.

## Left out

- The Inferno Grail's week of the Imp (7.11, with Inferno).
- Neutral towns growing half as fast: the engine does it, the wiki doesn't say; to be checked on its own.
