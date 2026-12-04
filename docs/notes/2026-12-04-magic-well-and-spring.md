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

### Magic Spring (4.8.11, left for later)

- Sets the hero's spell points to twice their maximum. The points above the maximum stay until spent: a new day adds none while the hero is at or over the maximum (`spellPointsOnNewDay` already does this).
- Once a week for the whole spring: after any hero drinks, every hero gets the "visited" message until the next week (`oncePerWeek`, as other objects use).
- A hero already at twice the maximum or more gets the "already at that level" message; nothing changes and the spring isn't used.
- Messages (`core.advevent.74`, `75`, `76`):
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

The wiki says the spring has two drinking points, each used once a week on its own. The engine's configuration has one weekly limit for the whole object. Footprints assume a single entrance. See the open question; until it is answered the plan is: the right tile is the entrance, the left one blocked, one weekly limit.

## Build decisions

Built in 4.8.10 (done) for the well; the spring then reuses the reward and requirement, with `percentOfMax` 200 and `oncePerWeek`.

- New reward type `spellPoints` with `percentOfMax` (100 or 200); its gain is the new spell point value. The module gives it as a new saved fact `fact.hero.spellPoints.restored` `{ heroId, entityId, entityType, spellPoints }`, handled in `game/heroes/state/hero-details.js`: it sets `spellPoints` and records the entity type in a new `drankToday` list, emptied in `startNewDay` next to `adventureCastsToday` (`hero-details.js:155`).
- New requirement `spellPointsBelow` `{ percentOfMax }` in `REQUIREMENTS` (`game/heroes/visitable-objects/visits.js:52`), its message key `full`; list it in `check-definition.js`.
- New visit limit `oncePerDayOfKind` in `VISIT_LIMITS` (`visits.js:29`): the hero's `drankToday` holds the entity's type. Added to `LIMITS_OF_EACH_HERO`, so the status bar says "(Visited)" over a well for the selected hero who drank from one today (our choice; the sources don't say).
- No picture under the message.
- One well on the demo map where the first hero walks: `node scripts/demo-map.mjs` shows (9, 7) free. In 4.8.11, the spring could go at (1, 7) with (0, 7) free.

## Left for later

- The Magic Spring (4.8.11): its rules and tiles above, with its open questions: two entrance tiles with independent drinking points (wiki) or one weekly limit (the engine's configuration), and whether a visit turned away for full spell points uses it. Its scenarios: drinking gives twice the maximum; a new day adds nothing on top; another hero the same week is turned away; the next week it works again; a hero at twice the maximum is turned away and the spring stays unused; a Magic Well doesn't lower spell points above the maximum; the popup line; kept after a reload.

- Pyramid (needs its guards' battle) and the spells from Pandora's Box (7.7, 4.8 later).
- The visit sound (10.4) and the objects' pictures (10.1).

## For the build

- Data: `game/data/bonus-objects.json` (`MAGIC_WELL`; `MAGIC_SPRING` in 4.8.11); reward types in `game/heroes/visitable-objects/rewards.js:49`; `REQUIREMENTS`/`VISIT_LIMITS` in `visits.js`; `EVENTS_BY_GAIN` in `app/heroes/modules/visitable-objects.module.js:49` (add the new fact to `produces` and to the saved facts in `app/events.js`).
- Spell points: `maxSpellPoints`, `getHeroSpellPoints` in `game/heroes/spell-points.js`.
- Tests: a new `tests/behavior/behavior.magic-well.test.js`, objects built with `aScenario()`, `aHero()` and test definitions, as `tests/behavior/behavior.shrines.test.js` does; spell points read as `tests/behavior/behavior.spell-points.test.js` does. Message helpers in `tests/behavior/adventure-panels.utils.js` (`readMessage`, `readOnlyPopupLine`).

## Built in 4.8.10

- The right-click popup adds "(Not visited)" or "(Visited)" under the description for the selected hero, as the status bar does.
