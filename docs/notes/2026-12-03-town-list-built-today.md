# Town list: built today (2.3b)

The last box of 2.3b: a town where the player has built a building today looks different in the town list, until the new day.

## The rule, as checked

- Each town has a list picture chosen by two things: whether it has a fort, and whether it has reached the day's building limit (one building a day). A town that has built today gets the "built" variant of its picture. Checked against the game engine's source (the town list, the town info box and the town tooltip all pick the picture this way) and the wiki/manual's "one structure per day in each town" rule.
- The same picture is used in the adventure panel's town list, the town screen's town list (the same list widget) and the town info box / right-click town box.
- The mark is gone after the turn ends (the day's count is reset at the new day).
- What the "built" variant looks like could not be checked: no source describes the picture. Our list shows each town by its initial (no town pictures yet), so the look is ours.

## Decided

- The town list button of a town that has built today gets a mark: an X in the corner of the button (the user's choice), and the button's accessible description "Built today" (our wording; the game has no text for it). The button's name stays the town's name, so the status bar and the existing helpers are unchanged.
- Both town lists show it: the adventure panel's and the town screen's panel.
- The town box (info box, right-click popup) has no town picture yet, so it gets no mark in this part; it comes with town pictures (10.1).
- The fort half of the rule (a different picture with a fort) also waits for town pictures.

## For the build

- State: `hasBuiltToday(state, townId)` already exists, `game/heroes/state/towns.js:221`; set by `fact.town.building.built` (`game/heroes/state/towns.js:102`), cleared on `fact.turn.ended` (`game/heroes/state/towns.js:127`). No new fact or state.
- `app/heroes/presentation/town-list.js:2` `renderTownList`: take `builtToday` per town and add the mark.
- `app/heroes/modules/town-list.module.js:23` `render()`: pass `hasBuiltToday`; also re-render on `APP_FACT_TOWN_BUILDING_BUILT` and `APP_FACT_TURN_ENDED` (add to `consumes`). Keep the selection (`markSelectedTown`).
- `app/heroes/modules/town-screen-view.module.js:357`: pass `builtToday` for the town screen's list; that list is redrawn when the screen redraws after building.
- Style: `game/ui/hud.css` (`.town-list__town`); the town panel's list styling too.
- Tests: `tests/behavior/behavior.town-ownership.test.js` (describe "town list on the adventure panel" and "town list on the town screen"); helpers `getTownInTownList` (`tests/behavior/adventure-panels.utils.js:58`), `buildInTown` (`tests/behavior/town-screen.utils.js:167`). Add a `isMarkedBuiltToday(button)`-style helper reading the accessible description to `adventure-panels.utils.js`.

## Left for later

- The fort and built variants of real town pictures, and the mark in the town box: with town pictures (10.1).
