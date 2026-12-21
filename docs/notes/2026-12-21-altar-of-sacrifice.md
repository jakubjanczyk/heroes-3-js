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
- **An evil hero's visit opens nothing until 7.16.10b.** Neutral heroes get the artifacts window with no switch until then.
- What is on the altar isn't saved: a reload closes the window with every artifact still the hero's.
- **Sacrificing** saves the existing `fact.hero.artifacts.changed` with what is left, then asks for the experience with `command.hero.experience.gain.requested`, which adds Learning and opens the level-up windows. No new saved fact, and every screen that shows artifacts already follows that one.
- The computer's heroes don't visit it (8.4).

## Left for later

- 7.16.10b: creatures, and the switch between the windows.
- The computer using it (8.4). Its picture (10.1) and sounds (10.4).
- Status bar help inside the window (the engine's help texts for its buttons aren't in the wiki's text files, so ours are our own wording).

## For the build (7.16.10a)

- **Rules**, new `game/heroes/altar-of-sacrifice.js`: `maySacrificeArtifacts(hero, definitions)`, `artifactExperience(artifactId, hero, definitions)` (with `experienceWithLearning`, `game/heroes/secondary-skills.js:153`), the hero's artifacts as a list of places (`{ slot }` or `{ backpack }`, as `takeArtifact` in `game/heroes/artifacts.js:321` takes them), and the artifacts without a set of places (backpack frames from the last to the first, so the others keep their numbers). Definitions through `artifactDefinition` (`:64`), war machines through `isWarMachine` (`:73`). To the next level: `experienceToNextLevel` (`game/heroes/hero-experience.js:7`).
- **Domain**, new `app/heroes/modules/altar-of-sacrifice.module.js`, shaped like `war-machine-factory.module.js` (`visitorOf`): it also listens to `command.marketplace.open.requested`, which the visit already sends for a `MARKET` (`app/heroes/interaction-outcomes.js:438`), and answers only for a market with `sacrifices`. `marketplace.module.js` ignores such a market, as it has no `marketplaces` (`marketTraderOf`).
- **View**, new `app/heroes/modules/altar-of-sacrifice-view.module.js`: keeps which places are on the altar and sums their experience; covers and uncovers the adventure map and leaves Enter and Escape to a message on top, as `marketplace-view.module.js` does (`mount`, `close`, `onKeyDown`). Artifact pictures and popup from `app/heroes/presentation/artifacts.js`. A new `<template>` in `index.html` and `game/ui/altar-of-sacrifice.css`, imported in `styles.css`.
- **Events** in `app/events.js`: `command.altar.sacrifice.requested { entityId, places }`, `ui.altar.updated`. Both modules registered in `app/heroes/content.js`.
- **Tests**: new `tests/behavior/behavior.altar-of-sacrifice.test.js`, set up as `behavior.black-market.test.js` (its own `ARTIFACTS`, `walkTo`), with `aMarket()` given the altar's type and made-up classes and factions. Helpers for the window in `tests/behavior/adventure-panels.utils.js`; `readHeroScreenArtifacts` and `readHeroScreenBackpack` (`hero-screen.utils.js:143`, `:153`), `queryLevelUpPopup` (`adventure-panels.utils.js:260`) and `createMemoryEventLog` exist.
- **Demo map**: entrance (9, 13), blocked tile (8, 13), both free today, right beside Valeska at (10, 13), who wears three relics; clear of the parts in progress (Refugee Camp (3, 15), Sanctuary (11, 16), Den of Thieves (8, 15)). Check again with `node scripts/demo-map.mjs 8,13`.

## For 7.16.10b

- The Cyclops King: the wiki's altar table gives 180, our AI value (1433) gives 175. The wiki's creature page has two values, 1544 and 1433, neither of which gives 180. Every other creature we have matches the table. To settle then.

## Not checked

- When the game shows "You cannot sacrifice that": no source says. We show it for scrolls.
- Combination artifacts at 6000, war machines refused, the 22 places and the window opening with no message: only the engine says.
- The window's exact look: no screenshot of the game's window.
