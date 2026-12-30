# Clicking the other buildings on the town picture (6.3.5)

Roadmap 6.3.5, work order 69c. Plan refreshed 2026-12-30, not built yet. Builds on `2026-10-23-town-picture.md`. Today clicking a building with no screen of its own does nothing.

## Rules, as checked

Checked against an open-source engine's town screen code and faction configs, the Heroes 3 wiki's raw page source (`Translation_Data/BldgSpec.txt`, its copy of the Restoration of Erathia manual, Brotherhood of the Sword) and one web search.

- **A click** on a building shows "a menu appropriate to each building" (manual, Town View). A building without a screen shows a message with its description and its picture, closed with OK (engine only; the manual doesn't name these buildings).
- **Which ones**, of those we have: the Resource Silo and the Grail building in every town, and
  - Castle: Stables, Lighthouse, Brotherhood of the Sword (see below)
  - Rampart: Treasury
  - Tower: Library, Wall of Knowledge, Lookout Tower
  - Inferno: Order of Fire, Brimstone Stormclouds
  - Necropolis: Necromancy Amplifier, Cover of Darkness
  - Dungeon: Mana Vortex, Academy of Battle Scholars
  - Stronghold: Hall of Valhalla, Escape Tunnel
  - Fortress: Glyphs of Fear, Blood Obelisk, Cage of Warlords
- **The texts** are the buildings' descriptions, already in `game/data/towns.json` for the right-click popup. The wiki's `BldgSpec.txt` has them.
- **A building that upgrades another** opens the other's screen (engine only):
  - The Brotherhood of the Sword upgrades the Tavern (manual: "This Tavern upgrade gives a +2 morale bonus"; engine config), so a click opens the Tavern window. `2026-10-23-town-picture.md` says it shows its description, without a source.
  - The Resource Silo: the manual calls it "an upgrade to the marketplace", but the engine's config only makes it require one, so there it shows its description.

Not confirmed in the game: what a click on the Brotherhood and on the Resource Silo opens. The web search found nothing on it.

## Decided

- One rule instead of a list of buildings: when nothing else matches and the building has a description, a click opens it as a message. A new building needs data only.
- The Mystic Pond's message window is used as it is; it already shows the building's picture, or a stand-in where there is no art yet.
- A building without a description still does nothing.

## Open questions

- The Brotherhood of the Sword: the Tavern window (recommended) or its description?
- The Resource Silo: its description (recommended) or the Marketplace window?

## For the build

- `game/heroes/town-picture.js`: `openedBy` (`:51`) ends with `message ? { opens: 'message', message } : null`; fall back to `building.description` there. The Brotherhood, if it opens the Tavern, is one more entry in `OPENED_BY_ID` (`:49`). Don't give it `upgrades: 'TAVERN'` in the data: `buildingsInEffect` would then take the Tavern off the picture and drop its morale. The comment above `OPENED_BY_ID` ends "clicking them does nothing": cut it down.
- No change in the views, events or saved facts: `renderBuilding` (`app/heroes/modules/town-screen-view.module.js:276`) sets `data-town-message`, and `onClick` (`app/heroes/modules/town-recruit-view.module.js:120`) opens it with the picture.
- Tests: `tests/behavior/behavior.town-picture.test.js`, `describe('clicking')`. The Woodland town type there has a Moonwell with only a description. Helpers `readTownMessage` and `closeTownMessage` are in `tests/behavior/town-screen.utils.js:204`.
- Docs when built: "Left click" and "Not yet" in `2026-10-23-town-picture.md`, the 69c lines in `2026-12-26-boats.md` and `2026-12-26-grail.md`, and the roadmap's 6.3.5.
- Screenshots: a town with these buildings in the screenshot's own scenario, on desktop and phone.
- Other branches (2026-12-30): the Skyship (7.11.4b) changes only the Skyship's description in `towns.json`, which a click then shows. PR 326 (Griffin art) changes the town's view modules, not this rules file.

## Scenarios

`tests/behavior/behavior.town-picture.test.js`, "clicking"

- clicking a building with no screen of its own shows its description
- clicking the Brotherhood of the Sword opens the Tavern window

No test of their own: closing the message (shared, covered in `behavior.town-recruitment.test.js`) and Enter on a focused building (shared by every building; `keyboard-shortcuts.module.js` leaves the key to it).

## Left for later

- A building just built fades in (6.3.5, own part).
- Real pictures (10.1).
