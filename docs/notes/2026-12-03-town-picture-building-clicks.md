# Clicking the other buildings on the town picture (6.3.5)

Roadmap 6.3.5, work order 69c. Built 2026-12-30. Builds on `2026-10-23-town-picture.md`. A click on a building with no screen of its own shows its description.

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
  - The Brotherhood of the Sword upgrades the Tavern (manual: "This Tavern upgrade gives a +2 morale bonus"; engine config), so a click opens the Tavern window.
  - The Resource Silo: the manual calls it "an upgrade to the marketplace", but the engine's config only makes it require one, so there it shows its description.

Not confirmed in the game: what a click on the Brotherhood and on the Resource Silo opens. The web search found nothing on it.

## Decided

- One rule instead of a list of buildings: when nothing else matches and the building has a description, a click opens it as a message. A new building needs data only.
- The Mystic Pond's message window is used as it is; it already shows the building's picture, or a stand-in where there is no art yet.
- The Brotherhood of the Sword opens the Tavern window, and the Resource Silo shows its description.
- The Brotherhood has no `upgrades: 'TAVERN'` in the data: `buildingsInEffect` would then take the Tavern off the picture and drop its morale.
- A building without a description still does nothing.

## Left for later

- A building just built fades in (6.3.5, own part).
- Real pictures (10.1).
