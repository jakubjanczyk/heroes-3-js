# Map events (2026-12-25)

Roadmap 7.22, work order 80. What a scenario makes happen on its own: on a day, on a tile or in a town.

## The parts

- **7.22.1a One-time events**: a message and resources on a set day, once, for the player. Done; what 7.22.1b adds is under its scenarios.
- **7.22.1b Repeating events and events for some players**: `every`, `players`, and the computer players' resources. Done.
- **7.22.2a Event tiles**: an invisible spot that works like a Pandora's Box nobody can refuse. Done.
- **7.22.2b Guarded event tiles**: a battle before it gives anything, for the player's heroes. Done.
- **7.22.2c Computer heroes on guarded event tiles**: they fight the guards too. Done; see `docs/notes/2026-12-25-computer-event-tiles.md`.
- **7.22.3 Town events**: a timed event of one town, for its owner, which can also add a building or creatures. It uses the days, the repeats and the message of 7.22.1. Done.
- Not planned, expansion only: events for some difficulties only, events for neutral towns.

# 7.22.1 Timed events (built)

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
- **One new saved fact**, `fact.timedEvent.happened` `{ event, turnNumber, player, resources }`: the event's place in the list, and the signed change after the limit. In `app/heroes/events.js`, also in the list of saved facts at its end. Emitted for an event with no resources too, so that day 1's message isn't repeated by a reload.
- **State**: `kingdomsSlice` adds the change (`changeResources`). A small slice keeps the last day whose events have happened, registered in `game/heroes/content.js` (`stateSlices`, line 76).
- **Module**, new `app/heroes/modules/timed-events.module.js` (domain), registered in `app/heroes/content.js`. Modelled on `town-weekly-resources.module.js`, with the same `isRestoring` guard:
  - on `fact.turn.ended` it emits the facts at once and opens the player's messages in a microtask queued before them, so they also come before a victory the facts bring, as `game-end.module.js` does (`queueTurnStartWarning`), because `turn.module.js` opens the week's window only after that fact;
  - day 1 has no `fact.turn.ended`: it uses `command.game.setup.requested` (`app/boot-app.js:126`), which also comes after every reload, so only on day 1 and only when the slice says day 1's events haven't happened.
- **Message**: `ui.notice.opened` with `title: null` and `rewards: describeGains([{ type: 'resources', resources }], definitions)` (`app/heroes/presentation/visit-rewards.js`), which already writes "-5 Wood" for a negative amount.
- **Listeners to add**: `hud.module.js` (the resource bar) and `CHECKED_AFTER` in `game-end.module.js` (the resource victory).
- **Tests**: `createLoadGame` in `tests/behavior/app.utils.js:98` passes on only the scenario keys it knows, so add `timedEvents`, as `rumours` is. Helpers, all there: `clickEndTurn`, `endTurns`, `readMessage`, `readMessagePictures`, `expectResourceTotal`, `closeInteractionModal` (`adventure-panels.utils.js`), `createMemoryEventLog` for reloads. The computer's resources show in the Thieves' Guild ranking (`behavior.thieves-guild.test.js`).
- **Demo map** (`scenarios/scenario.json`): a gift on day 2, and one that takes gold every week from day 4. None on day 1, which would put a window over every start of the demo.
- **No refactor first**: nothing existing has to change shape.
- **Shared with work in progress**: only the lists every part adds to (`app/heroes/events.js`, the two `content.js`, `scenarios/scenario.json`, the roadmap).

## Scenarios

`tests/behavior/behavior.timed-events.test.js`

### 7.22.1a One-time events

The demo map gets the gift on day 2.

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

# 7.22.2 Event tiles

7.22.2a is done; 7.22.2b is planned at the end of this note; 7.22.2c is left.

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Event`, `Map_Editor_-_Objects` "Events and Pandora's Boxes", `Translation_Data/advevent.txt`) and an open-source engine's event object, map loader, pathfinder and hero movement code.

In both sources:

- An event is an invisible object on a tile. A hero who enters the tile sets it off and can't refuse it.
- It can hold what a Pandora's Box can: experience, spell points, morale, luck, resources, primary and secondary skills, artifacts, spells, creatures. Spells need a spell book and the Wisdom for them.
- The map maker names the players who can set it off, and whether computer players can.
- It is cancelled after the first visit, or happens on every visit.
- It can have guards, fought after its message and before it gives anything. A repeating event doesn't get them back: the wiki says so, the engine has no rule that restores them.

On the wiki only:

- It goes off also on a tile the hero is only passing ("even briefly"), and stops the walk there.
- A hero can't dig on an unused event's tile, nor leave a boat onto one, nor can a boat be summoned onto one: for 7.11 and 7.10.

In the engine only:

- Routes ignore events: the player isn't warned and the computer doesn't plan around them or go to them.
- A flying hero passes over one without setting it off, and sets it off by landing.
- Landing on one with Dimension Door doesn't set it off.
- On a tile a monster guards, the battle comes first, and the event after it is won.
- With no message of its own it shows the messages of a Pandora's Box. With nothing to give and no message, nothing shows (no "You peek inside").
- Guarded with no message: "You should have known better - you are attacked!" (`advevent` 16). Beaten guards: what it holds comes with the Pandora's Box's messages. Both sides wiped out: a one-time event is gone and its contents are lost.

### Where the sources differ

- **The message and the contents.** The wiki: the message "plays before other effects", and the contents come after it is closed. The engine: an unguarded event with its own message shows one window, the message with everything it gives pictured under it. We follow the wiki.

## What we decided (7.22.2a)

- **In the scenario**, an entity, so that a queued battle and a reload find it by its id:

  ```json
  { "id": "event-1", "kind": "EVENT", "type": "EVENT", "tile": { "x": 1, "y": 5 }, "players": ["red"], "everyVisit": true, "message": "...", "contents": { "resources": { "GOLD_PILE": 500 } } }
  ```

  `contents` is written as a Pandora's Box's. `players`, `everyVisit`, `message` and `contents` can be left out: every player (computers too, as for timed events), once, the box's messages, nothing.
- **The message** opens first, alone; closing it brings the messages of a Pandora's Box, one per kind of thing given (the wiki's order).
- **A hero it isn't for**, or who comes after a one-time event happened, walks over it without stopping.
- **The walk ends** on the tile. The rest of the route stays drawn, as after a walk the player stopped, so one click goes on.
- **Dimension Door** onto an event doesn't set it off, as in the engine; the wiki only says "when a hero enters the square".
- **Computer heroes** get what it holds, with no message to the player. They don't know it is there.
- **A full backpack, a full army, eight skills**: as for the box (`docs/notes/2026-12-06-pickups.md`, 7.12.4).
- **One event per tile, and not on another object's tile.** The game's editor may allow both; not checked.
- **Morale and luck** it gives are listed as "Event Visit" in the hero's popups, as other objects are by their name.
- **Demo map**: one one-time event for red at (1, 5), a free tile two steps from Lord Haart once they have taken the Boots of Speed at (2, 4), with some gold and a message in our own wording.

## For the build (7.22.2a)

- **Behavior**, new `game/heroes/entity-behaviors/event.js`, registered in `game/heroes/content.js`: `kind: 'EVENT'`, `occupiesOwnTile: false` as `obstacle.js` has, which keeps it out of `staticOccupancy` (`game/build-world.js:40`), so hovering, the popup, the minimap, routes and the free tiles for new monsters don't see it. No entry in `app/heroes/presentation/entities/registry.js`, so `renderEntityLayer` draws nothing. Its arrival interaction has a new movement kind, which leaves it out of `COMPUTER_HERO_TARGET_KINDS` (`game/heroes/computer-heroes.js:45`), and the outcome `BONUS_OBJECT_VISITED`, which already asks for `command.mapObject.visit.requested` (`app/heroes/interaction-outcomes.js:538`). A new optional `stopsWalk({ entity, state, heroId })`, read through `createEntityBehaviors` (`game/domain/entity-behaviors.js`), says whether it is for this hero and not used up.
- **Walk**: `game/systems/hero-routes.js` finds the entity with `stopsWalk` on a tile and hands it to the movement system as `getWalkStopperAt(tile)`. `planStop` (`game/systems/movement-system.js`) stops at the first step with guards or an event, from `firstLandingStep` on, which already covers flying. Interactions: the battles, then the event. The queue in `interaction.module.js` holds the event until the battle is won and saves it. `getPathToBattle` and `battlesOnArrivalAt` stay as they are, so the cursor gives nothing away and Dimension Door doesn't set it off.
- **Visit**: `EVENT` in `DEFINITIONS_KEY_BY_KIND` (`game/heroes/visitable-objects/definitions.js:4`), so that the module and `visitableObjectsSlice` know it. `resolveVisit` (`visits.js`) returns `given` for it: the message as a first notice, then the groups of `boxContentsGroups` without the `empty` one. `visit` and `giveAndTell` (`app/heroes/modules/visitable-objects.module.js`) then do the rest, messages for the viewing player only included.
- **Route**: `finishMove` (`app/modules/selection.module.js`) keeps the rest of the route when what stopped the hero is on the tile they stand on.
- **Used up**: `fact.mapObject.visited`, already saved, and `hasAnyoneBeenInside`. No new saved fact.
- **Refactor first** (small, its own commit in the same PR): the texts for what a box gives ("{hero} learns something." and so on) sit in `PANDORAS_BOX` in `game/data/bonus-objects.json`. Move them next to `boxContentsGroups` (`game/heroes/visitable-objects/box-contents.js`), and take the filling of its notices out of `opened` (`visits.js`), so the event uses both instead of a copy. The box's own `offer`, `empty` and `attacked` stay in the data. The Pandora's Box tests in `behavior.bonus-objects.test.js` cover it.
- **Tests**: an `anEvent()` builder beside `aBonusObject` (`tests/behavior/builders.js:224`). For the computer's resources, the Thieves' Guild setup of `behavior.timed-events.test.js` (`aGameAgainstBlue`, moved somewhere shared rather than copied). `behavior.fly.test.js:251` and `:262` and `behavior.dimension-door.test.js:289` show the flying and landing setups.
- **Work in progress**: PR #383 changes imports and replay handling in `visitable-objects.module.js`, `interaction.module.js`, `movement.module.js` and `game/heroes/content.js`, and adds a scenario check (`game/heroes/check-scenario.js`, `entity-kinds.js`) that may need the new kind. Whichever merges second needs a small merge. PR #397 (Quest Log) and 7.17.11 share only the lists every part adds to.

## Scenarios (7.22.2a)

`tests/behavior/behavior.event-tiles.test.js`

An event tile
- is not drawn on the map
- shows nothing in the status bar, as an empty tile
- stops a hero walking over it and shows its message
- gives what it holds, one message for each kind of thing, after its own message
- shows only its message when it holds nothing
- shows only the messages for what it gives when it has none of its own
- leaves the rest of the route to walk with one more click (added while building)
- is listed as an Event Visit among what changes the morale of a hero it cheered (added while building)

How often it happens
- a one-time event lets the next hero walk over it
- an event for every visit happens again when a hero comes back

Who it is for
- a hero of a player it doesn't name walks over it
- a computer hero gets what it holds, and the player sees no message
- a one-time event a computer hero set off is gone for the player's heroes

On a tile a monster guards
- the event comes after the battle is won
- the event doesn't happen when the hero retreats

After a reload
- the hero keeps what it gave, and it doesn't happen again

`tests/behavior/behavior.fly.test.js`
- a hero flying over an event tile doesn't set it off
- a flying hero landing on an event tile sets it off

`tests/behavior/behavior.dimension-door.test.js`
- a hero landing on an event tile doesn't set it off

Already covered, so no new test: each kind of content, spells above the hero's Wisdom, a full backpack and a full army (`behavior.bonus-objects.test.js`, the same code).

# 7.22.2b Guarded event tiles

Planned, not built yet.

## The rules, as checked

Checked again for this part against the Heroes 3 wiki's raw page source (`Event`, `Map_Editor_-_Objects` "Events and Pandora's Boxes", `Pandora's_Box`, `Translation_Data/advevent.txt`) and an open-source engine's event and box code.

In both sources:

- The guards attack as soon as the event's message is accepted. The hero can't refuse.
- What the event holds is given only after the guards are beaten.
- With no message of its own (engine), it says `advevent` 16: "You should have known better - you are attacked!" (text on the wiki).

On the wiki only:

- The guards of an event for every visit are not reset. The engine has no rule that restores them either.

In the engine only:

- After the win, what it holds comes with the Pandora's Box's messages; the event's own message is not repeated. An event with guards and nothing to give says nothing after the battle.
- A hero who loses doesn't use the event up: it stays, with the guards that survived.
- Both sides wiped out: a one-time event is gone and what it held is lost. (A guarded Pandora's Box stays, with no guards: 7.12.4c.)
- A computer hero sets it off and fights, like the player's.

### Where the sources differ

- **An event for every visit, once its guards are beaten.** The wiki: the event "will play out" on every visit, which would include its message. The engine: a later visit shows only the messages for what it gives. Proposed: the message again, then what it gives, as an unguarded event does.

## What we decided (7.22.2b)

- **In the scenario**, `guards` on the event, written as a Pandora's Box's:

  ```json
  { "id": "event-2", "kind": "EVENT", "type": "EVENT", "tile": { "x": 0, "y": 5 }, "message": "...", "guards": [{ "creature": "PIKEMAN", "count": 5 }], "contents": { "resources": { "GOLD_PILE": 1000 } } }
  ```

- **Setting it off** opens the message; closing it starts the battle. The battle is the box's: the stacks as set, named by the first in the results window, no surrender.
- **After a win**, closing the results window brings the messages for what it holds. The battle's own experience is given too.
- **After a loss or a retreat** the event stays armed, and the next hero gets the message and fights the survivors.
- **On a tile a monster guards**, the monster's battle comes first, then the event's message and its own battle.
- **A reload while the message is open** drops the message, as it does for a guarded box: nothing is given, no battle starts, and the event goes off when a hero next enters the tile. Saving the open message would need a new fact, which a rare case isn't worth.
- **Computer heroes** walk over an event whose guards are not beaten, and it stays armed (7.22.2c changes that). Once the guards are beaten, an event for every visit works for them as in 7.22.2a.
- **Demo map**: `event-2` for red at (0, 5), a free tile beside the first event, with a few weak guards Lord Haart beats, some gold and a message in our own wording. Check in the build that it can be walked to.

## For the build (7.22.2b)

- **Guards' state**: `'EVENT'` in `GUARDED_KINDS` (`game/heroes/state/map-objects.js:304`). `objectGuards(state, id)` and the saved `fact.box.guards.changed` then work for events. No new event or saved fact.
- **Whether it happens**: `happensFor` (`game/heroes/event-tiles.js`), which the walk reads through `stopsWalk`:
  - with guards left, only for a hero of the viewing player (`viewingPlayer`, `game/state/queries.js`);
  - a one-time event that had `guards` and has none left is over, visited or not. That is what loses it when both sides are wiped out, with no change to `battle-defenders.js`. The opening after a win doesn't ask `happensFor`.
- **Visit**: `resolveVisit` (`game/heroes/visitable-objects/visits.js:225`) returns `outcome: 'attacked'` with the event's message, or `advevent` 16's, while guards are left. `resolveAcceptedOffer` (`:287`) gets an event branch: `setOff` without the event's own message, and `usesUp: true` so that `accept` saves the visit.
- **Module**: `visit` (`app/heroes/modules/visitable-objects.module.js:316`) hands an `attacked` result to `attackedBy` (`:371`) before `saveVisit`, so that nothing is marked visited until the win. `fightGuards`, `command.box.open.requested` and `accept` then work as they are, with `BATTLE_DEFENDER_BOX_GUARDS`. `accept` with `usesUp` and an empty `notices` list must give nothing and say nothing.
- **Refactor first** (small, its own commit in the same PR): the attacked text sits in `PANDORAS_BOX` in `game/data/bonus-objects.json:557`. Move it beside `CONTENTS_MESSAGES` (`game/heroes/visitable-objects/box-contents.js`), as 7.22.2a did with the texts for what a box gives, so that the box and the event share it. The guarded box tests in `behavior.bonus-objects.test.js:1571` cover it.
- **Tests**: `aFieldWithAGuardedEvent` in `behavior.event-tiles.test.js` means a tile a monster guards; rename it (`aFieldWithAMonsterBesideTheEvent`) so that the new builder can say what it is. `SURVIVING_MONKS`, `readGuardStacks` and the fight-then-retreat steps are local to `behavior.bonus-objects.test.js` (from `:1531`): move them to a new `tests/behavior/guards.utils.js`, not to `battle.utils.js`, which 7.17.12 is editing. The both-sides-wiped-out set-up is `behavior.battle-area-spells.test.js:436` (Fireball on the last stacks of both sides).
- **Work in progress**: 7.17.12 edits `game/heroes/computer-heroes.js`, `app/heroes/battle-defenders.js` and `tests/behavior/battle.utils.js`; this part touches none of them. PR #383 changes imports and replay handling in `visitable-objects.module.js` and `map-objects.js`, and its scenario check may need `guards` on an event; whichever merges second needs a small merge.

## Left for 7.22.2c

- The battle module calls a defender's `afterWin`, which opens a box or an event, only for battles the player sees (`app/heroes/modules/battle.module.js:632`). A computer hero's win therefore needs its own way to be given what the event holds, in `app/heroes/battle-defenders.js`, which 7.17.12 is changing. `happensFor` then drops its check on the viewing player.

## Scenarios (7.22.2b)

`tests/behavior/behavior.event-tiles.test.js`

A guarded event tile
- shows its message, and gives nothing yet
- starts a battle against each guard stack the scenario sets once the message is closed
- says the hero is attacked when it has no message of its own
- gives what it holds once the battle is won, without its own message again
- says nothing after the battle when it holds nothing
- is over after the win: the next hero walks over it

When the guards win
- a hero who retreats gets nothing it holds
- the next hero fights only the guards that survived
- a one-time event is gone when the last stacks of both sides die

An event for every visit
- its guards don't come back: the next visit shows the message and gives what it holds, with no battle

On a tile a monster guards
- the guards' battle comes after the monster's

Who it is for
- a computer hero walks over it, and it still happens for the player's hero

After a reload
- the guards that survived are still there
- after a win, the hero keeps what it gave and it doesn't happen again

Already covered, so no new test: the battle's own experience, refusing surrender and each kind of content (`behavior.bonus-objects.test.js`, the same code).

# 7.22.3 Town events (built)

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Map_Editor_-_Objects`, "Town properties") and an open-source engine's new-turn, building and map loading code. One web search added nothing.

In both sources:

- A town has any number of timed events of its own, each with the message, players, first day, repeat and resources of a map's event. Several on one day happen in the list's order.
- An event is for the town's owner on that day, if the owner is among the players it names.
- It can put up buildings. One the town already has is skipped, and the message still shows. A resource never goes below 0.
- It can add creatures to those the town has for hire, only where the town has their dwelling. The amounts are per level, for the basic creature; with the upgraded dwelling they can be hired upgraded, as the two share one supply.

On the wiki only:

- A building the scenario doesn't let the player build can still come from an event. (Our scenarios can't forbid buildings yet.)

In the engine only:

- The town events come after the map's own events of that day, town by town.
- The building is free, needs none of its requirements, and doesn't use up the town's build of the day.
- A new dwelling has its first week of creatures, as a built one does. An event that adds a dwelling and creatures for it does both, the dwelling first.
- A hero in the town learns the spells of a Mage Guild (or Library) put up by an event, but doesn't get the bonus of a building that gives one to visitors (Stables, say) until they visit again.
- The message shows under the text the resources, the buildings really put up and the creatures really added, those as the upgraded creature when the upgraded dwelling stands.

Expansion only, left out: events for neutral towns, and for some difficulties.

## What we decided

- **In the scenario**, on the town, written as the map's own events plus two keys:

  ```json
  "timedEvents": [
    { "day": 3, "message": "...", "resources": { "WOOD_PILE": 5 }, "buildings": ["BLACKSMITH"], "creatures": { "PIKEMAN": 10 } }
  ]
  ```

  `every`, `players`, `resources`, `buildings` and `creatures` can be left out. `creatures` names basic creatures.
- **All happen as the new day starts**, before anyone's turn, after the map's events for that player (as 7.22.1).
- **A neutral town's events** do nothing, and don't wait for an owner.
- **A computer player's town** gets everything; the player sees no message.
- **A building the town's type doesn't have** is skipped.
- **The message doesn't name the town**; its text is the map maker's.
- **A building in the message** has its name under initials, as other things without a picture do (10.1 brings the pictures).
- **Two engine-only rules a player would notice** are followed, as agreed: the town can still build that day, and a hero there doesn't get the new building's bonus at once.
- **Demo map**: Whitemoon, day 3, for red: a Blacksmith and 10 Pikemen, with a message in our own wording. Days 2 and 4 have the map's events.
- **Saves**: a game under way gets the town events of the days that start after it is loaded.

## How it is built

- `timed-events.module.js` goes through a day's events one at a time, each worked out from the state the one before left: for each player the map's, then those of each of their towns.
- A town's event is saved as `fact.town.building.built` with `byEvent` for each building, then `fact.timedEvent.happened` with `townId` and `creatures`, sent together. The buildings come first, because a new dwelling's first week replaces what was for hire.
- `byEvent` leaves the town its build of the day (`towns.js`) and gives a hero there no visit bonus (`town-visit-bonuses.module.js`).
- `creatures` holds the creature pictured, the upgraded one when its dwelling stands; it counts by tier, so both are for hire.

## Scenarios

`tests/behavior/behavior.town-events.test.js`

A town event
- shows its message at the start of its day, with its resources, buildings and creatures pictured
- adds its resources to the owner's
- puts up its building without its cost or its requirements
- leaves the town its own build of the day
- adds its creatures to those for hire
- adds its creatures on top of the first week's of a dwelling it puts up
- pictures its creatures as the upgraded ones when the upgraded dwelling stands
- adds no creatures whose dwelling the town doesn't have, nor pictures them
- shows its message without the building when the town already has it
- happens again when it repeats, adding its creatures again
- comes after the map's own event of the same day

A hero in the town
- learns the spells of a Mage Guild the event puts up
- doesn't get the bonus of a building the event puts up (Stables)

Whose town it is
- a town the player has captured has its later events for the player
- a neutral town's event does nothing
- does nothing when the owner isn't among the players it names
- a computer player's town gets its building, and the player sees no message

After a reload
- the building and the creatures are still there, and the message is not shown again
- day 1's town event doesn't happen a second time

Already covered by `behavior.timed-events.test.js`, through the same code: days between repeats, resources never below 0, the new week's window first, winning by the resources.
