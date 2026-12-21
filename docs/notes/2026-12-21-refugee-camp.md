# Refugee Camp (2026-12-21)

Roadmap 7.16.7, work order 74. A map object where any visiting hero can hire a few creatures of one kind, a new kind each week. It uses the map dwellings' recruit window (`docs/notes/2026-10-26-map-dwellings.md`).

Checked against the Heroes 3 wiki's raw page source (Refugee Camp, `Translation_Data/advevent.txt`, `Translation_Data/ObjNames.txt`, `Translation_Data/xtrainfo.txt`), the reference engine (its dwelling object, which the camp is, its random creature roll and its creature configs), and the game's object table (homm3tools' copy) for the tiles.

## Rules

- **Any hero, every visit; no owner, no guards.** It can't be flagged (wiki and engine), so it adds nothing to town growth and isn't offered by the Portal of Summoning (wiki). The engine never guards it, whatever the creature's level.
- **One kind of creature a week, picked at random** (wiki and engine), a new one on the first day of each week. Those left unbought are gone with the old kind (engine: the count is set, not added to).
- **How many**: the creature's basic weekly growth (wiki and engine): 14 Pikemen, 1 Angel.
- **Which creatures**: every creature, neutral ones included (wiki), except Sharpshooters, Enchanters and Azure, Crystal, Rust and Faerie Dragons (wiki and engine, the same six). Upgraded creatures are in the draw, each creature with the same odds (engine only; the wiki doesn't mention upgrades).
- **Price**: what the creature costs in a town. Level 1 creatures are not free here, unlike at a dwelling (wiki and engine).
- **The question first**: "Would you like to recruit %s?" with the creature's plural (`advevent.txt` row 35; wiki and engine), Yes and No. Yes opens the recruit window. Level 2-7 dwellings skip the question, as was checked in the game; for the camp both sources give it.
- **None left this week**: "The camp is deserted.  Perhaps you should try next week." (`advevent.txt` row 44; wiki and engine), with no question and no window.
- **Status bar and right-click popup**: the name "Refugee Camp" (`ObjNames.txt`). `xtrainfo.txt` has no text for it. The engine's popup adds this week's creature and how many are left once the player has visited it that week.
- **The tiles**, from the game's object table (homm3tools' copy, `Refugee Camp0`, the only entry):

  ```
  #E
  ```

  Footprint from the entrance: (-1, 0).

## What we decided

- A new entity kind `REFUGEE_CAMP`, its data in a new `game/data/refugee-camps.json`: `REFUGEE_CAMP: { name, footprint: [{ x: -1, y: 0 }] }`.
- **The creature is rolled on the first visit of the week**, as the University's skills are on the first visit: nobody sees it before, so it looks the same as rolling on the first day and needs nothing at the turn's start.
- **The draw** is every creature in `monsters.json` with a weekly growth, which leaves out the war machines. That is 127 creatures today: the nine towns' and the Peasant. The six excluded creatures aren't in our data yet; whoever adds them must keep them out of this draw.
- The messages have no title, as the other adventure map messages.
- No room in the army: Recruit is refused with the dwellings' message, "The Archers would join your hero, but there aren't enough provisions to support them."
- Recruiting closes the window, as at a dwelling.
- The popup has a second line, "9 Archers", once visited this week; the name alone before that and when none are left. The wording is ours.
- The computer's heroes don't visit it (8.4).
- On the demo map: entrance at (3, 15), blocked tile (2, 15), south of the start near the War Machine Factory. Both were free on 2026-12-21 (`node scripts/demo-map.mjs 2,17`); check again at build time, and that a hero can walk there.

## Refactor first

Two small commits at the start of the PR, both covered by existing behavior tests:

- `app/heroes/modules/dwellings.module.js:34` (`recruitOffer`) reads the creature, the number left and whether it is free straight from the dwelling. Move that into one lookup by entity id returning `{ creature, available, isFree }`, which the camp then also answers, so the recruit window, payment and the no-room message are shared.
- The map drawing of the Hill Fort, University, market and War Machine Factory (`app/heroes/presentation/entities/`) is the same footprint arithmetic four times. Move it into `shared.js` there, so the camp isn't a fifth copy.

## For the build

- Behaviour: like `game/heroes/entity-behaviors/war-machine-factory.js`, registered in `game/heroes/content.js:59`; kinds in `game/heroes/interaction-kinds.js:14,30`; the outcome in `app/heroes/interaction-outcomes.js` beside `:397`, sending a new `command.refugeeCamp.visit.requested { heroId, entityId }` (also in the list at `:314`).
- Data: `game/load.js:158,219` and its fetch list (`refugeeCamps`), `tests/behavior/app.utils.js:200`; the name in `DEFINITIONS_KEY_BY_KIND` (`game/heroes/status-bar-text.js:16`); drawing registered in `app/heroes/presentation/entities/registry.js:32`, CSS in `game/ui/entities.css:144`.
- Roll: a pure `rollCampCreature({ monsters, random })` in a new `game/heroes/refugee-camp.js`; `random` from the module config, as `university.module.js` does.
- State: a new slice `game/heroes/state/refugee-camps.js`, `{ [entityId]: { creature, available } }`:
  - `fact.refugeeCamp.creatureRolled { entityId, creature, count }` (new, saved: `app/events.js` beside `:239` and `:390`) sets it;
  - `fact.dwelling.creatures.recruited` lowers `available` for an id it knows (the dwellings slice ignores ids it doesn't, `game/heroes/state/map-objects.js:87`);
  - `fact.turn.ended` on day 1 empties it, as `renewWeeklyGrowth` (`map-objects.js:51`) finds the day.
- Domain module `app/heroes/modules/refugee-camp.module.js`: on a visit by the viewing player's hero, rolls if the week has no creature, then opens the deserted message or the question (`ui.notice.opened` with `isQuestion` and a `subject`, as `stack-upgrade.module.js:31`). On Yes it emits `ui.dwelling.recruit.openRequested`, which the dwellings module answers. `dwelling-recruit-view.module.js` needs no change. Register it in `app/heroes/content.js:106`.
- Popup: `game/heroes/info-popup-text.js:30` and `app/heroes/modules/info-popup.module.js:75`, as the University's skills.
- Tests: a new `tests/behavior/behavior.refugee-camp.test.js`, set up like `behavior.war-machine-factory.test.js`, with an `aRefugeeCamp()` builder beside `aWarMachineFactory()` (`tests/behavior/builders.js:267`), a few creatures of its own as `monsters`, and `random` in `appConfig` to pick one. Helpers: `recruit-window.utils.js`, `answerQuestion`, `endTurns`, `readArmySlots`, `expectResourceTotal` (`adventure-panels.utils.js`).

## Left for later

- The computer using it (8.4).
- The neutral creatures we don't have: Gold and Diamond Golems, Halflings, Boars, Mummies, Nomads, Rogues, Trolls. They join the draw by themselves once in `monsters.json`.
- Its picture on the map (10.1) and its sounds (10.4).

## Not checked

- Upgraded creatures being in the draw, and every creature having the same odds: only the engine says.
- What the game's popup shows after a visit: only the engine says.
- Unbought creatures being lost with the week: the engine says so; the wiki only says the kind changes and the number is the basic growth.
