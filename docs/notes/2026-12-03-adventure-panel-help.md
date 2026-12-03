# Hero list, town list, resource bar and date: status bar and right-click (2026-12-03)

Roadmap 2.5, its last box: "Hovering a hero or town in the lists, the resource bar and the date". The ten adventure buttons got their status bar names and help popups in `2026-12-03-adventure-button-help.md`; this part does the same for the rest of the adventure panel: the hero list, the town list, the resource bar and the date.

## The rules, as checked

Checked against two copies of the game's help file (the original English text file, which has both columns, and the HD mod's English copy, which agrees but for one word), the wiki's copy of `Help.txt` (right-click column only, which matches the original), the game's manual as quoted by the wiki and a web search, and the reference engine's adventure map (its hero and town lists and its resource bar).

The help file has a row for each, a rollover (status bar) text and a right-click text:

| Row | Rollover | Right-click |
| --- | --- | --- |
| Hero Portrait | Hero Portrait | {Hero Portrait} Click once to select this hero and center the adventure map on their location.  Click again to enter and view the Hero Screen. |
| Town Portrait | Town Portrait | {Town Portrait} Click once to select this town and center the adventure map on its location.  Click again to enter and view the Town Screen. |
| Gold | Gold | Amount of gold in your treasury (the HD copy: "Amount of gold in treasury") |
| Wood | Wood | Your total available wood |
| Mercury | Mercury | Your total available mercury |
| Ore | Ore | Your total available ore |
| Sulfur | Sulfur | Your total available sulfur |
| Crystal | Crystal | Your total available crystal |
| Gems | Gems | Your total available gems |
| Date | Date | {Date} Current Month, Week, and Day |

What the reference engine does instead:

- **Hero list**: hovering a hero names it in the status bar (the hero's name, followed by its movement points, which is the engine's own addition). A right click shows the hero's box, the same as a right click on the hero on the map.
- **Town list**: hovering a town names it. A right click shows the town's box.
- **Resource bar**: no status bar text. A right click shows its own "Kingdom Resources" popup (`core.genrltxt.270`) with each resource's amount and daily income.
- **Date**: no status bar text, no popup.

The manual says right-clicking "most game or interface items" shows more about the item while the button is held; a tutorial and a fan manual (web search) say right-clicking a hero's portrait gives quick information on that hero, which matches the engine's hero box rather than the help file's "Click once to select ..." text.

So:

- **Right click on a hero in the hero list: the hero's box.** Engine, manual, tutorial (three sources).
- **Right click on a town in the town list: the town's box.** Engine only; the same as the hero list and the map.
- **Hovering a hero or town in the lists**: sources disagree (engine: the name; help file: "Hero Portrait" / "Town Portrait"). Open question; we propose the name.
- **Hovering a resource: its name ("Gold").** Help file (two copies); the engine shows nothing.
- **Right click on a resource**: sources disagree (help file: "Amount of gold in your treasury"; engine: the Kingdom Resources popup with income). Open question; we propose the help file's text. Its income popup is close to 3.2's optional income tooltip and can come with it.
- **Hovering the date: "Date"; a right click: "Date" over "Current Month, Week, and Day".** Help file only; the engine shows nothing. Open question bundled with the one above.
- **A greyed-out item, leaving it**: as with the buttons, the status bar empties when the mouse leaves.

## What we decide

- The help texts for the resources and the date sit with the buttons' texts: `app/heroes/presentation/adventure-button-help.js` becomes `adventure-panel-help.js`, with the resource rows by resource type (`WOOD_PILE`, ...) and a `date` entry. A resource's status bar text is its name from `game/data/resources.json`, as the bar already shows it.
- The resource popup has no title, only the line (the help file's row has no `{title}`); `help-popup.js` takes an optional title. It shows in the middle of the map, as the buttons' popups do.
- The hero and town boxes open at the pointer, as the map's right-click popup does (`info-popup.module.js`), by the same code, so a hero in the list and on the map show the same box.
- The browser's own tooltips (`title`) go from the hero list, the town list and the resource bar, as they went from the buttons. The hero list's "<name>, asleep" moves from `title` to `aria-describedby`, pointing at a hidden "asleep" span by the list (`#hero-asleep-description`), which `readSleepingHeroesInHeroList` reads already (`description: /asleep/`); the test library doesn't read `aria-description`.
- Phones: a finger held on a list item, a resource or the date opens the same popup; lifting it closes it, and the lift doesn't select the hero or town (as on the buttons).
- No movement points in the hero's status bar text (the engine's own addition).

## Refactor first

- **A shared hold-to-show helper.** The right-button-or-long-press-then-release logic is written out in `adventure-button-help.module.js:61-85`, `info-box.module.js:233-247`, `battle-view.module.js` and `camera.module.js:200-207`. This part needs it twice more (the lists). Extract it once (`app/heroes/presentation/hold-popup.js`: opens on right button down or after the long press, closes on release, swallows the click after a long press) and use it in the button help module and the new code; the info box can move to it in the same commits. Small, covered by `behavior.adventure-button-help.test.js` and `behavior.info-box.test.js`. Own commits at the start of the PR.
- **Info popup by entity.** `info-popup.module.js:198-219` `open(tile, pointer)` looks up the entity on the tile and then fills the box. Split it into the lookup and `openFor(entity, pointer)`, and add a `ui.object.info.requested` / `ui.object.info.dismissed` pair (`{ entityId, pointer }`) next to `ui.tile.info.requested` (`app/events.js:217-218`), which the hero panel and town list modules emit. Small.

## For the build

- `app/heroes/modules/adventure-button-help.module.js` → `adventure-panel-help.module.js`: listens on the whole panel (`.adventure-lists`, `#resource-bar-list`, `#calendar-status`) for the status bar text; buttons, resources and date open the help popup.
- Hero list items: `app/heroes/modules/hero-panel.module.js:120-142` (`renderHeroItem`; `title` at 129 and 184). The right click / long press emits `ui.object.info.requested` with the hero's id.
- Town list items: `app/heroes/presentation/town-list.js:12-14` (`title`), clicks in `app/heroes/modules/town-list.module.js:51-80`.
- Resource items: `app/heroes/modules/hud.module.js:46-67` (`item.title` at 51). The date: `#calendar-status` (`index.html:93`), written by `hud.module.js`.
- Tests: `tests/behavior/behavior.adventure-button-help.test.js` becomes `behavior.adventure-panel-help.test.js` (its long press and right-button helpers are there); helpers in `tests/behavior/adventure-panels.utils.js` (`getHeroInHeroList`, `getTownInTownList`, `getResourceBarItems`, `expectStatusBarText`, `queryHelpPopup`/`readHelpPopupText` at 117-127, which look a popup up by title: the resource popup has none, so they need a by-text lookup). The hero box popup is read with `readArmySlots` and `queryInfoPopup` (`adventure-map.utils.js:99`) as in `behavior.info-popup.test.js`.

## As built

- `app/heroes/presentation/hold-popup.js` (`createHoldPopup`) holds the right-button-or-long-press logic for `adventure-panel-help.module.js` and `info-box.module.js`. The battle and camera modules keep their own: the battle's popups depend on the hex under the pointer, the camera's on the map's own pointer handling.
- `adventure-panel-help.module.js` listens on `.adventure-lists` and `.resource-bar`. A hero or town opens the map's popup through `ui.object.info.requested` / `ui.object.info.dismissed` (`createMapObjects().getEntityById`); a button, resource or the date opens the help popup, whose title is optional.
- One scenario more than planned: the town's box in the list shows the town's garrison.

## Left for later

- The resource bar's income popup (the engine's "Kingdom Resources") with 3.2's optional income tooltip, if the user wants it.
- The hero and town lists' scroll arrows ("Scroll Hero List", "Scroll Town List"): the lists have no scroll arrows yet.
- The minimap's text, the town screen's and battle screen's own help lines: as `2026-12-03-adventure-button-help.md` says.
