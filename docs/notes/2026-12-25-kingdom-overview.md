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

2.6.1 to 2.6.4c are built; 2.6.5 to 2.6.7 are left.

Seven parts, each its own PR. The later ones build on 2.6.1 but not on each other, except 2.6.7.

1. **2.6.1 The heroes**: the screen, a row for each hero without artifacts, opening the hero screen from it.
2. **2.6.2 What a hero's row explains**: status bar texts, the messages and right-click popups of skills, specialty, experience, spell points, morale and luck, and the creatures' popups (built, see below).
3. **2.6.3 The heroes' artifacts**: equipped, miscellaneous and backpack, with their popups (built, see below).
4. **2.6.4 The towns**, in three: the list (2.6.4a), the creatures' growth and recruiting (2.6.4b), what the row explains (2.6.4c). Planned below.
5. **2.6.5 Mines and daily income**.
6. **2.6.6 Controlled locations**.
7. **2.6.7 Rearranging from the overview**: creatures and artifacts, also between heroes; with it clicking a creature and its status bar texts, asking to combine artifacts or take a combination apart, and the hero screen shown while the right button is held on a portrait.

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

## 2.6.2 What a hero's row explains (built 2026-12-25)

### The rules, as checked

Checked against the wiki's copies of the game's text files (`HeroScrn.txt`, `GENRLTXT.TXT`, `ARRAYTXT.TXT`, `Overview.txt`; rows counted from 0) and an open-source engine's overview window. The wiki has the texts, but not that the overview uses them: that is engine only.

- **Status bar**, the hero screen's texts:
  - a primary skill: "View %s Info" (`HeroScrn.txt` 1);
  - morale and luck: "View Good Morale Info", "View Neutral Morale Info", "View Bad Morale Info" (3 to 5), the same for luck (6 to 8);
  - experience: "View Experience Info" (9); spell points: "View Spell Points Info" (22); specialty: "View Special Ability Info" (27);
  - a secondary skill: "View %s %s Info", level and name (21); nothing over an empty place;
  - the portrait: "%s the %s", name and class (`GENRLTXT.TXT` 15);
  - the button that closes the screen: "Exit" (`GENRLTXT.TXT` 600).
- **A click** on any of these but the portrait and Exit opens a message, and **a right click** shows the same text while held (engine only). The texts are the ones the hero screen's popups have: `ARRAYTXT.TXT` 2 to 5 for the primary skills, `GENRLTXT.TXT` 2 for experience and 205 for spell points, the skill's own description, the specialty's description, and morale or luck with its modifiers. Primary and secondary skills come with their picture.
- **A creature**: a right click shows its window. A click selects it, to move it (2.6.7).
- **The portrait**: a right click shows the hero screen while held (engine only).

### What we decided

- A click opens the message and a held right button the popup, for the same parts and with the same text.
- A finger held still shows the popup too, as on the adventure map's panel, so a phone can read a creature's window.
- Until 2.6.7 a click on a creature does nothing and the status bar stays empty over it, as "Select Pikeman" would name something that can't be done yet.
- The status bar stands beside the Exit button, in the line that button already takes, so the rows keep their height on a phone.
- The browser's own tooltips (`title`) on the row's parts go: the status bar says it.
- **Morale and luck on the other screens too:** the hero screen and the heroes' meeting say "Good Morale" today, where the game's text is "View Good Morale Info". The text is set in one place, so all three change.

### Escape under a message

A message opened over a screen doesn't get Escape: the screen behind it closes, and the message stays. Seen in Chromium on `main`, with the specialty's message over the hero screen. The keyboard module takes the last dialog in the page as the top one, and a message is in `.viewport`, before the screens. PR #370 (7.16.10a) has the fix in `findTopScreen` (`app/modules/keyboard-shortcuts.module.js:26`): an open message comes first. This part makes it easy to run into, so it needs the same fix, with the same lines, so the two merge cleanly.

### For the build (2.6.2)

- **Refactor first** (its own commit): `hero-screen-view.module.js` works out what each part explains inside its popup code (`renderPrimarySkillPopup` `:368`, `describeBox` `:378`, `renderPopupFor` `:388`, `describeSpecialty` `:562`), always for the selected hero. Move it to a new `app/heroes/presentation/hero-explanations.js`, given the hero, the definitions and which part: it returns the title, the lines and the picture, and renders the popup from them. The hero screen's popups and the overview's popups and messages then share it. Artifacts, Dismiss Hero and army slots stay in the hero screen. `behavior.hero-screen.test.js` ("right-click popups"), `behavior.hero-specialties.test.js` and `behavior.morale-and-luck.test.js` cover it.
- **Module:** `kingdom-overview-view.module.js` only. The hero is the row's (`renderHero` `:90`), not the selected one. No new event: it also produces `ui.notice.opened` (`APP_UI_NOTICE_OPENED`), as `showSpecialtyMessage` does (`hero-screen-view.module.js:584`). Nothing is saved.
- **The message** (`showInteraction`, `app/ui/interaction-modal.element.js`): `title`, `message`, `details` for further lines (experience, the modifiers of morale and luck), `rewards` for a picture. `describeGains` (`app/heroes/presentation/visit-rewards.js`) has the pictures of a secondary skill and, as `wantedPrimarySkills`, of a primary skill with its value, but leaves out a skill at 0.
- **Popups:** `createHoldPopup` (`app/heroes/presentation/hold-popup.js`) handles the right button and the held finger, as in `adventure-panel-help.module.js:116`. Its `contextmenu` handler stops the browser's menu on the whole target, so keep it to the overview. Place every popup with `showCreatureWindowUnder` (`creature-window.js:174`), which puts it above when there is no room below: the last row is near the bottom. A creature's popup is `renderCreatureWindow` with `describeCreatureWindow({ ...stack, hero, definitions })`. Closing the overview closes the popup.
- **Status bar:** `data-status` on the parts, read on `mouseover` and `mouseout` as `hero-screen-view.module.js:760` to `:788`. `secondarySkillStatusText` has the secondary skills' text. `showMoraleOrLuck` (`app/heroes/presentation/morale-and-luck.js:31`) sets morale's and luck's.
- **Markup and styles:** `kingdom-overview-template` (`index.html:1018`) gets the status bar (`role="status"`, labelled "Kingdom Overview status bar") beside Exit; the row template (`:1033`) its `data-status` texts. `game/ui/kingdom-overview.css`: `.kingdom-overview__window` and `.kingdom-overview__close`; `.hero-screen__status-bar` (`hero-screen.css:591`) has the look.
- **Test helpers:** hovering, clicking, holding the right button and holding a finger on a part of a row, and reading the status bar, in `tests/behavior/kingdom-overview.utils.js`. `readMessageTitle`, `readMessage`, `readMessageDetails` and `readMessagePictures` are in `adventure-panels.utils.js`, the creature window's readers in `creature-window.utils.js`.
- **Work in progress:** PR #383 moves the event imports of `hero-screen-view.module.js`, and moves many events to a new `app/heroes/events.js`: whichever merges second needs a small merge.

### Scenarios (2.6.2)

`tests/behavior/behavior.kingdom-overview-explanations.test.js` (new)

The status bar
- names the hero and their class over the portrait
- says "View Attack Info" over Attack, and the same for the other primary skills
- says what a click explains over experience, spell points and the specialty
- names the level and the skill over a secondary skill
- stays empty over an empty secondary skill place
- says "View Good Morale Info" over good morale
- says "Exit" over the Exit button
- is cleared when the mouse moves off a part

Clicking a part opens a message
- a primary skill: its description and picture
- a primary skill at 0: its picture too
- experience: the level, the next level and the experience in full
- spell points: the hero's points and maximum
- the specialty: its description
- a secondary skill: its description and picture
- morale: its description and modifiers
- luck: its description and modifiers
- with two heroes, the message is about the hero whose row was clicked
- closing the message comes back to the overview

Holding the right button
- on a skill shows its description until the button is let go
- on a creature shows its window, with the attack and defense that row's hero gives it
- on an empty army slot shows nothing

Holding a finger
- on a creature shows its window until the finger lifts
- on a skill shows its popup, and lifting the finger opens no message

`tests/behavior/behavior.kingdom-overview.test.js` (added to)
- Escape leaves the overview open while a message is over it (with the Escape fix)

Changed: `behavior.morale-and-luck.test.js` (`:212`) expects "View Good Morale Info" on the hero screen.

## 2.6.3 The heroes' artifacts (built 2026-12-26)

### The rules, as checked

Checked against the wiki's copies of the game's text files (`Overview.txt`, `GENRLTXT.TXT`, `HeroScrn.txt`, `artraits.txt`), its changelog of the game's patches, the user's screenshot of the heroes (above) and an open-source engine's overview window. "Engine only" marks what nothing else says. The manual's picture (page 57) shows the towns, so it doesn't help here.

- **Where:** the lower part of a row's right half: "Artifacts", three buttons beside it, and one line of artifacts under them (screenshot, `Overview.txt` and engine).
- **The buttons:** "Equipped", "Miscellaneous" and "In Backpack" (`GENRLTXT.TXT` has the three together; that they are the buttons' labels is engine only). One is on at a time, "Equipped" when the screen opens, each row on its own (engine only).
- **Equipped**, nine places: helmet, cape, necklace, weapon, shield, torso, right ring, left ring, feet (engine only for the order).
- **Miscellaneous**, "items which are in effect but do not need to be equipped" (`Overview.txt`), nine places: the five misc slots, the Ballista, the Ammo Cart, the First Aid Tent and the spell book. The Catapult isn't there (engine only).
- **Backpack**, eight places with an arrow at each end. The arrows move the backpack round by one, as the hero screen's do, and are greyed out while everything fits (engine only).
- **Status bar:** "View Equipped Artifacts", "View Miscellaneous Items", "View Hero's Backpack" over the buttons (`Overview.txt`); "View %s Info" over an artifact and "Empty" over an empty place (`HeroScrn.txt`).
- **A right click** on a button shows its help (`Overview.txt`):
  - "Equipped": "Displays the artifacts that the hero currently has equipped."
  - "Miscellaneous": "Displays items which are in effect but do not need to be equipped."
  - "Backpack": "Displays items that are currently in the hero's backpack."
- **A right click** on an artifact shows its description; on a place locked by a combination, nothing (engine only). On a combination it asks to take it apart, and on the last part of a full set to combine it, as on the hero screen (engine only).
- **A click** on an artifact picks it up (engine; the changelog's "Clicking on a hero's equipped artifact in the kingdom overview screen will not switch automatically to the back pack" agrees that a click does something there). A click on the spell book opens it (engine; `artraits.txt`: "Left-click on the spell book to view your spells.").

Not confirmed in the game: everything marked "engine only".

### What we decided

- Looking only: clicking an artifact does nothing until 2.6.7, which moves them. Asking to combine or take apart also changes what the hero wears, so it comes with 2.6.7; until then a right click on those artifacts shows their description.
- The spell book opens on a click, since that moves nothing. It first selects its hero and centres the map on them, as clicking the portrait does: a spell picked from it is cast on the map, by that hero.
- The arrows turn the hero's real backpack, so the hero screen shows the same order afterwards, also after a reload.
- A row keeps the list picked while the overview is open, also after its hero's screen was opened and closed. Opening the overview again starts at "Equipped".
- A finger held still shows the popups too, as for the rest of the row (2.6.2).
- A place locked by a combination looks and reads as on the hero screen ("Locked", "Locked by Angelic Alliance").
- The spell book's place says "View Spells", as on the hero screen, and "Empty" without a book. Its popup is `artraits.txt`'s text above.
- No pictures yet (10.1): an artifact shows its name in its frame, as on the hero screen.
- On a desktop the line fills the free lower half of the row, so four rows still fit. On a portrait phone each row gets taller by the two lines.

### For the build (2.6.3)

- **Refactor first** (small, its own commit): the popup of an artifact is put together the same way in `hero-screen-view.module.js:351` and `hero-exchange-view.module.js:220`. Move it to `renderArtifactPopup(document, artifactId, definitions)` in `app/heroes/presentation/artifacts.js` before a third copy appears. `behavior.hero-screen-artifacts.test.js` ("descriptions and status bar") and `behavior.hero-exchange-artifacts.test.js` cover it.
- **New file** `app/heroes/presentation/kingdom-overview-artifacts.js`: fills a row's three lists and shows the picked one. `showArtifactFrames` (`app/heroes/presentation/artifacts.js`) does the frames as it is: it takes the row's `[data-artifact-slot]` places and its backpack places, sets the status texts and `data-artifact`, and shows locks. `kingdom-overview-view.module.js` keeps the picked list by hero id and forgets it on closing, because `showHeroes` draws every row anew.
- **Events:** nothing new. `APP_COMMAND_HERO_BACKPACK_SCROLL_REQUESTED` gets an optional `heroId`: its handler (`hero-artifacts.module.js:311`) passes it to `rearrange`, which already falls back to the selected hero. The overview also produces `APP_UI_SPELL_BOOK_OPEN_REQUESTED` with `heroId`; it already closes on `APP_UI_ADVENTURE_SPELL_PICKED`. Selecting and centring are the first half of `openHero`.
- **Arrows:** disabled with eight artifacts or fewer in the backpack. `scrollBackpack` (`game/heroes/artifacts.js`) refuses only up to five, so it needs no change. A scroll draws the row anew: give the focus back to the same arrow, or a second Enter would press Exit.
- **Popups:** `openPopup` in the view module gets two more sources, a place with `data-artifact` and a list button; both use `showCreatureWindowUnder`, as the last row is near the bottom. A click on an artifact has to stay silent.
- **Markup:** in `kingdom-overview-hero-template` (`index.html:1036`), under the secondary skills: a `role="group"` "Artifacts" with three `aria-pressed` buttons (`data-status`), and the lists "Equipped", "Miscellaneous" (its last place the spell book's button) and "In Backpack" (with two arrows). The lists not shown are `hidden`.
- **Styles:** `game/ui/kingdom-overview.css`, `.kingdom-overview__skills`: a second and third grid row across all columns, about 18 and 42 of the row's pixels, which fits the 114 it has. A grid list needs its own `&[hidden] { display: none }`. The portrait phone's `min-block-size` grows.
- **Test helpers** (`tests/behavior/kingdom-overview.utils.js`): `portraitIn` finds the row's only button, which breaks once a row has more: take the first one. New: picking a list, reading the shown places, hovering, clicking, holding and touching a place, clicking an arrow. The spell book's readers are in `spell-book.utils.js`; `anArtifactDefinition` and `aWarMachineDefinition` in `builders.js`.
- **Demo map:** check that a red hero wears something in each list for the screenshots; else set it in the screenshot's own scenario.
- **Work in progress:** PR #383 moves the event imports of `hero-artifacts.module.js`, `hero-screen-view.module.js` and `hero-exchange-view.module.js`, PR #370 and the session on 10.7.1 add screens to `index.html`, `events.js` and `styles.css`: neighbouring lines only. The session on 7.9.2 works on the computer heroes.

### Scenarios (2.6.3)

`tests/behavior/behavior.kingdom-overview-artifacts.test.js` (new)

The lists
- shows the equipped artifacts first, each in its place
- "Miscellaneous" shows the misc artifacts, the war machines and the spell book
- "In Backpack" shows the backpack's first eight artifacts in order
- picking a list in one hero's row leaves the other heroes' rows as they were
- the picked list is still shown after opening and closing the hero's screen
- opening the overview again starts at the equipped artifacts
- shows a place locked by a combination as locked
- shows a spell book's place empty for a hero without one

The backpack's arrows
- the right arrow shows the second to the ninth of nine artifacts
- the left arrow shows the ninth and then the first seven
- the arrows turn the backpack of the row's hero, not the selected one's
- pressing Enter again on an arrow moves the backpack again
- the arrows are greyed out with eight artifacts or fewer
- the hero screen shows the order the backpack was left in

The spell book
- clicking it opens that hero's spell book
- its hero is the selected one back on the map
- casting an adventure spell from it closes the overview

The status bar
- says what each of the three buttons shows
- names an artifact
- says "Empty" over an empty place

Holding the right button
- on an artifact shows its name and description until the button is let go
- on each of the three buttons shows its help
- on the spell book shows its help
- on an empty place shows nothing
- on a locked place shows nothing

Holding a finger
- on an artifact shows its description until the finger lifts

`tests/behavior/behavior.kingdom-overview.test.js` (added to)
- an artifact moved to the backpack on the hero screen has moved in the overview

## 2.6.4 The towns (2.6.4a built 2026-12-26)

### The rules, as checked

Checked against the wiki's copies of the game's text files (`Overview.txt`, `GENRLTXT.TXT`), the user's screenshot of the towns (above) and an open-source engine's overview window. "Engine only" marks what nothing else says.

- **The two buttons** at the bottom right: "View Heroes" and "View Towns", with the help "View the heroes currently under your command." and "View the towns you control." (`Overview.txt`). The one whose list shows is greyed out (screenshot and engine).
- **Headings:** "Town", "Garrison Hero", "Visiting Hero" (`Overview.txt`).
- **A row:** picture, name, hall, fort and gold a day; the garrison hero's place and the visiting hero's, each with seven slots in two lines (screenshot and engine). The garrison's creatures stand in the garrison hero's half also with no hero there (engine only).
- **Creatures:** at the bottom left "Creature Bonuses" with each dwelling's growth ("+29"), at the bottom right "Creatures Available" with how many it has for hire (screenshot; `GENRLTXT.TXT` 265 and 266). The creature shown is the upgraded one once its dwelling is upgraded (engine only).
- **The gold a day** is the town's own, mines not counted (engine only).
- **The towns come** in the town list's order (engine only).
- **Which list opens:** the one last shown, the heroes the first time (engine only).
- **A click** on the picture opens the town, and leaving it comes back to the overview (engine only).
- **For 2.6.4b:** a click on a creature of either line opens its recruit window, and the recruits join the garrison (engine only).
- **For 2.6.4c** (engine only for which text shows where): over a creature "%s growth per week" (`GENRLTXT.TXT` 588); a right click on a growth lists "Weekly %s growth is %d" with "Basic growth" and the other parts (589 to 591); over the hall and the fort their names, and a right click their descriptions.

The engine also has shortcuts of its own (the hall opens the Hall, the fort a window to recruit everything, the gold the Marketplace). They are not in the original, so they are left out.

### What we decided

- Garrison heroes wait for 6.4: the garrison hero's place stays empty and the garrison's creatures stand beside it.
- Opening a town selects nothing and doesn't move the map, unlike opening a hero: the town screen doesn't need its town selected.
- The list last shown is remembered until the page is reloaded; nothing is saved.
- Until 2.6.4b the lower line of a row is left out, so on a desktop the row keeps its height with the line empty.
- Until 2.6.4c the town's name for the picture's button is all a row says: no status bar text or popup, and a right click on its creatures shows nothing. The two buttons get their status bar texts and help at once, as they are markup only.
- Moving creatures between the garrison and the hero is 2.6.7.

### How 2.6.4a was built

- A hero's row is drawn by `app/heroes/presentation/kingdom-overview-hero-row.js`, a town's by `kingdom-overview-town-row.js` beside it; `kingdom-overview-view.module.js` gathers what a town's row shows.
- The template holds the headings and the rows of both lists, each marked with `data-list`; the module hides the list not shown and draws only the other.
- The overview is drawn anew on `APP_FACT_TOWN_LEFT`, one event for everything done in the town. Nothing new is saved.
- The town screen has the overview's `z-index` and is appended after it, so it lies on top. It uncovers the map on closing only when it covered it.
- **For 2.6.4b and 2.6.4c:** a right click takes only the army slots of a hero's row (`.kingdom-overview__army`), so a town's slots need their own popup.

### Scenarios (2.6.4a)

`tests/behavior/behavior.kingdom-overview-towns.test.js` (new)

- the View Towns button shows the player's towns in the town list's order, without other players' towns
- the View Heroes button brings the heroes back
- a town's row shows its name, hall, fort and gold a day
- a town's row shows the garrison's creatures in their slots
- a town's row shows the visiting hero and their creatures
- a town without a fort or a visiting hero shows those places empty
- opening the overview again shows the list last shown
- clicking a town's picture opens that town's screen
- leaving the town comes back to the overview, which shows the creatures moved there

## 2.6.4b The towns' creatures (built 2026-12-30)

### The rules, as checked

Checked again against the user's screenshot of the towns (above), the wiki's copies of the game's text files (`GENRLTXT.TXT` 17, 265, 266) and an open-source engine's overview window and town code. "Engine only" marks what nothing else says.

- **The line** runs along the bottom of the row: "Creature Bonuses" and the growths on the left, "Creatures Available" and the counts on the right (screenshot, texts and engine). The English heading says "Bonuses", but the number is the whole weekly growth, as on the town screen (engine; the Polish text is simply "Growth").
- **A place for each of the seven levels** on both sides. A level without a dwelling leaves its place empty rather than closing the gap (engine only).
- **The creature** is the upgraded one once its dwelling is upgraded (engine only).
- **A click** on either side opens that dwelling's recruit window, also with none left to hire (engine only).
- **The recruits** join the town's garrison, never the visiting hero (engine only). With no room: "There is no room in the garrison for this army." (`GENRLTXT.TXT` 17), as on the town screen.
- **Dungeon's Portal of Summoning** is an eighth place, after the seven levels: on the right with how many it offers, and on the left with "+0", as nothing grows there (engine only).

Not confirmed in the original game: everything marked "engine only", the Portal's place above all.

### Decided

- The Portal's creature shows on the right only, in an eighth place that is there only while the Portal offers something. A "+0" on the left would say nothing (agreed with the user, 2026-12-30).
- With an empty Portal nothing shows; its message stays on the town screen's picture.
- The recruit window closes after recruiting, as on the town screen, and the overview takes the focus back.
- The no-room message is the usual message window over the recruit window, which stays open.
- Status bar texts and right-click popups over these creatures are 2.6.4c. Until then a creature's button only has its name for screen readers ("Recruit Pikemen") and no browser tooltip.
- Recruiting everything at once is the engine's own addition: left out, as said under 2.6.4.

### How it is built

- What a town has for hire, the Portal's offer included, comes from `game/heroes/state/town-creatures.js`, for the town screen and the overview alike.
- `kingdom-overview-view.module.js` opens the shared recruit window over the overview and asks for the recruits with `APP_COMMAND_TOWN_RECRUIT_REQUESTED`, which needs no open town. No new events, nothing new saved.
- The town module's messages (`APP_UI_TOWN_MESSAGE_OPENED`) show on the town screen while a town is open, and as a notice while the overview's own recruit window is.
- The creatures' buttons are marked `data-recruits-from`, not the town screen's `data-recruit-tier`, which `town-recruit-view.module.js` listens for on the whole page.

### Scenarios (2.6.4b)

`tests/behavior/behavior.kingdom-overview-towns.test.js` (added to)

A town's creatures
- a town's row shows each dwelling's weekly growth, with an empty place for a level without a dwelling
- a town's row shows how many creatures each dwelling has for hire
- an upgraded dwelling shows the upgraded creature in both lists
- the Portal of Summoning's creature shows after the seven levels among the creatures for hire

Recruiting
- clicking a creature for hire opens its recruit window
- clicking a creature's growth opens the same window
- with two towns, the recruits join the garrison of the town whose row was clicked
- recruiting takes the cost off the resources and leaves fewer for hire in the row
- recruiting the Portal of Summoning's creature puts it in the garrison and leaves fewer in the row
- Escape closes the recruit window and leaves the overview open
- with the garrison full, says there is no room, and the recruit window is still open after the message

## 2.6.4c What a town's row explains (built 2026-12-30)

### The rules, as checked

The texts are checked against the wiki's copies of the game's text files (`GENRLTXT.TXT`, `TCommand.txt`; rows counted from 0). Where each one shows is from an open-source engine's overview window only: the wiki has no page on this screen. What growth is made of is checked against the wiki's `Growth` page and the same engine.

- **Status bar**
  - the hall and the fort: the building's name; nothing over the place of a missing fort;
  - a creature, in "Creature Bonuses" and in "Creatures Available" alike: "%s growth per week" (`GENRLTXT.TXT` 588), the creature in the singular;
  - the visiting hero: "Select %s (visiting)" (`TCommand.txt` 32) before the first click, which picks the hero, and "View %s" (4) before the second, which opens their screen;
  - the picture and the gold a day: nothing.
- **A right click**
  - on the hall or the fort: the building's name, picture and description;
  - on a creature's growth: "Weekly %s growth is %d" (589), then a line for each part, with the creature's picture:
    - "Basic growth %d" (590);
    - the Castle or the Citadel, "Castle +14";
    - the horde building, "Griffin Bastion +3";
    - "External dwellings %+d" (591), one for each flagged dwelling of the creature;
    - the Grail building, half of all the lines above, rounded down;
  - on a creature for hire: the box the town picture shows for a dwelling: the creatures' name and picture, "Available: " (217) with the number, "Cost Per Troop" (346) and the cost;
  - on a stack of the garrison or of the visiting hero: its creature window;
  - on the visiting hero: the box a right click on the hero shows on the map.
- **A part that adds nothing has no line** (engine only).

The wiki's `Growth` page agrees on the parts and their order of counting: Citadel and Castle multiply the basic growth only, a flagged dwelling adds one, the Grail's bonus comes last.

### What we decided

- **One click on the visiting hero opens their screen.** Picking the hero first is for moving them and their creatures, which comes with 2.6.7 and 6.4. So the status bar says "View Christian". As from a hero's row, it selects the hero and centres the map on them, and closing the hero screen comes back to the towns.
- **Over the picture** the status bar gives the town's name, and over the gold "Daily income": ours, as the browser's own tooltips on the row go (2.6.2 did the same).
- **Over a creature for hire** the status bar says "%s growth per week" too, though the number there is how many wait. The user chose this (2026-12-30) over the town screen's "9 Pikemen available, +14 growth".
- **The Portal of Summoning's creature** gets the box of a creature for hire, but no status bar text, as it has no growth of its own.
- The status bar stays empty over the armies' stacks, as over a hero's (2.6.2), until 2.6.7 lets the player pick them.
- A finger held still shows the popups too, and lifting it doesn't open the recruit window.
- **Flagged dwellings** share one line with their number, rather than a line each.
- The picture has no popup: the row already shows all that the town's popup on the map does.

Left for later: moving creatures and artifacts (2.6.7), garrison heroes (6.4), the Legion artifacts' lines in the growth (7.8.9), pictures (10.1).

### For the build (2.6.4c)

- **Refactor first** (small, its own commit): `dwellingGrowth` (`game/heroes/creature-growth.js:8`) adds everything up in one go. Split it into the parts, `[{ source, name, amount }]`, and let the growth be their sum, so the popup's lines and the number in the row can't disagree. The sum stays the same: the rounded-down bonus is `floor(growth * percent / 100)` either way. `describeCreatureGrowth` (`:21`) then carries `growthParts` beside `growth`, and `describeTownCreatures` (`game/heroes/creature-recruitment.js:49`) passes it on with its `...tier`. Callers of `dwellingGrowth` and `describeCreatureGrowth`: `fort-window.js:16` and `:31`, `creature-recruitment.js:60` and `:80`, `state/towns.js:28`. The growth, Fort window and Grail behavior tests cover it.
- **Module:** `app/heroes/modules/kingdom-overview-view.module.js` and `app/heroes/presentation/kingdom-overview-town-row.js` only.
  - `openPopup` (`:147`) and `renderPopupFor` (`:134`) get the town's sources; `renderCreaturePopup` (`:123`) reads the row's hero, so a town's stack needs its own way: `townGarrison` without a hero, or the visiting hero's army with them, as `town.module.js:246` does.
  - `clickActions` (`:309`) gets the visiting hero, with `selectHero` and `APP_UI_HERO_SCREEN_OPEN_REQUESTED` as the portrait's.
  - Status texts are `data-status` on the parts; `onMouseOver` already reads them.
- **Hall and fort:** `describeTownBox` (`game/heroes/town-buildings.js:126`) also gives each one's `buildingId` and `description`; `renderBuildingPopup` (`app/heroes/presentation/building-popup.js:55`) draws the popup as it is, with the town's type.
- **A creature for hire:** `renderDwellingBox` (`building-popup.js:28`), exported and with its thumbnail optional. The creature and its cost are the last of the tier's `recruits` (the upgraded one comes last), the Portal's the only one of `portalOfferOf`.
- **The growth popup:** `renderDescriptionPopup` (`app/heroes/presentation/artifacts.js:74`) with `lines` and `picture`.
- **The visiting hero's popup:** `APP_UI_OBJECT_INFO_REQUESTED` with `{ entityId, pointer }` and `APP_UI_OBJECT_INFO_DISMISSED` on letting go, as `adventure-panel-help.module.js:92` and `:112`. The overview newly produces both; `createHoldPopup` already hands `open` the pointer.
- **Markup:** the visiting hero's place (`index.html:1338`) becomes a button, disabled without a hero, named after the hero. `readVisitingHeroInTownRow` (`tests/behavior/kingdom-overview.utils.js`) looks for an image there and changes with it. `showBuilding` (`town-box.js:6`) sets a `title`, which the row takes off again, as the map's town box keeps it; `title="Daily income"` (`index.html:1323`) goes.
- **No new event, saved fact, module or screen.**
- **Test helpers** (`tests/behavior/kingdom-overview.utils.js`): hovering, holding the right button and touching a part of a town's row, and clicking the visiting hero. `readInfoPopupLines`, `queryBuildingPopup`, `readDwellingBox` and the creature window's readers exist. The Portal's fixtures are in `summoning-portal.fixtures.js`.
- **Demo map:** Whitemoon has a Fort, a Guardhouse, Pikemen and Archers in its garrison; the growth's other lines need a Citadel built, and a hero has to walk in to be the visiting one.
- **Work in progress** (2026-12-30): the session on 7.10.8b works on `hero-routes.js`, `map-objects.js`, `bonus-objects.json` and the creature banks' tests. This part needs none of them, only `docs/ROADMAP.md` in other lines.

### Scenarios (2.6.4c, approved 2026-12-30)

`tests/behavior/behavior.kingdom-overview-town-explanations.test.js` (new)

The status bar
- names the town over its picture
- names the hall and the fort
- stays empty over the place of a missing fort
- says "Pikeman growth per week" over a creature's growth
- says the same over a creature for hire
- says "View Christian" over the visiting hero

Holding the right button on the hall or the fort
- on the hall shows its name and description until the button is let go
- on the fort shows its name and description
- on the place of a missing fort shows nothing

Holding the right button on a creature's growth
- shows the week's growth and the basic growth
- with a Citadel or a Castle, adds a line with what it brings (one case for each)
- with a horde building, adds its line for its own creature only
- with flagged dwellings of the creature, adds a line with their number
- with the Grail building, adds a line with half of the rest, rounded down

Holding the right button on a creature for hire
- shows how many there are and what one costs
- with the dwelling upgraded, shows the upgraded creature and its cost
- on the Portal of Summoning's creature shows how many there are and what one costs

Holding the right button on the armies and the hero
- on a garrison's creature shows its window, without a hero's attack and defense
- on the visiting hero's creature shows its window, with the attack and defense the hero gives it
- on an empty slot shows nothing
- on the visiting hero shows the hero's box

Holding a finger
- on a creature's growth shows its popup, and lifting the finger opens no recruit window

Opening the visiting hero
- clicking the visiting hero opens their screen
- the hero opened is the selected one back on the map
- closing the hero screen comes back to the towns
