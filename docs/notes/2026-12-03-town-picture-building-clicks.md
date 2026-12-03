# Clicking the other buildings on the town picture (6.3.5)

Builds on `docs/notes/2026-10-23-town-picture.md`. Today clicking a building with no screen of its own (Brotherhood of the Sword, Stables, Lighthouse, Resource Silo, Shipyard, Grail buildings, Rampart's Treasury...) does nothing.

## Rules, as checked

- A click on a building first tries the building's own screen (Hall, Fort window, recruit window, Tavern, Mage Guild, Blacksmith, Marketplace, Mystic Pond). Any building with none shows an info window: its description with its picture, closed with OK. Checked against the game's town screen code in the open-source engine (`buildingClicked` falls back to the building's description) and the existing note (2026-10-23, "the Brotherhood, Lighthouse and Stables show their description").
- The Shipyard opens the shipyard window, or "Cannot build another boat" when one is waiting; boats come with 7.10, so until then it shows its description like the rest.
- A building built over another tries the base building's screen first: in the engine the Brotherhood of the Sword upgrades the Tavern, so a click on it opens the Tavern window. The existing note says it shows its description. **Open question** (see below).
- The Resource Silo does not upgrade the Marketplace in the engine's data (it only requires it), so it shows its description, not the trading window. The roadmap line "Marketplace and Resource Silo open their screens" is read as the Marketplace only.

## Decided

- One rule, no per-building list: `openedBy` in `game/heroes/town-picture.js:50` returns `{ opens: 'message', message: <description> }` when nothing else matches and the building has a description. A new building then needs data only.
- The window is the same message window the Mystic Pond uses (`data-town-message`, `app/heroes/modules/town-screen-view.module.js:213`), so no new event or module.
- The building's picture in the window waits for sprites (10.1), as in the Hall and popups.

## Left for later

- The Shipyard's own window and "Cannot build another boat" (7.10).
- A building just built fades in (6.3.5, own part).

## For the build

- Rules: `game/heroes/town-picture.js` (`openedBy`, `OPENED_BY_ID`, lines 43-70; the comment at 43 lists what opens what and must be updated).
- View: `app/heroes/modules/town-screen-view.module.js:198-216` (`renderBuilding`), and the click handler around line 390-400.
- Tests: `tests/behavior/behavior.town-picture.test.js`, `describe('clicking')` at line 251; helpers `readTownMessage` (`tests/behavior/town-screen.utils.js:204`). Build towns with `aScenario()`/town builders and test definitions, not real entries.

## Open questions

- Brotherhood of the Sword: open the Tavern window (engine) or show its description (our earlier note)?
