# Town screen (2026-10-20)

Roadmap 2.3, the first step of Phase 4: stepping onto a town's entrance opens the town screen instead of the "Castle visited" dialog.

## How Heroes 3 does it

- **Town picture.** The top of the screen is the town, its buildings drawn on the faction's background. Clicking a building opens it.
- **Panel.** Under the picture, left to right:
  - the town's picture and name
  - the Hall and Fort icons and the gold the town makes a day
  - the creatures there are to recruit, with their weekly growth
  - two rows of seven army slots: the garrison on top, the visiting hero's army below, each led by its hero's portrait
  - the town list with its scroll arrows, and the ✓ that leaves the town
- **Resource bar.** The adventure screen's resource bar and date stay along the bottom.
- **Names.** Every town on a map has a name (Whitemoon, Kirkwall...). The map editor picks one at random from the faction's list, or the map maker sets it.
- **Leaving.** The ✓ (Enter or Escape) returns to the map, the hero still on the entrance.

## What we do

- Reaching the entrance saves `fact.town.visited`, as before; the town screen opens on it and closes on `fact.town.left`, which the ✓ (`command.town.leave.requested`) saves. A town open when the page reloads is shown again; one left before stays closed.
- The markup is `#town-screen-template` in `index.html`. `app/heroes/modules/town.module.js` says what to show and `town-screen-view.module.js` draws it. `game/ui/town.css` styles it. It covers the map, the status bar and the adventure panel, not the resource bar. While it is open the map ignores clicks and arrow keys (`ui.adventureMap.covered`), and the adventure panel is hidden.
- The town's name is the scenario's `name` for the town (`"name": "Whitemoon"`), else its type's name from `towns.json` ("Castle"). There is no random name list yet.
- The visiting hero row shows the hero's initial as its portrait and the hero's army, as the hero box does. The garrison row is empty: towns have no garrison yet.
- The town picture is drawn in CSS: sky, hills, a white castle and the green in front of it.
- On a phone in portrait, the panel puts the armies first, and leaves out the empty places of the Hall, Fort, income and recruitment.

## Not yet

- Buildings, on the picture and in the panel (6.1, 6.2), and recruiting (6.3).
- The garrison and moving creatures between the rows (6.4).
- Capturing a neutral town, the town list and the town's own name on the map came with town ownership (`2026-10-21-town-ownership.md`).
- Saves from before this change: a town visited and never left shows its town screen again after a reload, as there was no "left" fact then. Leaving it once fixes it.

## The Hall icon shows the hall level (2.3)

### The rules

- The panel's Hall icon is the picture of the town's highest hall: Village Hall, Town Hall, City Hall or Capitol, the same four pictures the town box (info box and right-click popup) shows. The game picks the frame by the town's hall level, so the icon changes as soon as a new hall is built, with the town screen still open.
- The status bar over it already names the hall ("Town Hall"); the Hall window it opens is unchanged.

### What we decide

- The icon is named after the hall, as the Fort icon is named after the fort: its `aria-label` and `title` become "Village Hall" ... "Capitol", and `data-level` (1 to 4) picks the picture. The four pictures are the town box's `.hall-icon` stand-ins (`game/ui/hud.css:639-656`), drawn over the panel's sky-and-grass frame; the shared stand-ins set `--hall-picture`, which the panel draws over its frame.
- The domain already sends `hallName` (`app/heroes/modules/town.module.js:279`, from `describeTownBox` in `game/heroes/town-buildings.js:144`); it sends `hallIcon: { name, level }` in its place (`hall` is already the Hall window). Left for later: the real hall pictures (10.1).

### For the build

- View: `app/heroes/modules/town-screen-view.module.js:341` sets only `dataset.status`; add a `showHallIcon(hall)` beside `showFortIcon` (`:172`). Markup: `index.html:298`.
- Tests: `tests/behavior/behavior.town-screen.test.js` (or `behavior.town-panel-hover.test.js` for the name). The helpers `getHallIcon` and `openHall` (`tests/behavior/town-screen.utils.js:86, 376`) find the button by the name "Hall": give them a hall-name pattern, as `queryFortIcon` does with `FORT_NAMES` (`:212`).
- The picture shows to a test as the icon's name, as the town box's does (`behavior.town-box.test.js:66`).
