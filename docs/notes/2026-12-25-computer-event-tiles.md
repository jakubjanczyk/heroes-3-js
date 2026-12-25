# Computer heroes on guarded event tiles (2026-12-25)

Roadmap 7.22.2c, work order 80. The event tiles' own rules are in `docs/notes/2026-12-25-map-events.md`, 7.22.2. This part has its own note because 7.22.3 is changing that one at the same time.

Done. Nothing is left for later but the boxes and banks (8.4), digging (7.11) and boats (7.10).

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Event`, `Map_Editor_-_Objects`) and an open-source engine's event, map loading and computer player code.

In both sources:

- The map maker chooses which players set an event off, and whether computer players can. One who can meets it as the player does: the guards are fought first, then it gives what it holds.
- Guards don't come back.

In the engine only:

- The computer doesn't know an event is there: it never sets out for one, plans no way around it and doesn't weigh its guards. Its hero can walk into guards that beat it.
- A computer hero who loses leaves the guards that survived. Both sides wiped out: a one-time event is gone and what it held is lost.

The wiki doesn't say what the computer knows about events, and one web search didn't settle it.

## What we decided

- **Setting it off**: a computer hero the event is for stops on its tile and fights at once. The player sees no message and no battle.
- **After a win** it gets the battle's experience and what the event holds, and goes on with its turn. A one-time event is over for everyone.
- **After a loss or a retreat** the hero is gone from the map, and the event stays armed with the guards that survived.
- **No warning and no weighing**, as in the engine.
- **`players`** stays the only setting for who sets it off; without it, that is now every computer player too, guards or not.
- **A guarded Pandora's Box and a creature bank** are still left alone by computer heroes (8.4). They can be refused; an event can't.
- **No new event or saved fact.** A save from before this part needs nothing.
- **Demo map**: unchanged. Its two events are for red only, and nothing of a computer hero's event is drawn for the player.

## How it is built

- **`game/heroes/event-tiles.js:13`**: `happensFor` drops its check on `viewingPlayer`, and the import. With guards left it happens for every hero it is for.
- **`app/heroes/modules/visitable-objects.module.js:375`**: `attackedBy` opens the message for whoever is attacked. For a hero who isn't the viewing player's (`isViewingPlayers`, `:253`) it calls `fightGuards` at once. `answerForOtherPlayer` (`:259`) stays, so boxes and banks don't reach it.
- **`app/heroes/modules/battle.module.js:633`**: `afterWin` runs only for battles the player sees. The boxes' `afterWin` (`app/heroes/battle-defenders.js:172`) gives the contents, the others (`:121`, `:195`, `:247`) only open a window or a message. See the refactor.
- **Works already**: `accept` gives the contents and `giveAndTell` shows messages only to the viewing player. A computer's turn drops a beaten hero and otherwise goes on (`playNextMove`, `computer-players.module.js`). An unseen battle is played before the next move is planned.
- **Order of a monster's battle and the event**: the event waits for the monster beside its tile, then comes before the hero's next move. With two monsters guarding the tile the question doesn't come up: a computer hero never stops where it would fight more than the one monster it goes for (`reachesTarget`, `game/heroes/computer-heroes.js:198`).
- **Refactor first** (small, its own commit in the same PR): split the hook in two. `afterWin` runs after every win and is the boxes' and banks' alone; `showAfterWin` runs only for a battle the player saw, and is the dwelling's, the mine's and the garrison's. Covered by the guarded box and bank tests, `behavior.computer-battles.test.js` (dwelling, Abandoned Mine) and `behavior.computer-garrisons.test.js` ("no garrison window").
- **Tests**: `aGameAgainstBlue` in `behavior.event-tiles.test.js:184` has blue walk over the event to a pile; it needs blue's army as an option. The Thieves' Guild ranking shows blue's wood. The player's hero gets there by Dimension Door, as in the test this part replaces.
- **Work in progress**: PR #383 changes the imports of the three `app/` files, so expect a small merge. 7.22.3 (town events) and 2.6.1 (Kingdom Overview) share only the roadmap.

## Scenarios

`tests/behavior/behavior.event-tiles.test.js`

A computer hero on a guarded event tile
- winning: blue gets what it holds
- winning: blue's hero goes on and picks up the pile behind it the same day
- winning: a one-time event is gone for the player's heroes
- losing: blue's hero is gone from the map, and blue gets nothing it holds
- losing: the player's hero sees the event's message and fights only the guards that survived
- no message, battle screen or other window opens for the player
- on a tile a monster guards, blue's hero fights the monster, then the guards, and gets what the event holds
- after a reload, blue still has what it gave, once

Removed, as the rule changes: "a computer hero walks over a guarded event, and it still happens for the player's hero".

Already covered, so no new test: a hero of a player the event doesn't name, each kind of content, both sides wiped out (the same code for every player), and computer heroes at dwellings, mines and garrisons.
