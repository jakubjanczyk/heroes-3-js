# Options on the map: speeds, the move path and the reminder (planned 2027-01-01)

Roadmap 10.8.1, in three parts. Each choice is kept in this browser, as the music volume and Autosave are (`app/preferences.js`), and not in saved games.

## The game's rules

The names and texts are from the Heroes 3 wiki's copies of the game's texts (`GENRLTXT.TXT`, `Help.txt`); the reference engine's options window uses the same rows for the same buttons.

- **Hero Speed** (`core.genrltxt.569`), four buttons: "Set hero speed to walk (slowest)", "… canter", "… gallop", "… jump (no animation - fastest)" (`core.help.349` to `352`).
- **Enemy Speed** (`570`), four buttons: "Set enemy hero speed to canter (slowest)", "… gallop", "… jump (no animation - fastest)", "Do not show enemy movement" (`353` to `356`).
- **Map Scroll Speed** (`571`), three buttons: slow, medium, fast (`357` to `359`).
- **Show Move Path** (`572`, `360`): "When checked, will display a hero's movement path without moving the hero."
- **Show Hero Reminder** (`573`, `361`): "When a player has any heroes with movement points remaining, they will asked to confirm an End Turn order."
- **How fast each speed is**: no text says. Older versions of the reference engine make each hero speed twice the one before (1, 2, 4, 8) and the scroll speeds 1, 2, 4; today's takes 200 ms a step at the slowest and nothing at Jump, and scrolls 400, 800 and 1200 pixels a second.
- **The defaults**: not confirmed for the original. The reference engine starts on Canter; its scroll speed started on slow in older versions and is medium today.

## The parts

- **10.8.1a Hero Speed and Map Scroll Speed** (done)
- **10.8.1b Enemy Speed**, with "Do not show enemy movement": the camera stays where it is, and the pause at a monolith's exit (`MONOLITH_EXIT_SHOWN_MS` in `computer-players.module.js`) goes. After 8.4.9b, which works on the computer players.
- **10.8.1c Show Move Path and Show Hero Reminder**: the reminder is asked in `turn.module.js`, which PR #496 changes. Showing the path first is what the game does today; switched off, one click walks.

## 10.8.1a

### What we decided

- System options gets two rows of buttons, one pressed in each: **Hero Speed** (Walk, Canter, Gallop, Jump) and **Map Scroll Speed** (Slow, Medium, Fast). As in the game they are picture buttons (checked against the reference engine's window, which has a picture for each speed): our own drawings of a horse in each gait, and one to three arrows for the scroll speed (our choice). The picked one's name stands beside the option's, as the volume's value does.
- A step takes 220 ms at Walk, as every step does today, 110 at Canter, 55 at Gallop and nothing at Jump. Starts on Walk, so nothing changes until the player picks another.
- The map scrolls 400, 800 or 1200 pixels a second at its edge; 700 today. Starts on Medium.
- Map Scroll Speed is about the mouse at the map's edge, so a device with only a touch screen doesn't show it. The arrow keys move the map one step a press, as today.
- Other players' heroes keep today's speed until 10.8.1b.
- On a short screen (a landscape phone) System options stands in two columns, or Return to game would be below the screen.
- Jump changes only the time: the hero still takes every step, so what happens on the way is the same.

### Refactor first

`config.movementStepDelayMs ?? 220` is worked out separately in `app/modules/movement.module.js:27`, `camera.module.js:36` and `entity-view.module.js:32`, and the three must agree or the hero's picture falls behind the camera. First let the camera alone say how long a step is drawn: it already sends `cameraStepDurationMs` in `APP_UI_WORLD_MOTION_UPDATED`, so `entity-view` sets `--hero-step-duration` (line 227) from that event instead of its own copy. Nothing the player sees changes.

### Build

- `game/domain/movement/hero-speeds.js` (new): the speeds and `stepDurationMs(speed, walkMs)`. `walkMs` is `config.movementStepDelayMs`, so tests with 0 stay as they are.
- `app/modules/map-speeds.module.js` (new, domain): reads and writes `heroes-3-js.hero-speed` and `heroes-3-js.map-scroll-speed`, falling back to the default for an unknown value. Consumes `APP_FACT_WORLD_READY` and the two new commands, `command.hero.speed.requested` and `command.map.scroll.speed.requested`; emits `ui.map.speeds.changed` with both. Same shape as the volume in `app/heroes/modules/music.module.js:31-75`. Register it in `app/modules/register-modules.js`.
- `app/modules/movement.module.js`: keeps the speed it hears, and the player's own movement (line 196) gets `getStepDelayMs` instead of the fixed `stepDelayMs`. `otherHeroStepDelayMs` (line 86) stays. `game/systems/movement-system.js` already takes `getStepDelayMs` (line 70) and isn't touched (PR #498 changes it).
- `app/modules/camera.module.js`: on `APP_FACT_MOVE_STARTED` sends the step's duration with `followHero: true`: the chosen speed for the viewing player's hero, Walk for others. Passes `getEdgePanSpeed` to `attachCameraInput`.
- `engine/input.js:29,49` and `engine/edge-pan-controller.js:6`: `edgePanSpeed` becomes `getEdgePanSpeed()`, read on each frame.
- `app/heroes/modules/system-options.module.js`: a row is a `role="group"` named after the option, its buttons with `aria-pressed`. Styles beside `.volume-bar` in `game/ui/hud.css:1131`; Map Scroll Speed hidden with a `(any-hover: hover)` media query.
- `app/heroes/modules/turn.module.js:45` needs no change: its 32 ms wait after a walk is harmless at Jump, and PR #496 works in that file.

Files open PRs also change: `hud.css` (#493, #495, other rules far above) and `entity-view.module.js` (#326, from 2026-12-12).

### Tests

On 2027-01-01, before any change, `behavior.{camera,stop-walk,movement,end-turn,music,computer-water-walk}` and `tests/architecture` pass (123 tests). Also run `computer-turns`, `computer-monoliths`, `boats*`, `minimap`, `saved-games` and `npm run test:browser`.

Helpers to reuse: `openSystemOptions` (`adventure-panels.utils.js:412`), `closeSystemOptions` (`music.utils.js:90`), `holdMouseOverMap` (`adventure-map.utils.js:423`), `waitMs`; start with `movementStepDelayMs: 200`, as `behavior.stop-walk.test.js` does for a walk in progress. Each test clears its preferences from `localStorage`.

`tests/behavior/behavior.map-speeds.test.js` (new)

- given a first visit when the player opens System options then Hero Speed is Walk
- given Hero Speed is `<Canter, Gallop>` when the hero walks then the walk takes `<half, a quarter>` of the time it takes at Walk
- given Hero Speed is Jump when the player moves the hero then they are at the end of the route at once
- given Hero Speed is Gallop when a blue hero walks in sight then it walks no faster
- given the player picked Gallop when the page reloads then the hero walks at Gallop
- given a first visit when the player opens System options then Map Scroll Speed is Medium
- given Map Scroll Speed is `<Slow, Fast>` when the mouse stays at the map edge then the map scrolls `<less, more>` than at Medium in the same time
- given the player picked Fast when the page reloads then Map Scroll Speed is Fast

`tests/browser/system-options.spec.js`

- every System options button can be reached on a phone
- Map Scroll Speed shows with a mouse and not on a touch screen

Record the hero walking the same route at Walk, Gallop and Jump: it also shows the hero's picture and the camera keeping together, which jsdom can't.
