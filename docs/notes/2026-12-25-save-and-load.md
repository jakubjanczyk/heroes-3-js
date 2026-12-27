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

Three PRs: the delete rules and scenarios are 10.7.3a, Restart Scenario is 10.7.3b, the keys S, L and R are 10.7.3c. 10.7.3c needs the restart question of 10.7.3b.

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

No new saved facts, no new data.

- **Store**: `engine/saved-games.js:40` gets `remove(name)`, deleting from both stores in one `dbWriteTogether` as `save` writes them. `createMemorySavedGames` (`tests/behavior/saved-games.utils.js:9`) gets the same.
- **Commands**: `app/saved-games.js` answers a new `command.game.delete.requested` (`app/events.js`, beside `APP_COMMAND_GAME_LOAD_REQUESTED`): remove, then `list()` again, whose `ui.savedGames.listed` redraws the screen. A failure emits a new `ui.game.deleteFailed`.
- **Screen**: `app/heroes/modules/saved-games-view.module.js`. A `DELETE_SUBJECT` beside `LOAD_SUBJECT` (`:23`) for `ask` and `onAnswered`; `ask` takes the subject's name from `name.trim()` (`:150`), so pass `pickedGame().name` for a delete. `renderPicked` (`:73`) greys the button out. Set `hasTypedName` to false on Yes, or `showGames` (`:101`) keeps the deleted name.
- **Ctrl+Delete** goes in the view's `onKeyDown` (`:209`), because `keyboard-shortcuts.module.js:121` skips Ctrl. That listener is on the game shell, and removing the focused row drops the focus to the body, out of its reach: focus the screen again after the list is redrawn. Call `preventDefault()`, or the browser deletes a word in the name field.
- **Markup**: the button goes in `index.html:1015`; `.saved-games__buttons` (`game/ui/saved-games.css:138`) then holds three in 2/5 of the width, so check the phone sizes.
- **Restart**: `app/heroes/modules/system-options.module.js:97`. The module closes its dialog, opens the question with `ui.notice.opened`, and on Yes (`ui.interaction.modal.confirmed`, its own subject) emits `APP_COMMAND_RESET_SESSION_REQUESTED`. Asking over the open dialog wouldn't work as it is: the dialog comes after the question in the page, so the shortcuts would take it for the top screen, and its Escape would close it.
- **Keys in System Options**: `createButton` (`:33`) sets `aria-keyshortcuts` on Load Game (L), Save Game (S) and Restart Scenario (R).
- **Keys from the map**: `mapRequestsByKey` in `app/heroes/content.js:100`. `keyboard-shortcuts.module.js:132` emits each request with an empty detail, but `ui.savedGames.opened` needs a `mode`. Let an entry be `{ type, detail }` (T and Enter included, and `produces` at `:153`). R emits a new `ui.restart.requested` in `app/heroes/events.js`, which System Options answers.
- `setupResetListener` and `createGameRestart` (`app/boot-lifecycle.js`) stay as they are.
- **Existing tests that change**: `clickResetSession` (`tests/behavior/adventure-panels.utils.js:419`) clicks "Reset"; it becomes a helper that clicks Restart Scenario and answers Yes, used by `behavior.reset.test.js` and `behavior.battle-monster-stacks.test.js:128`. `behavior.hud.test.js:123` names the Reset button.
- **Helpers to use**: `pickSavedGame`, `openLoadScreen`, `openSaveScreen`, `readSavedGamesList`, `answerSavedGamesQuestion`, `getNameField` (`saved-games.utils.js`), `readMessage` (`adventure-panels.utils.js`), `pressKey` and `createWindowWithReloadSpy` (`app.utils.js`).
- **The browser's own storage** isn't covered by the behavior tests, which keep the saves in memory, so one browser test deletes a save and reloads.
- **Other branches** (2026-12-27): PRs #337 and #326 change `app/heroes/content.js`, and #326 also `index.html`, each in other lines.

### Scenarios

`tests/behavior/behavior.saved-games.test.js`

- given a picked game when the player clicks Delete then it asks whether to delete it, by name
- given the delete question when the player answers Yes then the game is gone from the list
- given the delete question when the player answers No then the game is still in the list
- given the load screen when the player deletes the picked game then the newest one left is picked
- given the save screen when the player deletes the only save then the name is NEWGAME
- given nothing is saved when the load screen opens then Delete is greyed out
- given the save screen when the player types a name nothing is saved under then Delete is greyed out
- given a picked game when the player presses Ctrl+Delete then it asks whether to delete it
- given the name field holds the name of a save when the player presses Ctrl+Delete in it then it asks whether to delete that save
- given a game loaded from a save when the player deletes that save then the current game is still there after a reload
- given the browser cannot delete the save when the player deletes it then a message says so and the game is still in the list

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

`tests/browser/saved-games.spec.js` (new, desktop and phone)

- a deleted save is still gone after a reload

## Left

10.7.3a to 10.7.3c and 10.7.4, as listed in "The parts". Deleting several saves at once isn't planned.
