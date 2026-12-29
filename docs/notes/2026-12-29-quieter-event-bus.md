# Quieter event bus (2026-12-29)

Roadmap 9.4, work order 64. A click on the map plans its route where it is needed instead of through two events, and a hero hired when the player has no other can walk.

Planned, waiting for approval.

## What was already done

Two of the three boxes were built on 2026-12-26 with the architecture clean-up ([#383](https://github.com/jakubjanczyk/heroes-3-js/pull/383)) and never ticked:

- The cursor plans the route to the hovered tile itself, with `game/systems/hero-routes.js` (`2026-10-19-cursors.md`, "How it works").
- A hover puts only `ui.tile.hovered` on the bus, once per tile (`setHoveredTile`, `engine/input.js:131`).

## The bug found while planning

**A hero hired when the player has no other hero can't move.** A click shows no route, while the cursor over the tile promises one. A reload doesn't help: the hero stays stuck for the rest of that game.

Seen in the app on the demo map (desktop size), always with the free road tile (10, 12) under Whitemoon:

| Before hiring in Whitemoon's tavern | Route on a click | The hired hero walks |
|---|---|---|
| The only hero dismissed | no | no, nor after a reload |
| A scenario that starts with no red hero | no | no |
| Lord Haart still on the map | yes | yes |

By the code, losing the only hero in a battle ends the same way, as it is the same fact; not tried.

The cause is in `app/modules/movement.module.js`: `movement` is only created on `fact.world.ready` when there is a hero (the `if (!heroRoutes.getHero())` there), and `fact.entity.removed` sets it to null once none is left. Nothing creates it again when a hero is hired. Computer players' heroes use `otherHeroMovement`, which is always there, so they aren't affected.

## What we decided

No game rule changes, so nothing was looked up in the game's sources.

- **Drop both events** rather than rename `fact.route.planned`: only clicks use them, and the selection module already has all it needs to plan the route (`heroRoutes`, `selection.module.js:52`).
- **One new event** takes over what the Shipyard used `fact.route.planned` for (7.10.4b): `ui.unreachableTile.clicked` `{ tile }`, sent when a click finds no route and doesn't select another of the player's heroes. It follows `ui.selectedHero.clicked`.
- **The movement system always exists**, with or without a hero. It asks for the hero each time it is used and already answers "no route" when there is none (`planRoute` and `visitHere` in `game/systems/movement-system.js`).
- **Old saves** need nothing: neither event was ever saved. A saved game with a stuck hero works again once loaded.

## Left for later

- Renaming the other notices that are called facts (`fact.move.started`, `fact.move.finished`, ...): `2026-10-25-event-naming.md`.
- One fact per decision (9.5).

## For the build

In this order, each its own commit:

1. **The bug**, tests first. `movement.module.js`: create `movement` on `fact.world.ready` whether or not there is a hero, and drop the `APP_FACT_ENTITY_REMOVED` subscription (import and `consumes` too) and the `movement?.` checks it needed.
2. **The events.** Existing tests cover this step, and stay as they are.
   - `app/modules/selection.module.js`: create the planner on `fact.world.ready` with `heroRoutes.createMovementSystem()`, as `adventure-cursor.module.js` does. `clickTile` (line 196) plans the route and does what the `APP_FACT_ROUTE_PLANNED` handler (285) does now; `requestedTile` goes.
   - `app/modules/movement.module.js`: the `APP_COMMAND_ROUTE_REQUESTED` handler (221) goes.
   - `app/heroes/modules/shipyard.module.js`: `openWithoutVisit` (107) hears `ui.unreachableTile.clicked` and no longer checks `path`.
   - `app/events.js`: lines 13 and 44 go, the new `ui.*` event comes after `APP_UI_SELECTED_HERO_CLICKED` (96).
   - Docs: the mentions in `2026-10-19-cursors.md`, `2026-10-25-event-naming.md` and `2026-12-26-boats.md` (7.10.4b, "A click without a visit"). PR 441 also changes the boats note, in other places.

**Tests**: `behavior.hero-in-tavern.test.js` has `retreatFromBattle` (149), `hireAgain` (173), `dismissChristian` (476) and Whitemoon's tavern; the game with no hero needs a scenario of its own, `aTavernScenario` without Christian. `clickTile`, `expectPreviewTargetAt` are in `adventure-map.utils.js`. What a click does is covered by `behavior.preview`, `behavior.tile-click`, `behavior.multiple-heroes`, `behavior.hero-exchange` (a click on a hero with no way there selects them, 117), `behavior.other-players` and `behavior.map-shipyard` ("without a visit"); run those, `behavior.cursor`, `behavior.boats`, `behavior.fly` and `tests/architecture/`.

**Screenshots**: a recording of dismissing the only hero, hiring another and walking them out of the town.

## Scenarios

`tests/behavior/behavior.hero-in-tavern.test.js`, "hired when the player has no other hero":

- a hero hired after the only one retreated from a battle walks where the player clicks
- a hero hired after the only one was dismissed walks where the player clicks after a reload
- the first hero hired in a game that starts with none walks where the player clicks
