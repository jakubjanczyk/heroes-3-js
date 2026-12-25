# Kingdom Overview (planned 2026-12-25)

Roadmap 2.6, work order 81. The full screen behind the adventure map's Kingdom Overview button, shown disabled since 1.3. The small overview in the info box is another thing: `docs/notes/2026-10-24-info-box-kingdom-overview.md`.

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (its copy of the game's manual, pages 20, 57 and the keyboard shortcuts; `Keybinds`; `Translation_Data/Overview.txt`, `Help.txt`, `HeroScrn.txt`, `JKTEXT.TXT`, `MineName.txt` and `GENRLTXT.TXT`) and an open-source engine's window. "Engine only" marks what the wiki doesn't say. Two web searches found nothing more.

The whole screen:

- **What it is for:** "information about all your towns, heroes, resources, and controlled locations". Two buttons at the bottom right switch between the heroes and the towns; mines, income, resources and controlled locations always show (manual and engine).
- **Opens** with the adventure map's button or K (manual, `Keybinds` and engine). It opens on the heroes the first time, and after that on whichever list was last shown (engine only).
- **Four rows** show at once, with a scroll bar for more; places without a hero or town are drawn empty (engine only; the manual's picture names the scroll bar).
- **Closing:** a button at the bottom right, "Exit" in the status bar (engine; the text is `core.genrltxt.600`).

A hero's row (the headings are the game's texts, the contents engine only):

- Two headings over the list: "Hero/Stats" and "Skills" (`Overview.txt`).
- Portrait, name, the four primary skills with their values, morale, luck, the seven army slots, spell points as "now/most", experience, specialty and up to eight secondary skills. The level and class aren't there.
- "Artifacts", with three buttons: worn ones, the "Misc" ones with the war machines and the spell book, and the backpack (`Overview.txt` has a help text for each).
- The heroes come in the hero list's order. A hero in a town's garrison is not among them, but in the town's row.
- A click on the portrait opens the hero screen; a right click shows the hero screen while held.
- A click or a right click on a skill, the specialty, experience, spell points, morale or luck explains it, as on the hero screen.
- Creatures can be moved, split and dismissed there, and artifacts moved, also between heroes.

A town's row:

- Headings "Town", "Garrison Hero" and "Visiting Hero" (`Overview.txt`).
- Picture, name, hall, fort, gold a day, the garrison's and the visiting hero's creatures, and per dwelling "Creature Bonuses" and "Creatures Available" (`core.genrltxt.265`, `266`; the rest engine only).
- A click on the picture opens the town (engine only).

The bottom and the right side:

- How many mines of each kind the player has, by the names of `MineName.txt` (manual and engine). An Abandoned Mine counts under the resource it gives (engine only).
- "Daily Income" (`core.genrltxt.255`): the gold a day (manual and engine).
- The resource bar with the date (manual and engine).
- On the right, an icon with a count for each kind of controlled location: dwellings, garrisons, the Lighthouse, with arrows to scroll (manual and engine; which ones count is engine only).

### Confirmed by screenshots

The user sent two screenshots of the original screen (2026-12-25), one of the heroes and one of the towns. They settle these "engine only" points:

- Four rows at once with a scroll bar on the left, and the contents of both kinds of row as listed above.
- A hero's row, left half ("Hero/Stats"): the portrait; beside it the name, then the four primary skills with luck above morale at their right; the seven army slots along the bottom, with counts.
- Right half ("Skills"): spell points ("90/90"), experience, specialty and the secondary skills as one line of icons, no skill level written; under it "Artifacts", its three buttons and a line of artifacts.
- Experience is shortened well below a million: "19k", "39k", "59k", "16k". From what amount isn't visible.
- A town's row: picture, name, hall, fort and gold a day; garrison hero and visiting hero, each a portrait and seven slots in two lines; at the bottom growth ("+29") and the creatures available.
- Under the list: seven mine kinds with counts and the gold a day, an empty status bar line, the resource bar with the date. Bottom right: heroes, towns (the list being shown is greyed out) and the check mark that closes the screen.
- Right edge: controlled locations with counts, and two arrows at each end (a step, and to the end).

### Not confirmed

- Everything marked "engine only" that the screenshots don't show: the empty places, which list opens first, and what clicks do.
- What the original does with the selection when a hero is opened from here. In the engine the selected hero stays as it was.

## The parts

2.6.1 is built; 2.6.2 to 2.6.7 are left.

Seven parts, each its own PR. The later ones build on 2.6.1 but not on each other, except 2.6.7.

1. **2.6.1 The heroes**: the screen, a row for each hero without artifacts, opening the hero screen from it.
2. **2.6.2 What a hero's row explains**: status bar texts, the messages and right-click popups of skills, specialty, experience, spell points, morale, luck and creatures.
3. **2.6.3 The heroes' artifacts**: worn, Misc and backpack, with their popups.
4. **2.6.4 The towns**: the two buttons, a row for each town, opening the town.
5. **2.6.5 Mines and daily income**.
6. **2.6.6 Controlled locations**.
7. **2.6.7 Rearranging from the overview**: creatures and artifacts, also between heroes.

Garrison heroes wait for 6.4. Pictures wait for 10.1.

## What we decided (2.6.1)

- The button is always enabled, also with no hero left: every place is then empty.
- It is a screen like the hero screen: it covers the map and the adventure panel, and the game's own resource bar with the date stays visible under it. So the resource bar needs no work of its own.
- Clicking a portrait selects that hero, centres the map on them and opens their hero screen, as a click in the hero screen's own list does. Our hero screen always shows the selected hero. Closing it comes back to the overview.
- The rows follow what is done on the hero screen: creatures moved, artifacts taken off, a dismissed hero gone.
- A spell cast on the map from there (hero screen, spell book) closes the overview too, as the player needs the map.
- The row is laid out as in the screenshots, with the artifacts' lines left out until 2.6.3.
- Experience is shortened from 10,000 up, rounded down to thousands ("19k"), and shows in full below that. The 10,000 is our choice.
- Secondary skills show as our initials icon with the level under it, until there are pictures.
- The status bar and explanations come with 2.6.2; until then the parts of a row do nothing when clicked, except the portrait.
- On a landscape phone the window takes the whole width, so two rows show and the rest scroll. In portrait a row's two halves stand one above the other.
- Opening a hero's screen while a town is picked in the town list selects the hero in the hero list too (`hero-panel.module.js`).
- A specialty without a picture shows its initials.

## For the build (2.6.1)

- **New module** `app/heroes/modules/kingdom-overview-view.module.js` (a `view`), registered in `app/heroes/content.js` beside `registerQuestLogViewModule` (`:41`, `:159`). `quest-log-view.module.js` is the closest example: button, template clone, focus, covering the map.
- **Markup** in `index.html`: a `kingdom-overview-template` before `hero-screen-template`, with `role="dialog" aria-modal="true" aria-label="Kingdom Overview" tabindex="-1"`, and a row template. The button (`#kingdom-overview-button`, `index.html:55`) loses `disabled` and gets `aria-keyshortcuts="K"`; the close button has `"Enter Escape"`. The keyboard module needs no change: it presses the button on the last open dialog in the page, so the hero screen, appended later, gets the keys first.
- **Name clash:** the info box's region is "Kingdom overview" too, and so is the button. Tests find the screen by its `dialog` role.
- **Styles:** new `game/ui/kingdom-overview.css`, imported in `styles.css` beside `quest-log.css`. Place it as `.hero-screen` is (`game/ui/hero-screen.css:5`, grid rows 1 and 2, `z-index: 25`) but under it, and above the map. Hide the adventure panel as `hero-screen.css` does.
- **Reads:** `heroIdsOf`, `viewingPlayer` (`game/state/queries.js`), `heroById`, `getHeroArmy`, `getHeroPrimarySkills`, `getHeroMorale`, `getHeroLuck`, `getHeroSpellPoints`, `describeSecondarySkill`, `specialtyOf`, all as `hero-screen-view.module.js` uses them. Drawing: `fillArmySlots` (`app/heroes/presentation/hero-box.js`), `showMoraleOrLuck`, `renderSecondarySkillIcon`. The empty places: four rows at least, eight heroes at most (`MAX_HEROES_PER_PLAYER`, `game/heroes/tavern.js:5`).
- **Events:** no new one and nothing saved. It produces `ui.adventureMap.covered` / `uncovered`, `command` hero select, camera centre and `ui.heroScreen.openRequested`, in that order as `selectOtherHero` does (`hero-panel.module.js:83`). It redraws its rows on `fact.hero.army.changed`, `fact.hero.artifacts.changed`, `fact.hero.selected` and `fact.entity.removed`, and closes on `ui.spellBook.adventureSpellPicked`.
- **Over the overview** the hero screen finds the map covered, so it doesn't uncover it, and its Quest Log shows no places, as over a town. The overview uncovers the map when it closes.
- **Refactor first** (small, its own commit in the same PR): the specialty's picture is worked out and drawn inside `hero-screen-view.module.js` (`:559` to `:637`, `specialtyCreatureName` to `showSpecialty`). Move it to `app/heroes/presentation/specialty-picture.js`, so the overview's rows draw the same one. `behavior.hero-specialties.test.js` covers it. The popups (`renderPopupFor`, `:385`) are 2.6.2's to move.
- **Tests to change:** `behavior.hud.test.js` (`:113`) lists the button among those shown disabled: drop it there. `behavior.adventure-panel-help.test.js` (`:131`) uses it as its greyed-out button: use Underground.
- **Test helpers:** new `tests/behavior/kingdom-overview.utils.js` (open, close, click a hero, read the rows). `getKingdomOverviewButton` is in `adventure-panels.utils.js:109`; dismissing is in `hero-screen.utils.js`.
- **Demo map:** nothing to add. Red starts with Lord Haart and Valeska; hire more in the tavern for a picture of the scrolling.
- **Work in progress:** PR #404 (7.19.2) edits the garrison window in `index.html`, PR #370 (7.16.10a) adds a screen to `index.html`, `content.js` and `styles.css`: only neighbouring lines. PR #383 moves the event imports of `hero-screen-view.module.js` and replaces how a screen knows the map is covered: whichever merges second needs a small merge.

## Scenarios (2.6.1)

`tests/behavior/behavior.kingdom-overview.test.js` (new)

Opening and closing
- the Kingdom Overview button opens the screen
- K opens the screen
- the Exit button closes it, back to the adventure map
- Escape closes it

A hero's row
- shows the hero's name, primary skills, experience and spell points
- shows experience from 10,000 up in thousands
- shows the hero's morale and luck
- shows the hero's specialty
- shows the hero's secondary skills with their levels
- shows the hero's creatures in their slots

The list
- shows the player's heroes in the hero list's order
- doesn't show other players' heroes
- shows empty places up to four when the player has fewer heroes
- shows every hero when the player has more than four
- shows only empty places when the player has no hero

Opening a hero
- clicking a portrait opens that hero's screen
- the hero opened is the selected one back on the map
- closing the hero screen comes back to the overview
- creatures moved on the hero screen have moved in the overview
- an artifact taken off on the hero screen no longer counts in the overview's primary skills
- a hero dismissed on the hero screen is gone from the overview
- casting an adventure spell from the hero's spell book closes the overview

Changed: `behavior.hud.test.js` no longer expects the button disabled; `behavior.adventure-panel-help.test.js` uses the Underground button as its greyed-out one.
