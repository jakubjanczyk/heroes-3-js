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

## Left

10.7.3 and 10.7.4, as listed in "The parts".
