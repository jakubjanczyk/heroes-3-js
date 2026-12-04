# Tomes of Air, Earth, Fire and Water Magic (4.8.13)

Worn, a Tome lets the hero cast every spell of its school, whatever their Wisdom, without learning them. Second of the spell artifacts in "4.8 later" (`2026-12-04-mana-artifacts.md`).

## Rules, as checked

Checked against the Heroes 3 wiki's raw page source (Tome of Air Magic, Tome of Fire Magic, `Translation_Data/artraits.txt`) and against an open-source engine's artifact config and its rule for which spells a hero can cast.

| Artifact | Slot | Class | Cost | School |
| --- | --- | --- | --- | --- |
| Tome of Air Magic | Misc | Relic | 20000 | Air |
| Tome of Earth Magic | Misc | Relic | 20000 | Earth |
| Tome of Fire Magic | Misc | Relic | 20000 | Fire |
| Tome of Water Magic | Misc | Relic | 20000 | Water |

- **Description** (`artraits.txt`), e.g. "This heavy book contains all spells in the school of Air Magic.  It must be equipped for the spells to be available." (the game's text has two spaces after the first sentence; we keep one).
- **Every spell of the school, every level**: Wisdom doesn't limit it (wiki: "Gain all spells from the School of Air Magic while equipped"; engine: a school bonus makes any spell of that school castable).
- **A spell of several schools counts**: Magic Arrow and Visions come with any Tome (engine: the spell's schools are each checked).
- **Only while worn**: taken off or moved to the backpack, the spells go; they are never learnt, so a Mage Guild, a shrine or Scholar still teaches them, and Scholar doesn't teach them to another hero (engine: Scholar teaches the spell book's spells, the Tome's are not in it). Scholar reads only learnt spells and is already tested, so no Tome test for it.
- **Needs a spell book**: without one the hero casts nothing from a Tome (engine: the school bonus counts only when the hero has a spell book).
- **Special spells** (Titan's Lightning Bolt, Air) don't come with the Tome of Air (engine: a special spell is castable only from its own bonus).
- **Banned spells**: the wiki says spells the mapmaker banned are not in Tomes. The repo has no spell bans yet; nothing to do.
- **Cost of the spell**: as any spell, with the hero's level in the school (a Tome gives no skill level).

## Decisions

- Data only for the artifacts: `TOME_OF_AIR_MAGIC`, `TOME_OF_EARTH_MAGIC`, `TOME_OF_FIRE_MAGIC`, `TOME_OF_WATER_MAGIC` in `game/data/artifacts.json` with a new `spellSchools` list (`["AIR"]` …), a list so a later artifact can give several schools.
- The demo map gets a Tome of Air Magic at (5, 3), a free tile two steps east of the first hero: it brings Dimension Door, Fly and Visions to try on the map.

## For the build

- `game/heroes/spell-book.js:32` `knownSpells`: add, when `hasSpellBook(hero)`, every non-special spell whose `schools` holds a school from the worn artifacts. A new `artifactSpellSchools(artifacts, definitions)` next to `artifactSpells` in `game/heroes/artifacts.js:233` (worn only, through `countedDefinitions`, `:201`).
- `knownSpells` already feeds the spell book window (`spell-book.js:169` `spellsInBook`), the hero's battle cast check (`game/heroes/hero-casts.js:35`) and the computer hero's spell choice (`game/heroes/battle-ai-spells.js:84`), so those follow.
- Bug to fix on the way: `app/heroes/modules/adventure-spells.module.js:82` `castableSpell` checks `hero.spells` itself, so a Tome's adventure spell (or any artifact's) would show in the book but not cast. Use `knownSpells(hero, definitions)`.
- Untouched on purpose: `game/heroes/scholar.js:9-11`, `game/heroes/mage-guild.js:82` and the shrine's check `game/heroes/visitable-objects/visits.js:40` read `hero.spells`, the learnt spells, which is the rule above.
- Tests: `tests/behavior/behavior.artifacts-spells.test.js` (Titan's Thunder's spells, `describe('spells')` at `:174`); add a `describe('Tomes')`. Artifact definitions with `anArtifactDefinition()` and a school (builder needs `withSpellSchools` if the generic `with…` doesn't cover it), spells with `aSpellDefinition()`. Helpers: `openSpellBookFromMap`, `readSpellBookSpells`, `clickSpellBookControl` (`tests/behavior/spell-book.utils.js`), `clickHeroScreenArtifactSlot` / `clickHeroScreenBackpackFrame` (`hero-screen.utils.js`), `castSpellFromMap` (`adventure-spells.utils.js`), `startBattle` (`battle.utils.js`).

## Left for later parts of "4.8 later"

- 4.8.14 Orbs (Firmament, Silt, Tempestuous Fire, Driving Rain): +50% damage of the school's spells.
- 4.8.15 Spell scrolls: casting their spell without knowing it.
- Spells banned by the scenario: no part plans them yet.
