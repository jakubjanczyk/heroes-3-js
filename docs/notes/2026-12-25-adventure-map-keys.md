# Adventure map keys (2026-12-25)

Roadmap 10.6, the adventure map's part. How a key reaches a button: `docs/notes/2026-10-20-wait-defend-auto-combat.md`.

## The rules, as checked

Checked against the Heroes 3 wiki's "Keybinds" page (raw source) and the reference engine's key bindings, and on 2026-12-26 also against the wiki's copy of the game's manual (`Restoration_of_Erathia_Manual`, "Keyboard Shortcuts", page 134). The wiki's page also holds keys added by fan expansions and the HD mod and doesn't mark which, so a key is taken as the game's when both agree, or as noted.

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
| T | Next town | both; the manual has no T |
| Enter | Centre the map on the selected hero or town | they disagree: both open the screen, the manual says "Return – Centers current hero or town on Adventure Map" |
| Space | Use again the object the hero stands on | both |
| U | Surface / underground | both |
| I, V, P, D | Scenario information, View World, puzzle map, dig | both |
| S, L | Save, load | both |
| N or R | Restart: N in the wiki, R in the engine | they disagree |
| G | Thieves' Guild | both |

- A key does nothing when its button is greyed out or a window is open over the map (the engine).
- A key pressed while a hero walks stops the walk and does nothing else (the engine; the wiki doesn't say). `2026-12-02-movement-skills-and-native-terrain.md`, 4.6.5, decided the same for a click.

The manual's list agrees on E, H, M, C, A, O, Z, W, K, Q, U, V, P, D and I. Its text on the wiki runs several columns together, so S, L, R and M (main menu) can't be tied to one screen with certainty. It also says the arrow keys move the current hero and Ctrl with an arrow scrolls the map; ours scroll without Ctrl. The keyboard guides on other sites can't be opened from a cloud session; a search summary of them agrees with the manual on Enter.

The roadmap's earlier guesses (Space for the next hero, H for the hero list, T / K for the town list) were wrong and are replaced.

## The parts

- **10.6.1 The buttons' keys** (built): E, H, M, C, A and O.
- **10.6.2 Heroes and towns by key**: Z and W, T, and Enter. Planned below.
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

# 10.6.2 Heroes and towns by key (planned 2026-12-26)

## The rules, as checked

- **Z puts the selected hero to sleep, W wakes them**, each only that one way (manual, wiki and engine). After Z the next awake hero is selected, as with the button (`2026-12-03-sleeping-heroes.md`).
- **T selects the next town** in the town list's order and centres the map on it (the wiki and the engine for the key; the rest is the engine only). With a hero selected it takes the first town, after the last town the first again. With the only town already selected it centres the map on it again. It doesn't open the town screen.
- **Enter**: the sources disagree. The manual centres the map on the selected hero or town; the wiki's `Keybinds` page, which mixes in the HD mod's keys, and the engine open the hero's or town's screen. We follow the manual.
- **Next Hero stays H.** The manual, the wiki and the engine have no key for a previous hero or town on the adventure map.

## Decisions

- T and Enter act like Space: only with the map on top, and not while a spell waits for a tile. Holding a key acts once.
- An Enter that closes a window does only that.
- A button reached with Tab is still pressed by Enter, a hero's or town's portrait included.
- T with no town does nothing. Nothing new on the screen, no touch gesture, no new saved fact.

## For the build

- **Z and W**: `renderSleepHeroButton()` (`app/heroes/modules/hero-panel.module.js`) sets the button's `aria-keyshortcuts` to Z or W along with its label; `index.html` starts it with Z. The shortcuts' module does the rest.
- **T and Enter**: `app/modules/keyboard-shortcuts.module.js` asks with two new `ui.*` events (`app/events.js`), beside the Space branch and under the same condition (`canVisitAgain()`, without its "no town selected" part). `town-list.module.js` answers T with its own `selectTown()`, which already centres the map. Enter is answered by `hero-panel.module.js` (`centerOnHero()`, only while `isHeroSelected`) and `town-list.module.js` (only with a `selectedTownId`).
- **An Enter that closes a window** should not reach the map as things stand: the windows with an Enter listener of their own either stop the event or listen on `window`, after the shortcuts' listener on the document (read in the code, not tried). The last scenario holds that; it is green before the code, so break the condition once to see it go red.
- **Tests**: `tests/behavior/behavior.adventure-keys.test.js`. Helpers: `pressKey` (`app.utils.js:367`; Enter is `{Enter}`), `readSleepingHeroesInHeroList`, `readSelectedHeroInHeroList`, `getTownInTownList`, `getTownInfoBox` (`adventure-panels.utils.js`), `getMapViewCentreTile` and `panCamera` (`adventure-map.utils.js:334`, `:317`), `queryTownScreen` (`town-screen.utils.js:14`). `behavior.town-ownership.test.js:164` has a map large enough to centre on a town.
- **Other branches**: PR #383 changes imports in `town-list.module.js` and `hero-panel.module.js`, and moves the town events to `app/heroes/events.js`; PR #370 changes `keyboard-shortcuts.module.js`; PR #411 adds a template to `index.html`. Expect small conflicts.

## Scenarios

`tests/behavior/behavior.adventure-keys.test.js`

- given an awake hero is selected when the player presses Z then they fall asleep
- given a sleeping hero is selected when the player presses Z then they stay asleep
- given a sleeping hero is selected when the player presses W then they wake up
- given an awake hero is selected when the player presses W then they stay awake
- given a hero is selected when the player presses T then the first town is selected and the map centres on it
- given the first of two towns is selected when the player presses T then the second is selected
- given the last town is selected when the player presses T then the first is selected
- given the only town is selected and the map was scrolled away when the player presses T then the map centres on the town and its screen stays closed
- given the player has no town when they press T then the hero stays selected
- given a hero is selected and the map was scrolled away when the player presses Enter then the map centres on the hero
- given a town is selected and the map was scrolled away when the player presses Enter then the map centres on the town
- given a window that Enter closes is open and the map was scrolled away when the player presses Enter then the window closes and the map stays where it was

## Left for later

- I and G, zoom, and picking a stack in battle by number (10.6); U (7.21), V (4.8.8.5), D (7.11.2), S, L and restart (10.7).
- The arrow keys moving the hero, and the town screen's Up and Down for the previous and next town (manual).
