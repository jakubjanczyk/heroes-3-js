# Visiting again with Space (2026-12-26)

Roadmap 7.9.3, work order 60. A hero who stands on a map object uses it again when the player presses Space, without stepping off it. The monoliths themselves: `2026-12-25-monoliths.md`. How a key reaches the map: `2026-12-25-adventure-map-keys.md`.

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Adventure_Map`, `Monolith`, `Keybinds`) and an open-source engine's key bindings, shortcuts and hero movement code.

- **Space visits the object the selected hero stands on** (both). The wiki: "Objects with repeatable actions may be repeated without spending movement points by pressing the space bar."
- **It costs no movement points** (both), and a hero with none left can do it (the engine).
- **Two Way monoliths** can be travelled back and forth this way (both; the wiki: not in Restoration of Erathia, the first release).
- **It is an ordinary visit** (the engine): an object already used up shows its "already visited" message, a town opens its screen, the player's own mine or garrison opens the window for leaving creatures.
- **Monsters next to the hero don't attack** (the engine: a hero can always visit what they stand on, even with guards around).
- **Nothing happens** with no hero selected, while the hero walks, with a window open over the map, or with nothing under the hero (the engine).

### One source only, or not confirmed

- The engine only: no movement points needed, no attack by monsters, towns, mines and garrisons included.
- The engine also sets off an event tile that happens on every visit. The wiki's `Event` page doesn't mention Space.
- The `Keybinds` page says the game acts when the key is let go, not when it is pressed. The page mixes in the HD mod's keys without marking them; the engine doesn't say.
- One web search found nothing more about the original game.

## What we decided

- **On the press**, as our other map keys do. Holding Space down visits once, so a hero doesn't bounce between two monoliths.
- **What counts as standing on it**: the object whose entrance is the hero's tile. An object visited from the tile next to it (a monster, a chest, a Border Guard, a Prison) isn't.
- **An open Border Gate** does nothing: the hero is only passing through.
- **An event tile** that happens on every visit happens again; one that is over doesn't. With resources in it, the player can take them as often as they like: agreed, as the engine does.
- **A monolith whose exit an enemy hero held**: after winning, the hero is still at the entrance, and Space takes them through.
- **With a town selected** in the list, Space does nothing, as no hero is selected. The same while the player picks a tile for a spell.
- **A mouse click no longer leaves a map button holding the keyboard.** A browser presses the button clicked last when Space is pressed, so after a click on Next Hero, Space would go to the next hero instead of visiting. A button reached with Tab is still pressed by Space. Checked in Chromium: the clicked button does take Space, `:focus-visible` can't tell the two apart once the key is down, and `preventDefault()` on `mousedown` fixes it.
- **No button and no touch gesture**: the game has only the key. On a phone the hero steps off and on, as now.
- **Computer heroes** don't use it.
- **No new saved fact**: what the visit does is saved as it is after a walk.
- **Demo map**: unchanged. Two Way monoliths stand at (8, 11) and (30, 26).

## For the build

- **The key**, `app/modules/keyboard-shortcuts.module.js`: with Space, no focused button and the adventure panel as the top screen (`findTopScreen`), emit a new `APP_COMMAND_OBJECT_REVISIT_REQUESTED` (`command.object.revisit.requested`, `app/events.js`, not saved) and `preventDefault()`. Keep it here rather than in a second listener: a key that closes a window could otherwise also visit. The module starts to consume `APP_UI_TOWN_SELECTED`, `APP_UI_HERO_SELECTED`, `APP_FACT_HERO_SELECTED` (as `selection.module.js:374`), `APP_UI_MAP_AIMING_STARTED`, `APP_UI_MAP_AIMING_ENDED` and `APP_FACT_WORLD_READY` (to reset).
- **The mouse**: in the same module, a `mousedown` listener on `.adventure-panel` that calls `preventDefault()` when the target is in a button.
- **Already handled**: a walk is stopped and the key swallowed by `walk-stop.module.js:52`; another player's turn by `turn-input-lock.module.js`; repeats, Ctrl, Alt and Cmd by the shortcuts module.
- **The visit**, `app/modules/movement.module.js`: a `revisit()` beside `teleport()` (`:47`), for the selected hero on their owner's turn and not while `isMoveCommandInProgress`. It emits `APP_FACT_MOVE_FINISHED` with `targetTile` and `reachedTile` both the hero's tile, and the object as `interaction`. No `APP_FACT_HERO_MOVED` and no movement points. When nothing is there it emits nothing.
- **What is there**: a new `interactionHere()` in `game/systems/movement-system.js` beside `battlesOnArrivalAt`, using `interactionsWith`: `occupancy.getObjectAt(hero.tile)`, else `getWalkStopperAt(hero.tile)`. `getObjectAt` sees the object under the hero; `getAt` gives the hero.
- **Garrisons and Border Gates** are open to the hero on them (`isOpenTo`, `game/domain/entity-behaviors.js`), and their arrival interaction would start a battle with the player's own garrison. For an open object leave `interaction` out: `finishMove` in `garrisons.module.js` then opens the window for a garrison, and a gate does nothing.
- **Everything else** follows from `interaction.module.js` (`APP_FACT_MOVE_FINISHED`, then `resolve`), which also emits `APP_FACT_INTERACTION_REACHED` for mines, dwellings and towns.
- **Tests**: `pressKey` and `holdKey` (`tests/behavior/app.utils.js`), the monolith setup of `behavior.monoliths.test.js`, `aMonolith`, `aBonusObject`, `anEvent`, `aGarrison`, `aBorderGuard`, `aMine` (`builders.js`), `readMessage`, `expectMovementPoints` (`adventure-panels.utils.js`), `queryGarrisonWindow` (`garrison-window.utils.js:14`).
- **To check in the browser**: Space opens a message whose OK button gets the focus; letting go of that same press must not close it.
- **Merges**: 7.9.2 (branch `claude/quirky-carson-o7fnyp`) changes the computer heroes' files and `hero-routes.js`, none of which this part needs; both edit the 7.9 lines of the roadmap. PR #383 changes imports in `movement.module.js`. 10.7.1 adds lines to `app/events.js`.
- No refactor first: the teleport already finishes a move without a walk, and this does the same.

## Scenarios

`tests/behavior/behavior.visit-again.test.js` (new)

- Space on a Two Way monolith takes a hero with no movement points left back to the other one
- holding Space down takes the hero through once
- in the player's town, the town screen opens
- on the player's garrison, its window opens and there is no battle
- a monster next to the hero doesn't attack
- while a window is open over the map, Space doesn't visit
- while the hero walks, Space only stops the walk
- after a click on Next Hero, Space visits what the newly selected hero stands on

Built but without a test of their own, as agreed: an open Border Gate, a town selected in the list, picking a spell's tile, an enemy hero on the exit, and Space on a button reached with Tab.
