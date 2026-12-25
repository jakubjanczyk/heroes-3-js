# Adventure map keys (2026-12-25)

Roadmap 10.6, the adventure map's part. How a key reaches a button: `docs/notes/2026-10-20-wait-defend-auto-combat.md`.

## The rules, as checked

Checked against the Heroes 3 wiki's "Keybinds" page (raw source) and the reference engine's key bindings. The wiki's page also holds keys added by fan expansions and the HD mod and doesn't mark which, so a key is taken as the game's when both agree, or as noted.

| Key | Does | Sources |
| --- | --- | --- |
| E | End turn | both |
| H | Next hero | both |
| M | Move the hero along the planned route | both |
| C | Cast spell | both |
| O | System options | both |
| A | Adventure options | the wiki only; the engine binds O to both windows and has no A |
| Z / W | Sleep hero / wake hero, each only that one way | both |
| K | Kingdom overview | both |
| Q | Quest log | both |
| T | Next town | both |
| Enter | Open the selected hero's or town's screen | both |
| Space | Use again the object the hero stands on | both |
| U | Surface / underground | both |
| I, V, P, D | Scenario information, View World, puzzle map, dig | both |
| S, L | Save, load | both |
| N or R | Restart: N in the wiki, R in the engine | they disagree |
| G | Thieves' Guild | both |

- A key does nothing when its button is greyed out or a window is open over the map (the engine).
- A key pressed while a hero walks stops the walk and does nothing else (the engine; the wiki doesn't say). `2026-12-02-movement-skills-and-native-terrain.md`, 4.6.5, decided the same for a click.

Not checked: the printed manual and three keyboard guides, which can't be opened from a cloud session. A search summary of the guides agrees on E, H, M, T, Z and W, on O for the system options and on C for the spell book, but says Enter centres the map on the hero or town. Settle Enter when 10.6.2 is planned.

The roadmap's earlier guesses (Space for the next hero, H for the hero list, T / K for the town list) were wrong and are replaced.

## The parts

- **10.6.1 The buttons' keys** (built): E, H, M, C, A and O.
- **10.6.2 Heroes and towns by key**: Z and W, T, and Enter. They change the hero and town lists' modules, which 2.6.1 (the hero list) and PR #383 (both) are changing.
- With their features: K (2.6.1), Space (with the monoliths, 7.9), U (7.21), V (4.8.8.5), P and D (7.11), S, L and restart (10.7).
- Later: I and G for windows that are now a click or two away, zoom, picking a stack in battle.

## Decisions (10.6.1)

- A key presses the button, so it does what a click does, the end-turn reminder included.
- A key that stops a walk does nothing else. Before this part, Q stopped the hero and opened the Quest Log too.
- Holding M down doesn't stop the walk it started: a repeated key press doesn't count as a new one.
- Nothing new on the screen. The buttons lost their tooltips on purpose (`2026-12-03-adventure-button-help.md`) and the game's help texts don't name the keys, so neither does ours.

## How it is built (10.6.1)

- **The keys**: `aria-keyshortcuts` on `move-hero-button` (M), `cast-spell-button` (C), `adventure-options-button` (A), `system-options-button` (O), `next-hero-button` (H) and `end-turn-button` (E) in `index.html:58-90`. `app/modules/keyboard-shortcuts.module.js` does the rest, unchanged. It also skips Ctrl, Alt and Cmd, and `turn-input-lock.module.js` already stops keys in another player's turn.
- **The walk**: `app/modules/walk-stop.module.js:40`. Its `keydown` listener is on the document and is registered after the shortcuts' one, so M would have started a walk and the same press stopped it. It is now a capture listener (`options: { capture: true }`, as in `turn-input-lock.module.js`) that, while the player's hero walks, stops the walk and calls `stopImmediatePropagation()`; it ignores `event.repeat`. It doesn't call `preventDefault()`, so the browser's own keys (F5) still work. An arrow key that stops a walk no longer scrolls the map with that same press.
- **No new events, facts or data.**
- **Tests**: new `tests/behavior/behavior.adventure-keys.test.js`, and two more in `tests/behavior/behavior.stop-walk.test.js`. Helpers: `pressKey` (`app.utils.js:363`), `expectCalendarDate`, `queryAdventureOptions`, `querySystemOptions`, `readSelectedHeroInHeroList`, `END_TURN_REMINDER` (`adventure-panels.utils.js`), `querySpellBook` (`spell-book.utils.js:6`). `holdKey` (`app.utils.js`) holds a key: user-event's own `{m>3}` leaves `repeat` off, which a browser sets. The existing test that a key stops a walk presses `a`, which is now a shortcut.
- **Other branches**: PR #405 changes another line of the same button group; PR #370 changes `keyboard-shortcuts.module.js`, which this part leaves alone.
