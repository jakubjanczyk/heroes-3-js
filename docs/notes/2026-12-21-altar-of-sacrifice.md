# Altar of Sacrifice (2026-12-21)

Roadmap 7.16.10, work order 74: a map object where a visiting hero gives up artifacts or creatures for experience. In two parts:

- **7.16.10a Artifacts**: the object, the alignment rule and the artifacts window.
- **7.16.10b Creatures**: the creatures window, and switching between the two for neutral heroes.

Artifacts go first because the demo map's heroes are Knights, who are good and may only sacrifice artifacts.

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (Altar of Sacrifice, Alignment, Conflux, Spell scroll, Artifact, `Translation_Data/GENRLTXT.TXT`, `Translation_Data/ObjNames.txt`) and the reference engine's altar windows and market rules. Footprint from the game's object table (homm3tools' copy).

- **Any hero, every visit**: no owner, no flag, never used up; stepping onto the entrance opens the window with no message first (engine; the wiki names no message).
- **What a hero may sacrifice** goes by the alignment of the hero's class's town (wiki, Alignment and Altar pages; engine):
  - good (Castle, Rampart, Tower): artifacts only;
  - evil (Inferno, Necropolis, Dungeon): creatures only;
  - neutral (Stronghold, Fortress, Conflux): either. The engine opens on the artifacts and has a button to the other window. It gives Conflux no alignment at all, which comes to the same.
- **An artifact's experience** goes by its class (wiki and engine): treasure 1000, minor 1500, major 3000, relic 6000. A combination artifact is a relic, so 6000 however many parts it has (engine; its parts are worth more taken apart).
- **Spell scrolls can't be sacrificed** (wiki). In the engine they give 0.
- **War machines and the spell book can't be sacrificed** (engine).
- **Learning** adds its 5, 10 or 15% (wiki: "Heroes with Learning gain extra experience"; engine). Every value shown already has it.
- **Worn artifacts too**: both the worn ones and the backpack can go on the altar (engine). One button places everything, another only the backpack.
- **The altar holds 22 artifacts at a time** (engine).
- **Nothing is lost until Sacrifice is pressed**: closing the window gives back what is on the altar (engine).
- **A creature's experience** (7.16.10b) is 5 × (AI value / 40, rounded down), before Learning (wiki and engine). Peasants give 0, and can't be sacrificed alone. The hero keeps at least one creature (engine).
- **Footprint** (`Altar of Sacrifice0`), one blocked tile left of the entrance:

  ```
  #E
  ```

- **Status bar and popup**: the name "Altar of Sacrifice" (`ObjNames.txt`); no description text.

### Texts (`GENRLTXT.TXT`)

- 271 "%s's Artifacts", 272 "%s's Creatures"
- 475 "Experience needed to reach next level", 476 "Total experience on the Altar"
- 477 "Sacrifice artifacts for experience" (over the altar's half), 478 "Move artifacts to the Altar"
- 479 "Altar of Sacrifice"; 480 "To sacrifice creatures, move them from your army on to the Altar and click Sacrifice"; 484 "Sacrifice %s"; 122 "%s exp" (all 7.16.10b, but 479 is also the title)
- 482 "You cannot sacrifice that"

## What we decided (7.16.10a)

- **The altar is a `MARKET`**, as the trading note foresaw: `ALTAR_OF_SACRIFICE: { "name": "Altar of Sacrifice", "footprint": [{ "x": -1, "y": 0 }], "sacrifices": true }` in `game/data/markets.json`. Its map behaviour, drawing, status bar name and visit are the Trading Post's, so there is no new entity kind.
- **Alignment is data**: `"alignment"` (`good`, `evil`, `neutral`) on each town in `game/data/factions.json`, read through the hero class's `town`.
- **A window of its own**, not a fourth mode of the trading window: several artifacts are on the altar at once, and there is no price, slider or merchant.
  - Left, "<hero>'s Artifacts": one scrolling list, the worn ones first in slot order, then the backpack, each with its experience. War machines aren't listed.
  - Right, "Sacrifice artifacts for experience": the altar's 22 places.
  - Below: the experience to the next level and the total on the altar; the buttons for all artifacts, the backpack, Sacrifice and Done.
- **One click moves an artifact** to the altar, and a click there brings it back. The game picks it up and puts it down; one click works better on a phone.
- A click on a spell scroll shows "You cannot sacrifice that". Both buttons leave scrolls behind.
- With the altar full, further artifacts stay with the hero.
- What is on the altar isn't saved: a reload closes the window with every artifact still the hero's.
- **Sacrificing** saves the existing `fact.hero.artifacts.changed` with what is left, then asks for the experience with `command.hero.experience.gain.requested`, which adds Learning and opens the level-up windows. No new saved fact, and every screen that shows artifacts already follows that one.
- A hero who learns Learning on the level-up a sacrifice gives sees the other artifacts' experience go up at once.
- **Enter and Escape** go to the message on top first: the shared shortcuts (`app/modules/keyboard-shortcuts.module.js`) now look at an open message before the windows behind it. Before, Enter on the level-up popup also pressed the altar's Done.
- The computer's heroes don't visit it (8.4).

## Left for later

- The computer using it (8.4). Its picture (10.1) and sounds (10.4).
- Status bar help inside the window (the engine's help texts for its buttons aren't in the wiki's text files, so ours are our own wording).

## How it is built

- Rules: `game/heroes/altar-of-sacrifice.js`. Domain: `app/heroes/modules/altar-of-sacrifice.module.js`, which answers `command.marketplace.open.requested` for a market with `sacrifices`. View: `app/heroes/modules/altar-of-sacrifice-view.module.js`.
- Tests: `tests/behavior/behavior.altar-of-sacrifice.test.js`.
- Demo map: entrance (9, 13), beside Valeska, who wears three relics.

## 7.16.10b Creatures (2026-12-30)

### The rules, as checked

- **Who** (the wiki's Altar and Alignment pages; the engine): evil heroes only creatures, neutral heroes either, good heroes only artifacts. The engine opens on the artifacts for a neutral hero, with a button to the other window; a button the hero may not use is greyed.
- **Experience** (wiki and engine): 5 × (AI value / 40, rounded down) for each creature. The wiki's table of every creature agrees with that formula and our `aiValue` for 126 of our creatures; only the Cyclops King differs (below).
- **Learning** is added to the total, not creature by creature (engine): one Skeleton is 5 with Basic Learning, a hundred are 525. Each stack on the altar shows its own total with Learning, rounded down by itself, so the rows may add up to a little less than the total.
- **Nothing without experience**: Peasants give 0, and can go only along with something else (wiki). In the engine Sacrifice is off while the total is 0.
- **The hero keeps at least one creature** (engine; the wiki doesn't say). The slider of the last stack not wholly on the altar stops one short. The button for all creatures puts everything on the altar but one creature, of the first stack that wasn't already wholly there.
- **Picking and placing** (engine): a click on a stack picks it on both sides; the slider says how many of it are on the altar, and Max moves it to its end. Part of a stack can go. The altar's side shows each stack in its own army slot with "%s exp".
- **Nothing is lost until Sacrifice**, as with the artifacts.

Texts (`GENRLTXT.TXT`, row numbers checked again): 272 "%s's Creatures"; 479 "Altar of Sacrifice" (over the altar's half); 480 "To sacrifice creatures, move them from your army on to the Altar and click Sacrifice"; 484 "Sacrifice %s", with the picked creature's plural; 122 "%s exp"; 475 and 476 as in the artifacts window; 481 "Select %s", the engine's status bar text, left out with the rest of the window's status bar.

### What we decided

- **One dialog, two contents.** `ui.altar.updated` carries what the hero may give up: `artifacts`, `creatures` or both. With both, a button named "Creatures" or "Artifacts" switches (our wording). The view does it alone, with no command.
- Switching gives back what was on the altar. After a sacrifice, or after learning Learning, the same content stays open.
- The slider is the recruit window's `count-slider` (fewer, more and Max). On a phone it needs no dragging.
- Right-clicking or holding a finger on a stack shows the creature window, as everywhere else an army is shown (ours; the engine shows nothing here).
- `fact.hero.army.changed` saves what is left, then `command.hero.experience.gain.requested` gives the experience without Learning, which it adds itself. No new saved fact.
- The demo map stays as it is (PR 447 changes `scenarios/scenario.json`): its heroes are Knights. For the screenshots, a steps file gives a hero another class.

- With no stack picked, the slider and Max are off and the slider reads "Sacrifice creatures" (ours).
- **The Cyclops King** stays at 175 experience. The wiki's altar table gives 180, but its creature page gives the AI value we use, 1433, which makes 175; 1440 to 1479 would make 180. No other source with the number could be read, and the value also weighs battles for the computer.

### How it is built

- Rules in `game/heroes/altar-of-sacrifice.js`: `creaturesForAltar`, `mostOnAltar` (how far the slider goes), `allButOneOnAltar` and `sacrificeCreatures`, which refuses a count over the stack's, the whole army and a total of 0.
- `command.altar.creaturesSacrifice.requested` `{ entityId, counts }`, a count for each army slot.
- The view module keeps the window, the switch, Sacrifice and Done. Its two contents are `altar-artifacts.js` and `altar-creatures.js` in `app/heroes/presentation/`, which know what is on the altar.

## Not checked

- When the game shows "You cannot sacrifice that": no source says. We show it for scrolls.
- Combination artifacts at 6000, war machines refused, the 22 places and the window opening with no message: only the engine says.
- The window's exact look: no screenshot of the game's window.
