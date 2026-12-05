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
- Tests: `tests/behavior/behavior.tomes.test.js` (own file: it needs its own spells and a battle).

# Orbs of the Firmament, Silt, Tempestuous Fire and Driving Rain (4.8.14)

Worn, an Orb makes the hero's spells of its school do half as much damage again.

## Rules, as checked

Checked against the Heroes 3 wiki's raw page source (the four Orb pages, `Translation_Data/artraits.txt`) and against an open-source engine's artifact config and its rule for a hero's spell damage bonus.

| Artifact | Slot | Class | Cost | School |
| --- | --- | --- | --- | --- |
| Orb of the Firmament | Misc | Major | 6000 | Air |
| Orb of Silt | Misc | Major | 6000 | Earth |
| Orb of Tempestuous Fire | Misc | Major | 6000 | Fire |
| Orb of Driving Rain | Misc | Major | 6000 | Water |

- **Descriptions** (`artraits.txt`): "This powerful orb causes your Air spells to inflict an additional 50% damage." (Earth, Fire, Water the same).
- **+50% damage of the school's spells** (wiki and engine: a spell damage bonus of 50 for the school).
- **After Sorcery, each rounded down**: the engine raises the damage by Sorcery, rounds down, then by the school bonus and rounds down again. Today `spellDamage` rounds once; it rounds after each step now.
- **A spell of several schools counts once**: Magic Arrow with two Orbs is +50%, not +100% (engine: the largest of its schools' bonuses). Two of the same Orb count once (the repo's rule).
- **Which spells**: every damage spell of the school (wiki lists Magic Arrow, Lightning Bolt, Chain Lightning, Destroy Undead, Titan's Lightning Bolt for Air; Death Ripple, Meteor Shower, Implosion for Earth; Fireball, Inferno, Armageddon, Land Mine, Fire Wall, Fire Shield for Fire; Ice Bolt, Frost Ring for Water).
- **Fire Shield**: the wiki lists it; the repo raises the spell's damage back by Sorcery already (`raisedBySorcery`), so the Orb raises it the same way, the creature's own shield not.
- **The Tower's land mines** in a siege use the defending hero's Land Mine damage (`game/data/towns.json:601`); the engine passes that through the same hero bonus, so the defending hero's Orb of Tempestuous Fire raises it.
- **Fire Wall and Land Mine as cast spells** do no damage in the repo yet; they'll take the Orb through `spellDamage` when they do.
- **The spell book's popup** shows the damage with the Orb, as it does with Sorcery.
- **Only while worn**: in the backpack it does nothing, as every artifact.

## Decisions

- Data only for the artifacts: `ORB_OF_THE_FIRMAMENT`, `ORB_OF_SILT`, `ORB_OF_TEMPESTUOUS_FIRE`, `ORB_OF_DRIVING_RAIN` in `game/data/artifacts.json` with a new `spellDamagePercent: { "AIR": 50 }` map, so a later artifact can raise several schools.
- The demo map gets an Orb of the Firmament at (6, 3), a free tile next to the Skeletons at (6, 2), to try Magic Arrow or the Tome's Lightning Bolt on them.

## For the build

- `game/heroes/spell-book.js:91` `spellDamage`: after Sorcery (floored), multiply by `100 + schoolBonus` and floor, `schoolBonus` the largest worn bonus over `spell.schools`. A new `artifactSpellDamagePercent(artifacts, schools, definitions)` next to `artifactSpellSchools` in `game/heroes/artifacts.js:239`, through `countedDefinitions` (`:201`).
- `spellDamage` already feeds the hero's cast (`game/heroes/hero-casts.js:111`), the spell book popup (`spell-book.js:184`), the computer hero's choice (`game/heroes/battle-ai-spells.js`) and the Tower's land mines (`app/heroes/battle-defenders.js:280`).
- Fire Shield: `spell-book.js:125` `lastingAt` / `:135` `spellLasting` pass `sorceryPercent`; add the Orb's percent the same way (e.g. an `orbPercent` effect), and `game/heroes/battle-damage.js:136` applies it after Sorcery with its own floor.
- Tests: `tests/behavior/behavior.orbs.test.js` for the casts and the spell book; the Orb's Fire Shield in `behavior.battle-creature-fire-shield.test.js` and its land mines in `behavior.battle-siege-land-mines.test.js`, next to the Sorcery cases they mirror.

## Left for later parts of "4.8 later"

- 4.8.15 Spell scrolls: casting their spell without knowing it.
- Spells banned by the scenario: no part plans them yet.
