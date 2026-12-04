# Mana artifacts (4.8.12)

The Charm, Talisman and Mystic Orb of Mana: worn, they give a hero more spell points back each new day. First of the spell artifacts in "4.8 later", which this note splits into parts.

## Rules, as checked

Checked against the Heroes 3 wiki's raw page source (Charm of Mana, Talisman of Mana, Mystic Orb of Mana, Mysticism, `Translation_Data/artraits.txt`) and against an open-source engine's artifact config, default hero bonuses and new-day spell point rule.

| Artifact | Slot | Class | Cost | Spell points back a day |
| --- | --- | --- | --- | --- |
| Charm of Mana | Misc | Treasure | 500 | +1 |
| Talisman of Mana | Misc | Treasure | 1000 | +2 |
| Mystic Orb of Mana | Misc | Treasure | 1500 | +3 |

- **Descriptions** (`artraits.txt`): "This charm helps you recover 1 extra spell point per day.", "This talisman helps you recover 2 extra spell points per day.", "This orb helps you recover 3 extra spell points per day."
- **On top of the day's regain**, "extra": the 1 a day, or Mysticism's 2 / 3 / 4 in its place (`2026-10-31-spell-book-and-spell-points.md`), plus the artifacts. The engine sums every spell-point-regain bonus and only drops the default 1 when a secondary skill gives one, so a hero with a Charm gets 2, with Expert Mysticism and an Orb 7.
- **Different ones add up**: Charm, Talisman and Orb together +6 (the wiki's Artifact page: different artifacts add up).
- **Two of the same count once**, the repo's rule for every artifact but Quiet Eye and the resource artifacts (`2026-10-29-artifacts-on-the-map.md`). The engine itself would add them; the wiki's Artifact page says they don't. Kept as the repo's rule.
- **Never above the maximum**: the regain stops at the maximum, and a hero already over it gets nothing, as today. A Mage Guild town refills to the maximum whatever is worn.
- **In the backpack they do nothing**, as every artifact.

## Decisions

- Data only for the artifacts: `CHARM_OF_MANA`, `TALISMAN_OF_MANA`, `MYSTIC_ORB_OF_MANA` in `game/data/artifacts.json` with a new `spellPointsBackADay` value. One rule change reads it.
- The demo map gets one of them to walk to (the `new-map-object` skill doesn't apply: artifacts on the map exist).

## For the build

- `game/heroes/spell-points.js:24` `spellPointsOnNewDay`: add `artifactBonusTotal(entity.artifacts, 'spellPointsBackADay', definitions)` (`game/heroes/artifacts.js:222`, counts duplicates once through `countedDefinitions`, `:201`) to `back`.
- Called from `game/heroes/state/hero-details.js:136` `regainSpellPoints` with the hero's state, which holds `artifacts`; `definitions` there must carry `artifacts` (check).
- Tests: `tests/behavior/behavior.artifacts-spell-points.test.js` (new), built like `tests/behavior/behavior.spell-points.test.js:48` (its `TOME` artifact definition, `aSpellScenario`, `pickUpTheTome` to drop below the maximum, `endTurns`, `readHeroScreenSpellPoints`). Artifact definitions built with `anArtifactDefinition()` and a spell-points-a-day value, not the real entries.
- Popups and descriptions come from the data (`description`), already shown by the hero screen's artifact popup.

## Left for later parts of "4.8 later"

- 4.8.13 Tomes of Air, Earth, Fire and Water Magic: every spell of the school, whatever Wisdom says.
- 4.8.14 Orbs (Firmament, Silt, Tempestuous Fire, Driving Rain): +50% damage of the school's spells.
- 4.8.15 Spell scrolls: casting their spell without knowing it.
- Wizard's Well (the three combined, all spell points back each day): with the other combinations (7.8.7).
- Pyramid and Pandora's Box spells (7.7), after the Magic Spring (open PR) as they share the bonus object files.
