# Hero screen (2026-10-23)

Roadmap 4.3b: the Heroes 3 hero screen, with what the game knows about the hero so far and empty frames for the rest.

## How Heroes 3 does it

- **Opening it.** A click on a hero in the hero list selects them; a click on the hero already selected opens the hero screen (`CList::CListItem::clickPressed`). The selection doesn't move the camera on that second click. Clicking the selected hero on the map opens it too. In a town, the first click on the visiting hero's portrait frames it and the second opens the hero screen over the town (`CHeroGSlot::clickPressed`).
- **Closing it.** The ✓, Enter or Escape (`globalReturn`). Over a town, it goes back to the town.
- **Layout**, in the game's pixels (the screenshot of the HD version is the same at 1.8 times):
  - left: the portrait (58 × 64) and a box with the name and "Level 5 Warlock", the four primary skills (name, icon, value), Specialty, morale and luck, Experience and Spell Points, then eight secondary skills in two columns
  - right: the paper doll with 19 artifact slots (`CArtifactsOfHeroBase::slotPos`), the backpack's five slots between two arrows, Quest Log and Dismiss Hero
  - bottom: the seven army slots, and the tight / loose formation, tactics and split buttons
  - down the right side: the player's banner, a list of the player's heroes, the ✓
  - the status bar along the bottom
- **Status bar.** Hovering a part names what right-clicking it shows: "View Advanced Learning Info" over a secondary skill. Primary skills use the same text (`core.heroscrn.1` with the skill's name) and Experience its own (`core.heroscrn.9`). The game's texts weren't available; "View Attack Info" and "View Experience Info" follow the wording the screenshot shows for a secondary skill.

## What we do

- `app/heroes/modules/hero-screen-view.module.js` keeps what it shows (experience, level-ups, army) and opens on `ui.heroScreen.openRequested`, which the hero list (`hero-panel`) and the town screen ask for, and on `ui.selectedHero.clicked`. The selection module emits that one for a click on the hero's tile when the map takes clicks: not while the hero walks, a dialog or System options is open, a screen covers the map or a town is selected. It reads the hero when it opens; nothing changes the hero while it is open.
- The markup is `#hero-screen-template` in `index.html`, styled in `game/ui/hero-screen.css`. Every part is placed in the game's 670 × 584 pixels and the window scales as a whole, so it keeps the game's look on any screen; on a phone it is small.
- It covers the map (`ui.adventureMap.covered`) unless the town screen already does, and uncovers only what it covered, so closing it over a town leaves the map covered.
- What the game has no data for yet is an empty frame where Heroes 3 draws it: specialty, morale, luck, spell points (left empty until there are spells), secondary skills, artifacts, backpack, Quest Log, Dismiss Hero and the four army buttons.
- The portrait is the hero's initial, as in the hero box; the icons are the hero box's stand-ins.
- It isn't saved: a reload shows the map.

## Rearranging the army

- As on the town screen (`2026-10-23-garrison-exchange.md`, `2026-10-23-stack-splitting.md`): click a stack to frame it, then click another slot to move it, swap the two or merge them; Shift+click or the Split button (the bottom right of the four army buttons) opens the split window.
- With one army, the hero's last stack moves whole: the "leave one creature" rule only applies when it goes to another army.
- The status bar words the slots as in town without "(visiting)" or "(in garrison)": "Select Pikeman".
- `app/heroes/presentation/army-rearranging.js` holds the framing, split mode and status bar texts both screens share. The hero screen asks for the change with `command.hero.stackMove.requested` and `command.hero.stackSplit.requested`; `hero-army.module.js` applies `army-exchange`'s rule to the hero's army alone and emits `fact.hero.army.changed`, which is persisted, and the screen redraws the army from it. Opened over a town, the town screen shows the new army too.

## Right-click on the primary skills and Experience (2026-12-02)

Secondary skills, morale, luck, spell points, artifacts and army stacks already have their popups. The primary skills and Experience get theirs, shown while the button is held, as the others.

- **A primary skill.** The skill's picture and, as the game's `gStatDesc` texts (`core.arraytxt.2`-`5`, checked on the wiki's `ARRAYTXT.TXT` and the reference engine's hero window):
  - "{Attack}  Attack skill is a bonus added to the attack skill of any troops your hero commands, allowing them to inflict more damage in combat."
  - "{Defense}  Defense skill is a bonus added to the defense skill of any troops your hero commands, allowing them to resist more damage in combat."
  - "{Spell Power}  Spell power determines the duration or strength of a spell."
  - "{Knowledge}  Knowledge determines how many spell points your hero may have.  Under normal circumstances, a hero is limited to 10 spell points per level of Knowledge."
  The braces are the gold title, as in the other popups. The text is the same for every hero; the value isn't in it.
- **Experience.** `core.genrltxt.2`, "{Level %d}  {Next level:} %d {Current experience:} %d" (wiki's `GENRLTXT.TXT`; the reference engine fills in the level, the experience needed for the next level and the hero's experience). Shown as the title "Level 3" and the lines "Next level: 3200" and "Current experience: 2500", text only, no picture. Where the game breaks the lines isn't in the text file (the wiki's copy loses line breaks); our layout.
- Left out: `core.genrltxt.1`, "%s can gain no more experience in this scenario.", shown instead once a hero reaches the scenario's level cap; we have no level cap.

## Not yet

- Status bar texts over the Quest Log, formation and Tactics buttons and the specialty (see below).
- Clicking the hero's own tile still clears the route preview before the screen opens; Heroes 3 keeps the route.

## The hero list, the status bar and Dismiss Hero (2026-12-03)

The rest of the hero screen that multiple heroes (4.5) made possible, in two parts:

- **4.3b.1 The hero list and the status bar texts**: the list down the right side switches the screen between the player's heroes, and the status bar names the portrait, the ✓ and the Split button.
- **4.3b.2 Dismiss Hero**: the button, its question, and the hero leaving for the tavern pool.

### How the game does it

Checked against the wiki's copies of the game's text files (`Translation_Data/HeroScrn.txt`, `GENRLTXT.TXT`) and an open-source engine's hero window, hero switcher and hero removal.

- **The hero list.** Down the right side, under the player's banner: the portraits of the player's heroes on the map (not the ones in a town's garrison), at most 8, one under the other at 54 game pixels apart from (612, 87). A click on one shows that hero's screen in place of this one (the engine closes the window and opens the other hero's). The list has no status bar text and no right-click of its own (the engine gives it neither).
- **Whether the hero picked there becomes the selected hero on the map**: the engine opens the other hero's window without changing the map's selection; a web search found nothing about the original game. We select them; see "Decided" below.
- **Status bar texts** (`HeroScrn.txt`, rows counted from 0):
  - the portrait: "Lord Haart the Knight", `GENRLTXT.TXT` 15 "%s the %s" with the hero's name and class (the engine's hero name on the map);
  - the ✓: "Exit Hero Screen" (`HeroScrn.txt` 17);
  - the Split button: "Split Pikemen" (`HeroScrn.txt` 20, "Split %s" with the framed stack's plural) while a stack is framed; nothing while it is greyed out, as for the adventure map's buttons;
  - Dismiss Hero: "Dismiss Lord Haart the Knight" (`HeroScrn.txt` 16, "Dismiss %s the %s"); its right-click help "Click to dismiss this hero" (28);
  - for later parts: Quest Log "View Quest Log" (0), the formations "Set army combat formation to 'Loose'" / "'Tight'" (23, 24, help 29, 30), Tactics "Enable Tactics formation" / "Disable Tactics formation" (26, 25, help 31), the specialty "View Special Ability Info" (27).
- **Dismiss Hero.** The button asks "Are you sure you want to dismiss this Hero?" (`GENRLTXT.TXT` 22) with Yes and No. Yes closes the hero screen and the hero leaves the map. The button is greyed out when the player has this one hero and no town, and for a hero the scenario's loss condition names (the engine's "mission critical" hero). The dismissed hero goes to the tavern pool with their level, skills, spells and artifacts (the wiki's Artifact page lists artifacts "from previously dismissed … heroes in a tavern"; the engine removes a dismissed hero the way it removes a beaten one, back into the pool); the army is lost.

### What we do in 4.3b.1 (built)

- The list shows each of the player's heroes on the map (`heroIdsOf`, `game/state/queries.js:78`, in the adventure map hero list's order) by their initial, as the portrait does; the shown hero's portrait keeps the gold frame the one entry has now (`game/ui/hero-screen.css:517`). Empty places stay empty frames.
- A click on another hero asks to select them (`command.hero.select.requested`, handled at `app/modules/selection.module.js:258`) and centres the camera on them, as a click in the adventure map's hero list does (`selectOtherHero`, `app/heroes/modules/hero-panel.module.js:79`); the screen then fills itself again for the new selected hero (it always shows the selected hero, `selectedHero()` at `app/heroes/modules/hero-screen-view.module.js:150`).
- Switching first does what closing does to the screen's own state: a held artifact goes back (`closeHeroScreen`, line 424), popups and the creature window close, and a framed stack or split mode is cleared.
- Opened over a town, the list switches heroes the same way; closing goes back to the town, which shows its own visiting hero as before.
- The status bar texts come from `data-status`, read by the screen's `mouseover` handler (line 568): the portrait gets the hero's "%s the %s" when the screen fills, the ✓ gets "Exit Hero Screen" in `index.html:966`, and the Split button "Split <plural>" while a stack is framed (`app/heroes/presentation/army-rearranging.js` already knows the framed stack).
- Touches: `index.html` (the `#hero-screen-template` list, lines 956-965, becomes a labelled list of buttons), `app/heroes/modules/hero-screen-view.module.js`, `game/ui/hero-screen.css`, `tests/behavior/hero-screen.utils.js` (a helper to read the list and click a hero in it). Tests in `tests/behavior/behavior.hero-screen.test.js`.

### For 4.3b.2

- A saved fact for the dismissal (`fact.hero.dismissed`); the hero leaves the map, the hero list and the minimap, and the next hero is selected, as after a defeat (`docs/notes/2026-10-26-defeated-hero.md`).
- The tavern pool already takes back heroes who left the map as they were (`withHeroesWhoLeft`, `game/heroes/tavern.js:98`, 8.1.10c); a dismissed hero joins them with their artifacts.
- The loss condition's hero (`docs/notes/2026-11-18-victory-conditions.md`) can't be dismissed.

### Plan for 4.3b.2 (2026-12-03)

- **The button.** Dismiss Hero fills the empty frame at (454, 429) (`index.html:940`, now an `aria-hidden` span): a button labelled "Dismiss Hero", status bar "Dismiss Lord Haart the Knight" (`data-status`, filled when the screen fills, as the portrait's), right-click popup "Click to dismiss this hero" while held, as the other popups. It is disabled (and has no status text, as the greyed Split button) when the hero is the player's only hero on the map and the player owns no town, or the scenario's `loseHero` condition names them (`lossConditionOf`, `game/heroes/state/scenario-goal.js`).
- **The question.** A click asks "Are you sure you want to dismiss this Hero?" with Yes and No over the hero screen, through the yes/no notice `stack-dismissal.module.js` already uses (`APP_UI_NOTICE_OPENED` with `isQuestion`, answered by `APP_UI_INTERACTION_MODAL_CONFIRMED`). No leaves the screen as it was.
- **Yes.** The hero screen closes (back to the town screen when it was opened over a town) and the hero leaves the map. A new domain module `hero-dismissal.module.js` takes `command.hero.dismiss.requested`, checks the same rule (`canDismissHero` in a new `game/heroes/hero-dismissal.js`) and emits the saved `fact.entity.removed` for the hero, the fact a beaten hero leaves with: the map, hero list, minimap, selection of the next hero (`docs/notes/2026-10-26-defeated-hero.md`), the town's visiting place and the tavern pool (`heroesWhoLeft`, `app/heroes/modules/tavern.module.js:65`) already follow it, and the hero keeps their artifacts, level and skills, so the tavern offers them back as they left (8.1.10c); the army is lost, as the tavern rolls a new one. No new fact is needed; the plan's `fact.hero.dismissed` is dropped.
- **Touches.** `index.html` (the frame becomes a button), `game/ui/hero-screen.css`, `app/heroes/modules/hero-screen-view.module.js` (fill, disable, click, close on removal), `app/events.js` (the command), the new module and its registration, `tests/behavior/hero-screen.utils.js` (read the button, click it and answer). Tests in `tests/behavior/behavior.hero-screen.test.js`.

### Not yet

- The Quest Log (7.14), formations (5.3) and the Tactics toggle (5.11) buttons, and the specialty (4.4), with the texts above.
- Clicking the hero's own tile still clears the route preview before the screen opens; the game keeps the route.

### Decided

- A hero picked in the hero screen's list becomes the selected hero on the adventure map, as the adventure map's list does: the screen and its commands all work from the selected hero, and the camera follows. (The engine leaves the selection alone; nothing else says.)
- For 4.3b.2: Dismiss is greyed out for the hero the loss condition names, as the engine does, rather than dismissing them counting as losing.
