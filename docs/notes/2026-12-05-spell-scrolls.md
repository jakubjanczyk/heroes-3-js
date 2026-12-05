# Spell scrolls (4.8.15)

A spell scroll lies on the map with one spell written on it. Picked up and worn in a misc slot, it adds that spell to the hero's spell book for as long as it is worn. Third of the spell artifacts in "4.8 later", after the Tomes and Orbs (`2026-12-04-tomes-of-magic.md`).

## Rules, as checked

Checked against the Heroes 3 wiki's raw page source (Spell scroll, `Translation_Data/artraits.txt`, `Translation_Data/AdvEvent.txt`) and against an open-source engine's artifact and map object code and its rules for which spells a hero can cast.

- **One artifact, many spells**: every scroll is the same artifact, Spell Scroll, holding the one spell its map object was given (wiki; engine: one artifact type with a per-item spell).
- **Slot**: misc (wiki, engine). Cost 2500 (wiki's "basic cost"; the per-level values are HotA's, left out).
- **Description** (`artraits.txt`): "This scroll contains the [spell name] spell which is added into your spell book for as long as you carry the scroll." with the spell's name put in.
- **Picking it up** (`AdvEvent.txt`, the engine's `core.advevent.135`): "You find a spell scroll inscribed with the %s spell.  You toss it into your backpack." (two spaces in the game's text; we keep one), with the spell's picture and name under it. Unlike the other artifacts, the scroll has this message: the engine shows it for every scroll, the wiki quotes it.
- **The spell only while worn**: in the backpack it gives nothing (engine: the spell is a bonus of the worn artifact; wiki: "as long as the scroll is equipped").
- **Wisdom doesn't limit it**: a level 5 scroll works for a hero with no Wisdom (wiki; engine: a castable spell's source is the artifact, no level check).
- **Never learnt**: taking it off takes the spell away; a Mage Guild, a shrine or Scholar still teach it, and Scholar doesn't pass it on (engine: Scholar reads the spell book's learnt spells). Same rule as the Tomes.
- **Cost and power**: as the same spell learnt, with the hero's level in its school (engine: the scroll adds no skill level).
- **Two scrolls of different spells** both count; two of the same spell count once (repo's rule for two of the same artifact).
- **On the map**: one tile, picked up from the next tile, as any artifact; its name on the map and in its popup is "Spell Scroll" (engine: the object's name is the artifact's).
- **Not in treasure chests** and not in any random artifact roll (engine: it has its own class, outside Treasure, Minor, Major, Relic).

## Decisions

- **The artifact id carries the spell**: a worn or carried scroll is the id `SPELL_SCROLL:FLY`. Every move (hero screen, exchange, backpack) already passes artifact ids around, so it keeps working unchanged. One `SPELL_SCROLL` entry in `game/data/artifacts.json` (`slot: MISC`, `class: SCROLL`, cost 2500, the description with `[spell name]`); `artifactDefinition(id, definitions)` builds a scroll's definition from it: `spells: [spell]`, the description with the spell's name.
- **On the map**: `{ "kind": "ARTIFACT", "type": "SPELL_SCROLL", "spell": "FLY" }`. The scenario always names the spell; no random scroll spells in this part.
- **Needs a spell book**, as the Tomes do (engine; the wiki disagrees, see open questions).
- **Where it goes**: the first free misc slot, else the backpack, as every artifact (engine). The wiki says the backpack (see open questions).
- The demo map gets a Spell Scroll of Slow at a free tile near the first hero.

## Refactor first

21 places read `definitions.artifacts[id]` directly (`grep -rn 'definitions?.artifacts?.\[' game app`). Route them all through one `artifactDefinition(id, definitions)` in `game/heroes/artifacts.js` (next to the private `definitionOf`, `:32`, which it replaces) before adding scrolls, so a scroll's id resolves everywhere: name in the hero screen and exchange popups (`app/heroes/modules/hero-screen-view.module.js:289`, `:380`, `hero-exchange-view.module.js:189`, `:218`), frames (`app/heroes/presentation/artifacts.js:54`), backpack messages (`hero-artifacts.module.js:82`, `:130`, `:146`), counted bonuses (`game/heroes/artifacts.js:197`, `:203`), worth and victory texts. No behavior change; the existing tests cover it.

## For the build

- `game/heroes/spell-book.js:32` `knownSpells`: scroll spells come through `artifactSpells` (`game/heroes/artifacts.js:233`) once `countedDefinitions` uses `artifactDefinition`. Gate them on `hasSpellBook(hero)`, as `schoolSpellsFromArtifacts` does; the other `spells` artifacts keep their current rule.
- Picking up: `app/heroes/interaction-outcomes.js:143` and the guarded win `app/heroes/battle-defenders.js:126` emit `artifact: entityType`; make it the scroll id when the entity has a `spell` (one helper, e.g. `pickedUpArtifactId(entity)` in `game/heroes/entity-behaviors/artifact.js`, which passes `spell` in the outcome). The message with the spell's picture: as the shrines' (`docs/notes/2026-12-03-shrines-of-magic.md`), from the domain module that shows the pickup.
- Map label: `app/heroes/presentation/entities/artifact.js:11` reads the `SPELL_SCROLL` entry's name already.
- `game/heroes/treasure-chest.js:43` rolls only `TREASURE`, so `SCROLL` stays out.
- Tests: `tests/behavior/behavior.spell-scrolls.test.js`; builders: `anArtifact().withSpell(...)` or `.with({ spell })`, and a scroll definition built with `anArtifactDefinition()` (`tests/behavior/builders.js:259`, `:264`).

## Left for later

- Random scroll spells (a scroll whose spell the map doesn't set): with map randomness.
- Selling scrolls at artifact merchants, and the Altar of Sacrifice refusing them (7.16).
- Spells banned by the scenario: no part plans them yet.

## Built

- No behavior test for treasure chests: they roll only the Treasure class (`game/heroes/treasure-chest.js`), so the `SCROLL` class stays out without new code.
