# Saving and loading games (10.7.1 built 2026-12-25)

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

Six PRs, in this order.

1. **10.7.1 Saving and loading**: the two buttons in System Options, the two screens, the overwrite and load questions.
2. **10.7.2 Autosave**: AUTOSAVE written on each End Turn; a Load Game button beside Restart in the window a lost game ends with.
3. **10.7.3 Deleting, restarting and keys**, a PR each: **10.7.3a** deleting a save, **10.7.3b** Reset becomes Restart Scenario and asks first, **10.7.3c** the keys S, L and R.
4. **10.7.4 Saves as files**: a save downloaded and opened again, to move a game to another device.

Main Menu, the scenario's own list and a save's difficulty wait for the scenario selector (9.2); loading during a battle for the combat options.

## What we decided (10.7.1)

- A saved game is a copy of the current game's saved facts. Loading puts that copy in place of the current game's facts and reloads the page, so a loaded game is rebuilt exactly as a reload rebuilds one.
- The current game goes on being kept after every step, as now. Saving doesn't change what is being played, and nothing done after saving gets into the save.
- Reset clears only the current game; the named saves stay.
- The list shows each game's name and in-game date, the newest first. The card beside it shows the scenario's name, the in-game date and when it was saved.
- The list comes first and the question second, on pressing Load, as our list can be closed to go on with the game.
- With nothing saved the list is empty and Load is greyed out: the game's message sends the player to a main menu we don't have.
- Names are trimmed and hold up to 30 characters (our choice).
- Saving is offered where System Options is: on the adventure map in the player's own turn. During a battle and the computer's turn the button can't be reached.
- A failed save (the browser's storage is full or switched off) shows the game's message and keeps the screen open. A failed load leaves the current game as it was.
- The scenario itself is not in the save. A save made before the demo map changes is replayed on the changed map, as the current game already is.
- A preview keeps its own saves, as it keeps its own current game.

## As built (10.7.1)

- `app/saved-games.js` answers the screen's commands; `app/heroes/modules/saved-games-view.module.js` is the one screen used for both saving and loading; `engine/saved-games.js` keeps the saves in a database of their own, named after the session's with `-saves` added.
- Loading and Reset share `createGameRestart` (`app/boot-lifecycle.js`): stop the app, change the saved facts, reload.
- A walk under way still emitted steps after the app had stopped, and they were saved into the loaded (or reset) game. The bus is now closed when the app stops, and saves nothing more.
- `replaceAll` in `engine/eventlog.js` clears and writes in one transaction, so a load that fails halfway leaves the current game whole.
- When a save can't be read the message is "Could not load game "%s".", our own wording: the game's texts have none.

## As built (10.7.2, built 2026-12-26)

- `turn.module.js` emits `APP_COMMAND_GAME_AUTOSAVE_REQUESTED` right before `APP_FACT_PLAYER_TURN_ENDED` when the viewing player ends their turn (not on computer turns, not when answering No to the end-turn reminder, and not on replay).
- `engine/eventlog.js` queues `getAllWritten()` on `writeQueue` so facts recorded right after autosave starts cannot race into the saved snapshot.
- `app/saved-games.js` handles `APP_COMMAND_GAME_AUTOSAVE_REQUESTED` silently under `'AUTOSAVE'` (ignoring storage errors so End Turn still succeeds) and persists the `Autosave: On` / `Autosave: Off` preference in `localStorage` (`heroes-3-js.autosave`, defaulting to On).
- `system-options.module.js` shows the `Autosave: On` / `Autosave: Off` toggle beside `Music: On` / `Music: Off` (our addition, since the original game had no Autosave toggle).
- `saved-games-view.module.js` skips `AUTOSAVE` when picking the default name in Save mode (picking the newest named save or `NEWGAME`), while Load mode picks `AUTOSAVE` first when it is the newest save.
- `game-end-view.module.js` shows a `Load Game` button beside `Restart` on defeat (not victory), pauses its input lock while the Load screen is open, and restores it when the Load screen closes. Loading from the Defeated window uses the same confirmation prompt as System Options.

## 10.7.3 Deleting, restarting and keys (planned 2026-12-27)

Three PRs: deleting is 10.7.3a, Restart Scenario is 10.7.3b, the keys S, L and R are 10.7.3c. 10.7.3c needs the restart question of 10.7.3b.

### The rules, as checked

Checked against the wiki's raw page source (`GENRLTXT.TXT`, `Help.txt`, `Keybinds`, `Restoration_of_Erathia_Manual`) and the engine's source and key bindings.

- **Deleting**: "To delete a previously saved game select it and press CTRL-DELETE" (`core.genrltxt.708`, the message a full disk shows while saving). So it works on the save screen; that it works on the load screen too is the engine's (its delete button is on the load screen only). The question is "Are you sure you want to delete %s?" (`687`). There is no text for a delete that fails.
- After a delete the engine picks the first game in the list. The wiki doesn't say.
- **Restart Scenario** is the button's name: "Restart the current scenario" (`Help.txt`), "start the current scenario from the beginning" (manual). It asks "Are you sure you want to restart? (Your current game will be lost)" (`67`; the engine asks this from System Options too).
- **Keys in System Options**: S, L and R (manual and engine). The manual's columns run together on the wiki, but S, L and R stand with "Esc – Return to Game" and "Q – Quit to Desktop", which are that window's buttons.
- **Keys straight from the map**: S and L (`Keybinds` and engine). For restart the sources disagree: R in the engine, N in `Keybinds`, where R shows Dimension Door's range (a fan addition). The manual names no restart key for the map with certainty, so the rules above ("Restart is R in the manual") hold for System Options only.

### Proposed

- A **Delete** button beside Load or Save, and Ctrl+Delete, on both screens. The button is our addition: a phone has no Ctrl+Delete. It is greyed out while no saved game is picked, also when the typed name belongs to none.
- Ctrl+Delete works while the name field has the focus too; Delete alone goes on editing the name.
- The question names the save as it was saved, not as typed ("castle" typed, "Castle" asked about).
- After a delete the screen stays open and picks what it would on opening: the newest save on the load screen; the newest one besides AUTOSAVE, else NEWGAME, on the save screen.
- AUTOSAVE can be deleted like any other; the next End Turn writes it again.
- Deleting a save never touches the game being played, even one loaded from it.
- A delete that fails says "Could not delete game "%s"." (our wording, after `9`) and leaves the save in the list.
- Restart Scenario closes System Options and then asks, as Load Game and Save Game close it; No goes back to the map. (In the engine System Options stays open behind the question.)
- Restart in the Victorious and Defeated windows doesn't ask: that game is over.
- S, L and R work from the map and in System Options. R only opens the question, so a slip loses nothing.
- The keys follow the other map keys (`2026-12-25-adventure-map-keys.md`): only with the map on top, not while a spell waits for a tile, not in another player's turn, and one that stops a walking hero does nothing else. In a battle S and R stay Surrender and Retreat.

### For the build

For 10.7.3b and 10.7.3c (deleting is built, see below). No new saved facts, no new data.

- **Restart**: `app/heroes/modules/system-options.module.js:97`. The module closes its dialog, opens the question with `ui.notice.opened`, and on Yes (`ui.interaction.modal.confirmed`, its own subject) emits `APP_COMMAND_RESET_SESSION_REQUESTED`. Asking over the open dialog wouldn't work as it is: the dialog comes after the question in the page, so the shortcuts would take it for the top screen, and its Escape would close it.
- **Keys in System Options**: `createButton` (`:33`) sets `aria-keyshortcuts` on Load Game (L), Save Game (S) and Restart Scenario (R).
- **Keys from the map**: `mapRequestsByKey` in `app/heroes/content.js:100`. `keyboard-shortcuts.module.js:132` emits each request with an empty detail, but `ui.savedGames.opened` needs a `mode`. Let an entry be `{ type, detail }` (T and Enter included, and `produces` at `:153`). R emits a new `ui.restart.requested` in `app/heroes/events.js`, which System Options answers.
- `setupResetListener` and `createGameRestart` (`app/boot-lifecycle.js`) stay as they are.
- **Existing tests that change**: `clickResetSession` (`tests/behavior/adventure-panels.utils.js:419`) clicks "Reset"; it becomes a helper that clicks Restart Scenario and answers Yes, used by `behavior.reset.test.js` and `behavior.battle-monster-stacks.test.js:128`. `behavior.hud.test.js:123` names the Reset button.
- **Helpers to use**: `pickSavedGame`, `openLoadScreen`, `openSaveScreen`, `readSavedGamesList`, `answerSavedGamesQuestion`, `getNameField` (`saved-games.utils.js`), `readMessage` (`adventure-panels.utils.js`), `pressKey` and `createWindowWithReloadSpy` (`app.utils.js`).
- **Other branches** (2026-12-27): PRs #337 and #326 change `app/heroes/content.js`, and #326 also `index.html`, each in other lines.

### Scenarios

`tests/behavior/behavior.reset.test.js`

- given System options when the player clicks Restart Scenario then it asks whether to restart
- given the restart question when the player answers Yes then the next boot starts from the initial scenario (now the Reset test)
- given the restart question when the player answers No then the current game goes on
- the other two Reset tests (the calendar, the saved games) go through Restart Scenario and Yes

`tests/behavior/behavior.adventure-keys.test.js`

- given the map when the player presses S then the save screen opens
- given the map when the player presses L then the load screen opens
- given the map when the player presses R then it asks whether to restart
- given System options are open when the player presses S, L or R then the save screen, the load screen or the restart question opens (one test for each key)

### As built (10.7.3a, built 2026-12-27)

- `engine/saved-games.js` has `remove(name)`; `app/saved-games.js` answers `command.game.delete.requested` with it and lists the games again, or says `ui.game.deleteFailed`.
- `saved-games-view.module.js` puts the focus back on the screen when the list is redrawn, unless the name field has it: a deleted row takes the focus with it, and Ctrl+Delete and Escape work only inside the screen.
- The screen's bottom row gives the buttons three fifths of the width, for the third button; on a narrow (portrait) screen the name gets a row of its own above them.

## 10.7.4 Saves as files (planned 2026-12-27)

The player chooses where to save, this browser or a file, and where to load from. A file moves a game to another device, or between the live site and a preview, which keep their saves apart.

### The rules, as checked

- The original's saves are already files, in the `Games` folder of its installation (`NEWGAME.GM1`, `AUTOSAVE.GM1`), so moving a game means copying one. Only players' forum posts say so; the wiki's manual and texts don't. No source has a choice of place, so the choice is our addition.
- "File Corrupted" (`core.genrltxt.503`, on the wiki only). No source says where the game shows it; we use it for a file that isn't a saved game.
- The load question (`68`) and "Could not save game as "%s"." (`9`) were checked for 10.7.1.

### Proposed

- Both screens get a choice of two under the title: **Save to: This browser / File** and **Load from: This browser / File**. Each opening starts on This browser, where everything works as before.
- **Save, File**: the list, the card and Delete are hidden, and a line says what the file will be called. The name field stays, with the name it had. Save downloads the current game under that name and closes the screen. Nothing is written to the browser's saves.
  - No overwrite question: the browser renames or asks itself when the file exists. The folder is the browser's choice too (its download settings).
  - No "saved successfully": the page can't know whether the download was finished or cancelled. The browser shows the download.
- The file is named after the save, `Castle.json`; characters a file name can't hold (`/ \ : * ? " < > |`) become `_`. The name inside the file stays as typed.
- **Load, File**: a Choose File button stands in the list's place; Delete is hidden. A chosen file's name, scenario, in-game date and saving time are shown, and Load, greyed out until then, asks the usual question. Yes starts that game.
- A game loaded from a file doesn't join the browser's list: loading changes only the game being played, and there is no name clash to ask about. To keep it there, the player saves it to this browser.
- A game already saved in the browser is exported by loading it and saving it to a file. Loading replaces the current game, so that one has to be saved first.
- Changing the choice back and forth keeps the typed name, the picked save and the chosen file while the screen is open. Ctrl+Delete does nothing under File.
- Saving to a file works also when the browser's saves can't be read or its storage is full.
- A file that isn't a saved game says "File Corrupted", and Load stays greyed out. That covers a file of another kind, one cut short, one of a newer version, and one holding anything besides facts: a replay emits whatever type an entry has, so a command in a file would run.
- A file is not protected against editing. A changed file can still give a game that makes no sense, as changed browser storage can.
- As with the other saves, the scenario itself is not in the file. Checking that it is the same scenario waits for the scenario selector (9.2), as there is only one now.

### For the build

No new saved facts, no new game data; `engine/saved-games.js` stays as it is.

- **The file's format**: a new `app/saved-game-file.js`, two pure functions: a saved game to text, and text to a saved game or an error. JSON with a format name, a version (1), `name`, `scenarioName`, `turnNumber`, `savedAt` and `facts`. Reading checks each one: a name of 1 to 30 characters, a whole `turnNumber` from 1, and entries whose `type` starts with `fact.`.
- **Commands** (`app/events.js:17`, answered in `app/saved-games.js`): `command.game.file.save.requested { name }` downloads the current game, then `ui.game.file.saved` closes the screen, or the existing `ui.game.saveFailed`; `command.game.file.open.requested { file }` reads the file and emits `ui.game.file.opened { game }` or `ui.game.file.openFailed`; `command.game.file.load.requested { game }` does what `load` does once it has the facts, its `isStored` check and `ui.game.loadFailed` included.
- **Downloading**: a link with `download` and an object URL, clicked and then revoked. `setupSavedGamesListeners` needs the `document`, given in `app/boot-app.js` where it is called.
- **The screen**: `app/heroes/modules/saved-games-view.module.js`.
  - The choice is a `fieldset` of two radio buttons, its legend set from `MODES` beside the title.
  - `renderPicked` decides what is greyed out and shown for the choice. `isListed` holds back Save under This browser only.
  - `submit` splits by the choice: a file save skips the overwrite question; a file load asks `LOAD_QUESTION` with a subject of its own.
  - `onInput` takes any input in the screen for the name field, so it must leave the radio buttons and the file input out.
  - The hidden `<input type="file" accept=".json,application/json">` is cleared after each choice, or choosing the same file again sends no `change`. A read that ends after another file was chosen, or after the screen closed, is dropped.
  - `onKeyDown`: Ctrl+Delete only under This browser.
- **Markup and style**: `saved-games-template` in `index.html:1001`; `game/ui/saved-games.css`. A new grid row under the title holds the choice, both halves full width on a phone; the file panel takes the `list` area.
- **Refactor first** (small, its own commit): `save` and `autosave` in `app/saved-games.js` both collect the current game's facts, day and scenario; one `currentGame(name)` for both, before saving to a file needs it too. The autosave and saving tests cover it.
- **Tests**: jsdom has no `URL.createObjectURL`, so a helper in `saved-games.utils.js` stands in for it, puts it back after the test and gives the downloaded file as a `File`; `user.upload` chooses a file. "Another device" is a second `startGame` with its own `createMemorySavedGames` and event log. `startGame` and `walkTo` are local to `behavior.saved-games.test.js`; move them to `saved-games.utils.js` to share them.
- **Other branches** (2026-12-27): 10.7.3b (waiting for approval) changes System Options and its tests, not these files. 7.11.3a and PRs #337 and #326 work on towns and art; #326 also changes `index.html`, elsewhere in it.

### Scenarios

`tests/behavior/behavior.save-files.test.js` (new)

Saving

- given the save screen when it opens then This browser is chosen
- given File is chosen when the player saves then the current game is downloaded as a file with the typed name
- given File is chosen when the player saves then the screen closes and the browser's saves are as they were
- given a name with characters a file name can't hold when the player saves to a file then the file name has _ in their place
- given a browser save of the same name when the player saves to a file then the game doesn't ask whether to overwrite
- given a typed name when the player changes the choice then the name is still there
- given the browser's saves can't be read when the player chooses File then the game can still be saved
- given the file can't be made when the player saves to a file then a message says the game could not be saved

Loading

- given the load screen when it opens then This browser is chosen
- given File is chosen and no file yet then Load is greyed out
- given a game saved to a file on another device when the player chooses the file then its name, scenario, in-game date and saving time are shown
- given a chosen file when the player clicks Load then the game asks first
- given the load question for a file when the player answers No then the current game goes on
- given the load question for a file when the player answers Yes then the hero, resources and day are as saved
- given a game loaded from a file when the load screen opens then the browser's list is as it was
- given a browser save when the player loads it and saves it to a file then the file holds that game
- given a file that is no saved game (a text file, JSON of another kind, a save cut short, a save holding a command) when the player chooses it then a message says "File Corrupted" and Load is greyed out
- given a picked browser save when the player chooses File and presses Ctrl+Delete then nothing is asked

`tests/browser/saved-games.spec.js`

- a game saved to a file can be loaded from it after the page is reloaded and the game played on

## Left

10.7.3b, 10.7.3c and 10.7.4, as listed in "The parts". Deleting several saves at once isn't planned.
