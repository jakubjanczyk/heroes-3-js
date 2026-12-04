# Magic Well (4.8.10) and Magic Spring (4.8.11)

Two bonus objects that refill a hero's spell points, built in two parts: the well first (4.8.10), the spring next (4.8.11). Data in `game/data/bonus-objects.json`, plus the parts no object has yet: a spell points reward, a "spell points below" requirement and a once-a-day-per-kind visit limit (see "Adding an object" in `docs/notes/2026-10-29-visitable-objects.md`).

## Rules, as checked

Checked against the Heroes 3 wiki (raw source of the `Magic_Well` and `Magic_Spring` pages and of `Translation_Data/advevent.txt` and `Translation_Data/xtrainfo.txt`) and against an open-source engine's object configuration (`objects/magicWell.json`, `objects/magicSpring.json`).

### Magic Well

- Sets the hero's spell points to their maximum (`maxSpellPoints`, `game/heroes/spell-points.js`).
- A hero may drink from one Magic Well a day: after drinking, this well and every other well turn the hero away until the next day. Other heroes may still drink.
- A hero already at or above the maximum (after a Magic Spring, say) gets the "already at maximum" message and nothing changes; that visit doesn't use the day's drink.
- The "second drink" message is checked first, then "already at maximum".
- Messages (`core.advevent.77`, `78`, `79`):
  - gives: "A drink from the well has restored your spell points to maximum."
  - visited: "A second drink at the well in one day will not help you."
  - full: "A drink at the well is supposed to restore your spell points, but you are already at maximum."
- Popup line (`core.xtrainfo.25`): "(Restore spell points once per day)".

### Magic Spring (4.8.11)

Checked against the wiki (raw source of `Magic_Spring`, `Translation_Data/advevent.txt` and `Translation_Data/xtrainfo.txt`) and an open-source engine's configuration (`objects/magicSpring.json`) and visit code.

- Sets the hero's spell points to twice their maximum, whatever they had (wiki: 14 of 40 becomes 80; the engine's reward sets 200% of the maximum). The points above the maximum stay until spent: a new day adds none while the hero is at or over the maximum, and a town's Mage Guild doesn't lower them (`spellPointsOnNewDay`, `game/heroes/spell-points.js:23`, already does both).
- Once a week for the whole spring: after any hero drinks, every hero, the one who drank too, gets the "visited" message until the next week starts (engine: one visit for the object, reset each week; `oncePerWeek`, as the Windmill uses).
- A hero already at twice the maximum or more gets the "already at that level" message; nothing changes. That visit doesn't use the spring: the engine marks the object used only when it gives its reward, not when it turns a hero away for this. The wiki doesn't say; it matches the well, where a full hero doesn't use the day's drink.
- The "visited" message is checked first, then "already at that level" (engine: the used check comes before the reward's limiter).
- A Magic Well turns away a hero above the maximum with its "already at maximum" message and leaves the points as they are (its `spellPointsBelow` 100, built in 4.8.10).
- Messages (`core.advevent.74`, `75`, `76`), word for word from the wiki's copy, two spaces after "magic!":
  - gives: "A drink from the spring fills your blood with magic!  You have twice your normal spell points in reserve."
  - visited: "The magic spring only regenerates once a week, and someone has already been here this week."
  - full: "A drink at the spring is supposed to give you twice your normal spell points, but you are already at that level."
- Popup line (`core.xtrainfo.15`): "(Double maximum spell points once per week)".

### Tiles

From the game's object table (homm3tools' copy).

Magic Well (`Magic Well0`; the terrain variants are the same):

```
E
```

Magic Spring (`Magic Spring0`), two entrance tiles side by side:

```
EE
```

The wiki says the spring has two drinking points, each used once a week on its own. The engine's configuration has one weekly limit for the whole object. Footprints assume a single entrance. Decided with the user, as the wiki says: both tiles are entrances, and each drinking point is used up for the week on its own.

## Build decisions

Built in 4.8.10 (done) for the well; the spring then reuses the reward and requirement, with `percentOfMax` 200 and `oncePerWeek`.

- New reward type `spellPoints` with `percentOfMax` (100 or 200); its gain is the new spell point value. The module gives it as a new saved fact `fact.hero.spellPoints.restored` `{ heroId, entityId, entityType, spellPoints }`, handled in `game/heroes/state/hero-details.js`: it sets `spellPoints` and records the entity type in a new `drankToday` list, emptied in `startNewDay` next to `adventureCastsToday` (`hero-details.js:155`).
- New requirement `spellPointsBelow` `{ percentOfMax }` in `REQUIREMENTS` (`game/heroes/visitable-objects/visits.js:52`), its message key `full`; list it in `check-definition.js`.
- New visit limit `oncePerDayOfKind` in `VISIT_LIMITS` (`visits.js:29`): the hero's `drankToday` holds the entity's type. Added to `LIMITS_OF_EACH_HERO`, so the status bar says "(Visited)" over a well for the selected hero who drank from one today (our choice; the sources don't say).
- No picture under the message.
- One well on the demo map where the first hero walks: `node scripts/demo-map.mjs` shows (9, 7) free. In 4.8.11, the spring could go at (1, 7) with (0, 7) free.

## Left for later

- Pyramid (needs its guards' battle) and the spells from Pandora's Box (7.7, 4.8 later).
- The visit sound (10.4) and the objects' pictures (10.1).

## For the build

- Data: `game/data/bonus-objects.json` (`MAGIC_WELL`; `MAGIC_SPRING` in 4.8.11); reward types in `game/heroes/visitable-objects/rewards.js:49`; `REQUIREMENTS`/`VISIT_LIMITS` in `visits.js`; `EVENTS_BY_GAIN` in `app/heroes/modules/visitable-objects.module.js:49` (add the new fact to `produces` and to the saved facts in `app/events.js`).
- Spell points: `maxSpellPoints`, `getHeroSpellPoints` in `game/heroes/spell-points.js`.
- Tests: a new `tests/behavior/behavior.magic-well.test.js`, objects built with `aScenario()`, `aHero()` and test definitions, as `tests/behavior/behavior.shrines.test.js` does; spell points read as `tests/behavior/behavior.spell-points.test.js` does. Message helpers in `tests/behavior/adventure-panels.utils.js` (`readMessage`, `readOnlyPopupLine`).

## Built in 4.8.10

- The right-click popup adds "(Not visited)" or "(Visited)" under the description for the selected hero, as the status bar does.

## Built in 4.8.11: Magic Spring (done)

### Decisions

- Data only, apart from one change: `MAGIC_SPRING` in `game/data/bonus-objects.json`, `"visits": "oncePerWeek"`, `requires` `spellPointsBelow` with `percentOfMax` 200 (message `full`), reward `spellPoints` with `percentOfMax` 200, `description` the popup line, `entrances` `[{ "x": -1, "y": 0 }]`: both tiles are entrances (the object table's `EE`), and each is used up for the week on its own (decided with the user, as the wiki says).
- Second entrance: new `entrances` field in a visitable definition (offsets from the scenario tile). `game/heroes/visitable-objects/definitions.js` gets `visitableEntrances`, the bonus-object behavior an `entranceOffsets`, `game/domain/entity-behaviors.js` a `getEntranceOffsets`, and `game/footprint-utils.js` a `createEntranceAliases` that puts the owner itself (same `id` and `kind`, shifted `tile`) into the static occupancy (`game/build-world.js:26-39`). Routing (`canTarget`, `buildArrivalPlan`, `isEntrance` in `game/systems/movement-system.js`), the visit (`interaction.module.js` by `entityId`) and hover lookups (`app/heroes/map-objects.js:49`) then work unchanged. The picture's columns (`app/heroes/presentation/entities/bonus-object.js:6`) take the entrances too.
- Each drinking point's weekly limit: the visit command carries the tile walked onto, the module turns it into the `entrance` offset (`entranceAt` in `game/heroes/visitable-objects/definitions.js`; none for the object's own tile), `fact.mapObject.visited` carries it, and the slice keeps `entrancesUsedThisWeek` (`'main'` or `'x,y'`) in place of `visitedThisWeek`; `oncePerWeek` checks the entrance the hero stands on.
- The change: a visit turned away must not use up a weekly object. Today `visit` in `app/heroes/modules/visitable-objects.module.js:233` emits `fact.mapObject.visited` on every visit, refused ones too, and the slice sets `visitedThisWeek` on it (`game/heroes/state/map-objects.js:167`). The fact gets `turnedAway: true` when the outcome is `refused`; the slice still adds the player to `visitedBy` (the object's status text needs that) but sets `visitedThisWeek` only when the visit wasn't turned away. Saved games without the field read as before. Nothing else reads `visitedThisWeek` (`wasVisitedThisWeek`, `map-objects.js:294`, used only by `oncePerWeek` in `visits.js:36`), and the Windmill and the other weekly generators have no `requires`, so they don't change.
- No "(Visited)" line in the status bar or popup, as for the Windmill: `oncePerWeek` isn't in `LIMITS_OF_EACH_HERO` (`visits.js:44`). See the open question.
- The hero list's spell points bar already fills to at most 100% (`app/heroes/modules/hero-panel.module.js:229`); its value reads twice the maximum.
- No picture under the message, as for the well.
- Demo map: the spring at (1, 7), its second entrance (0, 7); both are free (`node scripts/demo-map.mjs 1,7`), and the first hero can walk there from (1, 6) or (2, 6).

### Open questions

- Answered: two drinking points, each with its own weekly limit.
- The status bar: no "(Visited)" line, as for the Windmill (no objection from the user).

### For the build

- Extra scenarios for the second entrance: a hero walking onto the left tile drinks from the spring; after a hero drinks at one drinking point, another hero (or the same one, below twice the maximum) can drink at the other; the left point turns away a second hero that week.
- Tests: a `describe('Magic Spring')` in `tests/behavior/behavior.magic-well.test.js`, reusing its `aWizard`, `walkTo`, `drinkFrom`, `readPopupOn` and `setupWell`'s scenario (add the spring to it, or a `setupSpring` beside it); spell points read with `readHeroListSpellPoints` (`tests/behavior/adventure-panels.utils.js:577`); weeks passed with `endTurns`.
- `fact.mapObject.visited` is emitted at `visitable-objects.module.js:244`; `result.outcome` is known there.
- `check-definition.test.js` checks the new entry's messages and types; no new reward type, requirement or limit.

