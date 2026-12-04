# Shrines of Magic (4.8.9)

Three bonus objects that teach a hero one spell. They are data in `game/data/bonus-objects.json`, plus the parts no object has yet: a spell reward, two requirements, a visit limit and a spell roll (see "Adding an object" in `docs/notes/2026-10-29-visitable-objects.md`).

## Rules, as checked

Checked against the Heroes 3 wiki (raw source of the `Shrine` page and of `Translation_Data/advevent.txt`) and against an open-source engine's shrine configuration (`objects/shrine.json`) and map loader.

| Object | Spell level | Requirement |
| --- | --- | --- |
| Shrine of Magic Incantation | 1 | spell book |
| Shrine of Magic Gesture | 2 | spell book |
| Shrine of Magic Thought | 3 | spell book, Basic Wisdom |

- Each shrine holds one spell of its level, drawn once when the game starts unless the scenario sets it (`"spell"` on the entity). It never changes.
- Any hero may learn it, each one once. A hero who already knows it gets the "already know" message.
- No spell book: the "no Spell Book" message. A spell book but too little Wisdom for the level: the "wisdom" message. The level a hero can learn is `maxLearnableSpellLevel` (`game/heroes/spell-book.js:43`), the rule the Mage Guild already uses.
- The visit costs nothing and does not end the hero's movement.

Messages (`core.advevent.127`-`129`, `130`, `131`, `174`). Each starts with the shrine's text and the spell's name, then a full stop. The spell's picture and name are shown under the text:

- Incantation: "You come across a small shrine attended by a group of novice acolytes.  In exchange for your protection, they agree to teach you a simple spell - {Spell}."
- Gesture: "You come across an ornate shrine attended by a group of rotund friars.  In exchange for your protection, they agree to teach you a spell - {Spell}."
- Thought: "You come across a lavish shrine attended by a group of high priests.  In exchange for your protection, they agree to teach you a sophisticated spell - {Spell}."
- Then one of these, if the spell is not learned: "Unfortunately, you have no Spell Book to record the spell with." / "Unfortunately, you do not have the wisdom to understand the spell, and are unable to learn it." / "Unfortunately, you already have knowledge of this spell, so there is nothing more for them to teach you."

The wiki's headings call them "Shrine of Magic Gesture" and "Shrine of Magic Thought". Its text file adds a "the" in the message titles. The map names follow the headings.

Tiles, from the game's object table (homm3tools' copy), the same for all three:

```
E
```

Only the entrance is blocked. `footprint` is empty.

Status bar and popup (`core.genrltxt.354`, `355`): after a visit, the selected hero's hover shows "(Already learned)" if it knows the spell, otherwise "(Learn <Spell>)". Before any visit (decided with the user): "(Learn level <N> spell)", so the player sees what kind of shrine it is.

## Build decisions

- The spell reward gives the hero the spell through `fact.hero.spells.learned` (`app/events.js:207`), already used by the Mage Guild and Scholar.
- The roll is a new kind: a random spell of a level (`"as": "spell"`, with the level). How it is drawn and read goes in `rollValue` and `VALUE_TEXT_BY_KIND` in `game/heroes/visitable-objects/definitions.js`.
- New requirements in `visits.js` `REQUIREMENTS`: has a spell book, and can learn the spell's level. New visit limit `untilHeroKnowsSpell`: a hero who knows the spell gets the `visited` message. The hover uses `unseenStatusText` before any of the player's heroes has been inside, then `usedStatusText` when the selected hero has used the object, otherwise `statusText`.
- Put one of each shrine on the demo map where the first hero can walk to it.

## Left for later

- Magic Well, Magic Spring, Pyramid and the spells from Pandora's Box (7.7, 4.8 later).
- The visit sound (10.4) and the shrines' pictures (10.1).
- The Shrine of Magic Mystery and water shrines are from Horn of the Abyss: left out.

## For the build

- Data: `game/data/bonus-objects.json`; reward types in `game/heroes/visitable-objects/rewards.js`; `REQUIREMENTS`/`VISIT_LIMITS` in `visits.js`; rolls in `definitions.js`; the events that give each reward in `EVENTS_BY_GAIN` in `app/heroes/modules/visitable-objects.module.js`; the spell picture under the message in `app/heroes/presentation/visit-rewards.js`. Also list it in `check-definition.js`.
- Tests: a new `tests/behavior/behavior.shrines.test.js`. Build objects with `aScenario()`, `aHero()` and test definitions, not the real entries. Helpers in `adventure-map.utils.js` and `adventure-panels.utils.js`.

## Decided

- A random shrine may hold any spell of its level.
- The hover shows "(Learn <Spell>)" / "(Already learned)" only after the player has visited the shrine; before that it shows "(Learn level <N> spell)".
