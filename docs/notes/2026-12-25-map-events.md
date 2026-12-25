# Map events (2026-12-25)

Roadmap 7.22, work order 80. What a scenario makes happen on its own: on a day, on a tile or in a town.

## The parts

- **7.22.1a One-time events**: a message and resources on a set day, once, for the player. Done; what 7.22.1b adds is under its scenarios.
- **7.22.1b Repeating events and events for some players**: `every`, `players`, and the computer players' resources. Planned below.
- **7.22.2 Event tiles**: an invisible spot that works like a Pandora's Box nobody can refuse. It touches the visitable objects and the walk, and is the largest part.
- **7.22.3 Town events**: a timed event of one town, for its owner, which can also add a building or creatures. It uses the days, the repeats and the message of 7.22.1.
- Not planned, expansion only: events for some difficulties only, events for neutral towns.

# 7.22.1 Timed events (7.22.1a built, 7.22.1b planned)

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Map_Editor`, "Timed Events", and `Map_Editor_-_Objects`, "Town properties") and an open-source engine's event, map loading and resource code. "Engine only" marks what the wiki doesn't say. One web search found nothing more.

- **A map has any number of timed events.** Each has a message, the players it applies to, the day it first happens, how often it repeats, and resources given or taken (both). Its name shows only in the map editor (wiki).
- **Days:** it happens on its day, and with a repeat again every so many days after that; without one, once (both). An event can happen on day 1: the wiki's example of a map's events (`Template:TErow`) has four messages on day 1 of a campaign map, and the engine allows it.
- **Several on one day** happen in the order of the scenario's list, a repeating one too (wiki; the engine goes through the list the same way). Each has its own message (both; the four above are separate events).
- **When:** at the start of the affected player's turn, not for everyone as the day starts. The engine changed to this to match the original game, its change log says. The new day's income is already in (engine only).
- **Taking more than the player has** leaves them with 0 (engine; the wiki says it of town events, which have the same resources page).
- **The message** shows the resources as pictures under the text, with the event's own amount, also when the player had less to take (engine only).
- **Human and computer players:** the map can leave either kind out (both).

### Not confirmed

- Everything marked "engine only".
- How a taken resource is written under its picture. The engine puts the amount with its minus sign, and so do we ("-5").

## What we decided

- **In the scenario**, a list `timedEvents` beside `rumours`:

  ```json
  { "day": 2, "every": 7, "players": ["red"], "message": "...", "resources": { "GOLD_PILE": 1000, "WOOD_PILE": -5 } }
  ```

  `day` counts from 1, as the date and `lastDay` of a quest do. `every`, `players` and `resources` can be left out: once, every player, only a message.
- **No separate human and computer setting.** The colours already say who is who until the player can choose a colour (8.2).
- **All players' events happen as the new day starts**, before anyone's turn. The player always goes first, so it looks the same to them; only what the other players hold during the player's turn differs, which the Thieves' Guild can show.
- **After the "New week" or "New month" window**, one window per event.
- **Computer players** get and lose the resources; the player sees no message about it.
- **Players out of the game** get nothing.
- **Resources gained count towards the "gather a resource" victory** at once, as other gains do.
- **A save from before this part** gets only the events of the days that start after it is loaded, except that a save still on day 1 gets day 1's.

## For the build

- **Rules**, new `game/heroes/timed-events.js`: which events happen on a day (`day === event.day`, or `every` and a whole number of repeats since), for which of `playerColors(state)` (`game/state/queries.js`), and the change in resources, never below what the player holds (`resourcesOf`, `game/heroes/state/kingdoms.js`). Work out each event after the one before it has been applied.
- **One new saved fact**, `fact.timedEvent.happened` `{ event, turnNumber, player, resources }`: the event's place in the list, and the signed change after the limit. In `app/events.js`, also in the list of saved facts (from line 370). Emitted for an event with no resources too, so that day 1's message isn't repeated by a reload.
- **State**: `kingdomsSlice` adds the change (`changeResources`). A small slice keeps the last day whose events have happened, registered in `game/heroes/content.js` (`stateSlices`, line 76).
- **Module**, new `app/heroes/modules/timed-events.module.js` (domain), registered in `app/heroes/content.js`. Modelled on `town-weekly-resources.module.js`, with the same `isRestoring` guard:
  - on `fact.turn.ended` it emits the facts at once and opens the player's messages in a microtask queued before them, so they also come before a victory the facts bring, as `game-end.module.js` does (`queueTurnStartWarning`), because `turn.module.js` opens the week's window only after that fact;
  - day 1 has no `fact.turn.ended`: it uses `command.game.setup.requested` (`app/boot-app.js:126`), which also comes after every reload, so only on day 1 and only when the slice says day 1's events haven't happened.
- **Message**: `ui.notice.opened` with `title: null` and `rewards: describeGains([{ type: 'resources', resources }], definitions)` (`app/heroes/presentation/visit-rewards.js`), which already writes "-5 Wood" for a negative amount.
- **Listeners to add**: `hud.module.js` (the resource bar) and `CHECKED_AFTER` in `game-end.module.js` (the resource victory).
- **Tests**: `createLoadGame` in `tests/behavior/app.utils.js:98` passes on only the scenario keys it knows, so add `timedEvents`, as `rumours` is. Helpers, all there: `clickEndTurn`, `endTurns`, `readMessage`, `readMessagePictures`, `expectResourceTotal`, `closeInteractionModal` (`adventure-panels.utils.js`), `createMemoryEventLog` for reloads. The computer's resources show in the Thieves' Guild ranking (`behavior.thieves-guild.test.js`).
- **Demo map** (`scenarios/scenario.json`): a gift on day 2, and one that takes gold every week from day 4. None on day 1, which would put a window over every start of the demo.
- **No refactor first**: nothing existing has to change shape.
- **Shared with work in progress**: only the lists every part adds to (`app/events.js`, the two `content.js`, `scenarios/scenario.json`, the roadmap).

## Scenarios

`tests/behavior/behavior.timed-events.test.js`

### 7.22.1a One-time events

The demo map gets the gift on day 2. `every` and `players` are not read yet: every event is for the player only.

A timed event
- shows its message, with its resources pictured, at the start of its day
- adds its resources to the player's
- takes resources from the player
- leaves the player with none of a resource when it takes more than they have
- shows only its message when it has no resources
- on day 1 happens as the game starts
- does not happen again when it has no repeat

Several events
- on the same day show one message after the other, in the scenario's order
- come after the new week's message

Winning
- the player wins when an event brings the resources the scenario asks for

After a reload
- the player still has the resources, and the message is not shown again
- day 1's event does not happen a second time
- an event of a later day still happens

### 7.22.1b Repeating events and events for some players

Planned, waiting for approval.

The rules above were checked again for this part (the wiki's `Map_Editor`, "Timed Events", and the engine's event code):

- A repeat counts from the event's first day: day 4 with `every: 7` is days 4, 11, 18 and so on (engine; the wiki says "every chosen time interval"). It never ends by itself.
- An event names one or more players (wiki). A computer player gets or loses the resources like the player does (engine).

What changes in the game:

- An event without `players` is now for every player still in the game, not only the one at the screen. The demo's gift on day 2 therefore gets `"players": ["red"]`, as its text is about the player.
- **Demo map**: a second event, `day` 4, `every` 7, `players` `["red"]`, `GOLD_PILE` -500, with a message in our own wording.

For the build:

- **Rules**: `timedEventsOnDay` (`game/heroes/timed-events.js:22`) compares only `day` and looks only at `viewingPlayer`. It becomes a pass over `playerColors(state)` (`game/state/queries.js:18`), which leaves out the players who have lost. Each player's `held` starts from their own `resourcesOf`. An event happens when `turnNumber === day`, or with `every` when `turnNumber > day` and `(turnNumber - day) % every === 0`; and when `players` is missing or holds the colour.
- **Module**: `startDay` (`app/heroes/modules/timed-events.module.js:32`) opens a message only for the facts whose `player` is the viewing player's.
- **No change** to the saved fact, which already names its player, nor to `kingdomsSlice` (`game/heroes/state/kingdoms.js:107`), the `timedEvents` slice, the resource bar, which draws only the viewing player's resources, or the victory check (`checkGoal`, `app/heroes/modules/game-end.module.js`), which already looks at every player. A computer player can so win by an event's resources, where the scenario lets computers win (`computerCanWin`).
- **Saves**: a game under way gets the computer players' events, and the repeats, from its next day on.
- **Tests**: extend `aTimedEvent` in `behavior.timed-events.test.js` with `every` and `players`. The computer's resources show in the Thieves' Guild: `readThievesGuildRanking('Wood & Ore')` (`tests/behavior/town-screen.utils.js:645`) needs two towns with a Tavern. A computer player starts with 10 wood and 10 ore, so red starts with a little more than 20 and the event puts blue ahead. `openGuild` is local to `behavior.thieves-guild.test.js:113`; move it to `town-screen.utils.js` rather than copy it.
- **Refactoring first**: none needed.
- **PR #383** (open) edits the same module: it drops the `isRestoring` guard and moves the event names to `app/heroes/events.js`. Those lines are not the ones this part changes, except in `startDay`; whichever merges second needs a small merge.

Scenarios, added to `tests/behavior/behavior.timed-events.test.js`:

A timed event
- happens again every so many days when it repeats, and not on the days between

Who an event is for
- happens for the player when the player is among those it names
- does nothing for the player when it is for another player
- gives a computer player it names its resources
- gives a computer player its resources too when it names no players

That it happens for the player when it names no players is what the tests of 7.22.1a already check.
