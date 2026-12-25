# Saving and loading games (planned 2026-12-25)

Roadmap 10.7, work order 54. Until now the browser keeps one game, saved after every step and picked up again on a reload; Reset throws it away. This adds games saved under a name, to come back to later.

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (its copy of the manual: Restoration of Erathia pages 8, 22 and 134, Tutorial page 9; `Keybinds`; `Translation_Data/GENRLTXT.TXT`, `Help.txt`, `ARRAYTXT.TXT`) and an open-source engine's save screen. "Engine only" marks what the wiki doesn't say. A web search added nothing.

- **System Options** has Load Game, Save Game, Restart Scenario, Main Menu, Quit to Desktop and Return to Game (manual and `Help.txt`).
- **Keys** on the adventure map: S saves, L loads (manual, `Keybinds` and engine). Restart is R in the manual and the engine; `Keybinds` says N, on a page that mixes in fan expansions' keys. So R: this settles the row `2026-12-25-adventure-map-keys.md` (PR #408) leaves open.
- **The save screen**, "Save the Current Game" (`ARRAYTXT.TXT`): a list of the saved games, a field with the name to save under, the picked game's scenario card and a save button ("Save the currently selected game", `Help.txt`).
- Picking a game in the list puts its name in the field. At first the newest save is picked, autosaves aside; with none the name is "NEWGAME" (engine only; the word is `core.genrltxt.11`).
- An empty name saves nothing (engine only).
- A name already taken asks "%s exists.  Overwrite?" (`core.genrltxt.493`); upper and lower case count as the same name (engine only).
- Afterwards: "%s saved successfully." (`350`), or "Could not save game as "%s"." (`9`).
- **Loading** asks "Are you sure you want to load a new game? (Your current game will be lost)" (`68`), then opens the list, "Load a Saved Game" (`ARRAYTXT.TXT`). In the engine that list is part of the main menu, so there is no way back to the game.
- With nothing saved: "There are no Saved Games to load. Perhaps you meant to Start a New Game instead. Go back to the Main Menu and select New Game." (`685`).
- No saving during a battle; loading is allowed there (engine; the manual lists L and R among the combat keys but no save).
- **Autosave**: a save called AUTOSAVE (`76`). It is written as the player ends their turn, before the turn ends: "Should you lose, simply load your Autosave, end your turn, and try again" (Tutorial page 9), and the engine by default does the same.
- **Deleting**: Ctrl+Delete on the picked game (`708`), asking "Are you sure you want to delete %s?" (`687`).
- **Restart** asks "Are you sure you want to restart? (Your current game will be lost)" (`67`).

### Not confirmed

- How long a name can be, how the original sorts the list, and what its card shows for a saved game besides the scenario's.
- Whether the original has one autosave or one a day. The engine keeps five for each game; the text is a single name.

## The parts

Four parts, each its own PR, in this order.

1. **10.7.1 Saving and loading**: the two buttons in System Options, the two screens, the overwrite and load questions.
2. **10.7.2 Autosave**: AUTOSAVE written on each End Turn; a Load Game button beside Restart in the window a lost game ends with.
3. **10.7.3 Deleting, restarting and keys**: deleting a save, Reset becomes Restart Scenario and asks first, the keys S, L and R.
4. **10.7.4 Saves as files**: a save downloaded and opened again, to move a game to another device.

Main Menu, the scenario's own list and a save's difficulty wait for the scenario selector (9.2); loading during a battle for the combat options.

## What we decided (10.7.1)

- A saved game is a copy of the current game's saved facts. Loading puts that copy in place of the current game's facts and reloads the page, so a loaded game is rebuilt exactly as a reload rebuilds one.
- The current game goes on being kept after every step, as now. Saving doesn't change what is being played, and nothing done after saving gets into the save.
- Reset clears only the current game; the named saves stay.
- The list shows each game's name and in-game date, the newest first. The card beside it shows the scenario's name, the in-game date and when it was saved.
- The list comes first and the question second, on pressing Load, as our list can be closed to go on with the game. (Open question to the user.)
- With nothing saved the list is empty and Load is greyed out: the game's message sends the player to a main menu we don't have. (Open question to the user.)
- Names are trimmed and hold up to 30 characters (our choice).
- Saving is offered where System Options is: on the adventure map in the player's own turn. During a battle and the computer's turn the button can't be reached.
- A failed save (the browser's storage is full or switched off) shows the game's message and keeps the screen open. A failed load leaves the current game as it was.
- The scenario itself is not in the save. A save made before the demo map changes is replayed on the changed map, as the current game already is.
- A preview keeps its own saves, as it keeps its own current game.

## For the build (10.7.1)

- **Refactor first** (small, first commit of the PR): `setupResetListener` (`app/boot-lifecycle.js:68`) stops the app, clears the event log and reloads the page. Split out that "stop, change the log, reload" so loading uses it with another change to the log. `behavior.reset.test.js` covers it. The order matters: the app is stopped before the log is replaced, so nothing still running (a hero walking) writes into the loaded game.
- **Store**: new `engine/saved-games.js` beside `engine/eventlog.js`, in a database of its own named after the session's (`getSessionDbName`, `app/session-db-name.js`) with `-saves` added. Not a second store in the session's database: that needs a version bump, after which an older build fails to open it and silently starts from nothing (`engine/eventlog.js:57` catches the error). Two object stores written in one transaction, both keyed by the lower-case name: the headers `{ key, name, savedAt, turnNumber, scenarioName }` for the list, and the facts, so opening the list doesn't read every game.
- **Event log**: `engine/eventlog.js` gets `replaceAll(entries)`: waits for the write queue, then clears and adds in one transaction, so a failure halfway leaves the current game whole. Reading the facts to save also waits for the queue. `engine/db.js` has only single-request transactions (`dbAdd`, `dbGetAll`, `dbClear`) and needs one helper for several writes in one.
- **Boot**: `bootApp` takes `savedGames` as it takes `eventLog` (`app/boot-app.js:66`); `main.js` passes the real one. A listener set up like the reset one, in a new `app/saved-games.js`, answers the commands: `store.get()` gives `date.turnNumber`, the world gives `scenario.meta.name`.
- **Events** (`app/events.js`), none of them a saved fact: `command.savedGames.list.requested`, `command.game.save.requested` `{ name }`, `command.game.load.requested` `{ name }`; `ui.savedGames.opened` `{ mode }`, `ui.savedGames.listed` `{ games }`, `ui.game.saved` and `ui.game.saveFailed` `{ name }`, `ui.game.loadFailed`.
- **View**: new `app/heroes/modules/saved-games-view.module.js`, registered in `app/heroes/content.js` beside `registerSystemOptionsModule`; one template in `index.html` after `scenario-info-template`, used for both screens, laid out like Scenario Information; styles in a new `game/ui/saved-games.css`, imported in `styles.css`. `quest-log-view.module.js` is the closest example: template clone, `ui.adventureMap.covered` / `uncovered`, focus. The name and the Save button are a `<form>`, so Enter saves. `formatCalendarDate(calendarDateOfTurn(turnNumber))` (`game/heroes/calendar.js`) writes the date.
- **System Options** (`app/heroes/modules/system-options.module.js:72`): two more buttons, above Reset. The popup is a native modal dialog, on top of everything, so it closes before the screen opens.
- **Questions**: `ui.notice.opened` with `isQuestion` and a `subject`, answered by `ui.interaction.modal.confirmed`, as the end-turn reminder does (`app/heroes/modules/turn.module.js`). A key pressed for the question must not reach the screen under it: `isForMessageOnTop` in `marketplace-view.module.js` shows how.
- **Keys while typing**: a letter typed in the name must not press a button behind the screen; the shortcuts module only looks at the top dialog, so the screen must be `role="dialog" aria-modal="true"`.
- **Phone**: the name field isn't focused on opening, or the keyboard would cover the list.
- **Test helpers**: a `createMemorySavedGames()` beside `createMemoryEventLog` (`tests/behavior/app.utils.js:54`), which gets `replaceAll`; `setupMovementBehaviorApp` passes `savedGames` on; `createWindowWithReloadSpy` counts the reload, and the test starts the app again with the same log, as `behavior.reset.test.js` does. New `tests/behavior/saved-games.utils.js`. `Date.now` is on the fake clock.
- **Demo map**: nothing to add.
- **Work in progress**: PR #383 changes two lines of `system-options.module.js`, parts of `boot-app.js` and the events' home, and replaces how screens know the map is covered: whichever merges second needs a small merge. PR #408 (10.6.1) edits the adventure buttons in `index.html`, PR #370 adds a screen to `index.html`, `content.js` and `styles.css`, and 2.6.2 works in the overview's part of `index.html`: neighbouring lines at most.

## Scenarios (10.7.1)

`tests/behavior/behavior.saved-games.test.js` (new)

Saving
- Save Game in System options opens the save screen
- the name is NEWGAME when nothing is saved yet
- the name is the newest save's when there is one
- saving says the game was saved and goes back to the map
- Enter in the name field saves
- an empty name can't be saved
- picking a game in the list puts its name in the field
- a name already taken asks whether to overwrite it, also in other upper and lower case
- answering Yes replaces the old save
- answering No keeps the old save and the screen open
- when the browser can't store it, the message says the game could not be saved
- closing the screen saves nothing

Loading
- Load Game in System options opens the load screen
- the list shows every saved game with its in-game date, the newest first
- picking a game shows its scenario, in-game date and when it was saved
- Load is greyed out when nothing is saved
- loading asks first, as the current game will be lost
- answering No goes on with the current game
- a loaded game has the hero, resources and day it was saved with
- what is done after loading is still there after a reload
- a save can be loaded again after playing on from it
- loading while a hero walks brings back the saved game, without the walk's steps
- closing the screen goes on with the current game
- when the save can't be read, a message says so and the current game goes on

While a screen is open
- typing a name doesn't press the adventure map's buttons
- arrow keys don't scroll the map

`tests/behavior/behavior.reset.test.js` (added to)
- Reset keeps the saved games

`engine/saved-games.test.js` (new) and `engine/eventlog.test.js` (added to), for the browser storage the behavior tests replace
- a save holds the steps still being written when it was made
- replacing the current game waits for the steps still being written
- when replacing the current game fails, the old one is kept
