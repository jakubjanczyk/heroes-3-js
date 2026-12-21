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
- On the demo map: entrance at (3, 15), blocked tile (2, 15), south of the start near the War Machine Factory.

## How it works

- `game/heroes/refugee-camp.js` rolls the creature; `fact.refugeeCamp.creatureRolled { entityId, creature, count }` saves it, and the `refugeeCamps` slice keeps what is left until the week ends.
- `app/heroes/modules/refugee-camp.module.js` rolls on the week's first visit and asks the question. On Yes it opens the dwellings' recruit window.
- `creaturesForHireAt` (`game/heroes/state/recruit-sources.js`) says which creature, how many and whether free, for a dwelling or a camp alike, so the window, the payment and the no-room message are shared. Hiring at a camp saves the dwellings' `fact.dwelling.creatures.recruited`.
- Recruiting itself and a full army are tested at the dwellings (`behavior.map-dwellings.test.js`); `behavior.refugee-camp.test.js` tests what the camp does differently.

## Left for later

- The computer using it (8.4).
- The neutral creatures we don't have: Gold and Diamond Golems, Halflings, Boars, Mummies, Nomads, Rogues, Trolls. They join the draw by themselves once in `monsters.json`.
- Its picture on the map (10.1) and its sounds (10.4).

## Not checked

- Upgraded creatures being in the draw, and every creature having the same odds: only the engine says.
- What the game's popup shows after a visit: only the engine says.
- Unbought creatures being lost with the week: the engine says so; the wiki only says the kind changes and the number is the basic growth.
