# Conflux's creatures (6.5.25)

The first of Conflux's three parts (`docs/notes/2026-11-24-town-factions.md` holds the plan for every faction: creatures, then town, then heroes and map dwellings). It touches no town, building, hero or spell data: only `monsters.json`, the battle's damage rules and the demo map's monsters. In progress elsewhere when 6.5.25b was planned: 7.16.3 Hill Fort (adventure map object and its upgrade window); it touches no battle file.

In three parts:

- **6.5.25a The fourteen creatures** with the abilities the battle already reads: flying, shooting, no enemy retaliation, the Psychic and Magic Elementals attacking all adjacent enemies (the Hydras' rule), the Firebirds' breath, immunity to Fire magic, to named spells and to every spell, non-living and immune to mind spells, and the Storm, Ice, Energy and Magma Elementals casting their Protection spell three times a battle (the Ogre Magi's `casts`). Data only.
- **6.5.25b The elementals' damage rules**: double damage from the spells they are vulnerable to; double base damage against their opposite elementals; the Psychic Elementals' half damage against creatures immune to mind spells, the Magic Elementals' against creatures immune to all spells.
- **6.5.25c The Phoenixes' Rebirth**.

Until its part, a creature fights without that ability. Recruiting them comes with Conflux's town and its map dwellings.

## The creatures (6.5.25a)

Checked against the wiki's raw page source (`Template:Creature/<name>` for each, where `{{swh|A|B}}` gives Horn of the Abyss's first and Shadow of Death's second, so the second is used; `Firebird and Phoenix`; `Psychic Elemental and Magic Elemental`; `Non-living`), the reference engine's `config/creatures/conflux.json` (levels, upgrades, double-wide, abilities) and the game's ability texts (`Translation_Data/CRTRAITS.TXT`).

| Creature | Tier | Att | Def | Damage | HP | Speed | Growth | Cost | AI value | Abilities |
|---|---|---|---|---|---|---|---|---|---|---|
| Pixie | 1 | 2 | 2 | 1–2 | 3 | 7 | 20 | 25 | 55 | flies |
| Sprite | 1 | 2 | 2 | 1–3 | 3 | 9 | 20 | 30 | 95 | flies, no enemy retaliation |
| Air Elemental | 2 | 9 | 9 | 2–8 | 25 | 7 | 6 | 250 | 356 | elemental, immune to Meteor Shower |
| Storm Elemental | 2 | 9 | 9 | 2–8 | 25 | 8 | 6 | 275 | 486 | as the Air Elemental, shoots (24 shots), casts Protection from Air |
| Water Elemental | 3 | 8 | 10 | 3–7 | 30 | 5 | 6 | 300 | 315 | elemental, double-wide, immune to Ice Bolt and Frost Ring |
| Ice Elemental | 3 | 8 | 10 | 3–7 | 30 | 6 | 6 | 375 | 380 | as the Water Elemental, shoots (24 shots), casts Protection from Water |
| Fire Elemental | 4 | 10 | 8 | 4–6 | 35 | 6 | 5 | 350 | 345 | elemental, immune to Fire magic |
| Energy Elemental | 4 | 12 | 8 | 4–6 | 35 | 8 | 5 | 400 | 470 | as the Fire Elemental, flies, casts Protection from Fire |
| Earth Elemental | 5 | 10 | 10 | 4–8 | 40 | 4 | 4 | 400 | 330 | elemental, immune to Lightning Bolt, Chain Lightning, Titan's Lightning Bolt and Armageddon |
| Magma Elemental | 5 | 11 | 11 | 6–10 | 40 | 6 | 4 | 500 | 490 | as the Earth Elemental, casts Protection from Earth |
| Psychic Elemental | 6 | 15 | 13 | 10–20 | 75 | 7 | 2 | 750 | 1669 | elemental, attacks all adjacent enemies, no enemy retaliation |
| Magic Elemental | 6 | 15 | 13 | 15–25 | 80 | 9 | 2 | 800 | 2012 | as the Psychic Elemental, immune to all spells |
| Firebird | 7 | 18 | 18 | 30–40 | 150 | 15 | 2 | 1500 | 4547 | flies, double-wide, breath, immune to Fire magic |
| Phoenix | 7 | 21 | 18 | 30–40 | 200 | 21 | 2 | 2000 + 1 mercury | 6721 | as the Firebird, Rebirth (6.5.25c) |

- **Elemental** (the wiki's Non-living page: "cannot be affected by mind spells and spells that require a living target, and they have neither positive nor negative morale"; the engine: `NON_LIVING`, `MIND_IMMUNITY`): `abilities: ["nonLiving", "neutralMorale", "immuneToMindSpells"]`, as the Golems.
- Immunities: `spellSchoolImmunity: ["FIRE"]` (Fire and Energy Elementals, Firebirds, Phoenixes, as the Efreet Sultans), `immuneToSpells` (the engine's `SPELL_IMMUNITY` lists: Air `METEOR_SHOWER`; Water `ICE_BOLT`, `FROST_RING`; Earth `LIGHTNING_BOLT`, `CHAIN_LIGHTNING`, `TITANS_LIGHTNING_BOLT`, `ARMAGEDDON`), `spellLevelImmunity: 5` (Magic Elemental, as the Black Dragons).
- Casting: `casts: { times: 3, skillLevel: 2, power: 6, spells: [...] }` (the engine: `SPELLCASTER` at skill 2, `CREATURE_ENCHANT_POWER` 6, `CASTS` 3; the Ogre Magi's numbers), with `PROTECTION_FROM_AIR`, `_WATER`, `_FIRE`, `_EARTH`, all in `spells.json`.
- Breath: `breath: true` on both birds (the engine's `TWO_HEX_ATTACK_BREATH`); `king: 1` (the engine's `KING` 0, as the Hydras).
- `attacksAllAdjacent: true` and `noRetaliation` on both Psychic and Magic Elementals.
- `upgradesTo` on each basic creature (both sources agree on the pairs).
- Texts (`CRTRAITS.TXT`, as the game has them): Sprite "No enemy retaliation.", Air Elemental "Lightning and firestorm vulnerability.", Storm Elemental "No melee penalty.  Lightning and firestorm vulnerability.", Water Elemental "Immune to ice. Vulnerable to fire.", Ice Elemental "Mind spell immunity. Ice immunity. Fire vulnerability.", Fire Elemental "Immune to fire. Vulnerable to ice.", Energy Elemental "Casts Protect from Fire. Mind & fire immunity, cold vulnerability.", Earth Elemental "Meteor shower vulnerability.", Magma Elemental "Mind spell immunity.  Casts protection from Earth.", Psychic Elemental "Attacks all adjacent enemies w/o retaliation. Mind spell immunity.", Magic Elemental "Attacks all adjacent enemies w/o retaliation. Spell immunity.", Firebird "Breath attack.  Fire spell immunity.", Phoenix "Breath attack.  Fire spell immunity.  Rebirth." Pixie none.

## The elementals' damage rules (6.5.25b)

- **Vulnerable to spells: double damage.** The engine's `MORE_DAMAGE_FROM_SPELL` 100%; the wiki: "Vulnerable to". Air and Storm: Lightning Bolt, Chain Lightning, Titan's Lightning Bolt, Armageddon. Water and Ice: Fireball, Inferno, Armageddon (the engine adds Fire Shield and Fire Wall; see the questions). Fire and Energy: Ice Bolt, Frost Ring. Earth and Magma: Meteor Shower.
- **Opposite elementals: 200% base damage** (the wiki on each; the engine's `HATE` 100): Air/Storm against Earth/Magma and back, Water/Ice against Fire/Energy and back. Added to the attack bonus as the hate bonus is, at +100% instead of +50%.
- **Half damage**: the Psychic Elementals against creatures immune to mind spells (every elemental, the undead, Golems, ...), the Magic Elementals against creatures immune to all spells (Black Dragons, Magic Elementals) (the wiki's creature page and `Psychic Elemental and Magic Elemental`; the engine has none of it). Not halved against a stack under Anti-Magic (the wiki), so the test is the creature's own immunity, not the spells on it.
- Rechecked for 6.5.25b (2026-12-19) against `Template:Creature/<name>` on the wiki and `config/creatures/conflux.json`: the vulnerabilities and the 200% base damage agree, except Fire Shield and Fire Wall for Water and Ice Elementals (engine only). Every spell named is in `spells.json`.

## Decided (6.5.25b)

- Water and Ice Elementals take the usual damage from Fire Shield's return damage (and Fire Wall when it comes): the wiki's list (Fireball, Inferno, Armageddon) is followed, not the engine's.
- The doubling comes first, on the spell's damage, then a school's Protection, then the stack's own reduction (the engine's order).
- The half damage goes by the stack's mind-spell immunity and its spell level immunity of 5 as the battle builds them (the creature's own, or a hero's artifact), not by spells on it, so Anti-Magic doesn't halve it.

## The Phoenixes' Rebirth (6.5.25c)

Checked (2026-12-19) against the wiki's raw `Firebird and Phoenix` (section "Special Ability: Rebirth"), the reference engine's `config/creatures/conflux.json` (`BATTLE_EVENT_TRIGGER rebirth 20`, `CASTS 1`), its `scripts/battleEvent/rebirth.lua` and its `test/server/battles/RebirthTest.cpp`, and the game's texts (`Translation_Data/GENRLTXT.TXT`).

- **When**: the whole stack is killed, by a strike, a shot, a spell or anything else (the engine's tests: a melee kill and Implosion). Once per battle per stack (wiki: "only once per combat per stack"; the engine marks it spent). Permanent, like Resurrection (wiki).
- **How many**: of the stack's count at the start of the battle, one in five comes back for sure, and each of the rest (the count less five per sure one) has a 20% chance (the engine: `floor(base × 20%)` plus a binomial roll on `base − 5 × that`). The wiki's examples agree: 5 always gives one, 4 gives one with 41%, two 15.4%, three 2.6%, all four 0.2%; 10 always gives two. They come back at full health, never more than the stack started with.
- **The killing attack ends there**: a second strike of the same attack (a double attack, a second shot) doesn't hit the reborn stack (the engine's `TheKillingHitEndsItsAttack`).
- **No retaliation in the round it came back** (the engine gives it no retaliation for a turn, `AnswersNobodyDuringTheRoundItCameBackIn`). The wiki says nothing; see the questions.
- **A clone doesn't come back** (the engine; a clone has no corpse). Clones are removed on death here already.
- **Combat log**: `core.genrltxt.116` "%d %s rise from the dead!" and `core.genrltxt.117` "%d %s rises from the dead!" (the engine uses them for Rebirth; checked in the wiki's copy of `GENRLTXT.TXT`, rows 116 and 117). So "2 Phoenixes rise from the dead!", "1 Phoenix rises from the dead!".
- **Battle end**: a side whose last stack was the Phoenixes has not lost while they are reborn.

## What we decided

- Data only for 6.5.25a, as Fortress's 6.5.22a was apart from the Hydras: every ability listed is already read (`createStack`, `game/heroes/battle.js:105-113`, `:161-178`).
- 6.5.25b data: `spellVulnerability: [spell ids]` doubling the spell damage in `getSpellDamageTaken` (`game/heroes/battle-stats.js:121`) before the stack's own reduction; `opposes: [creature ids]` at `DOUBLED_BONUS` beside `HATE_BONUS` (`game/heroes/battle-damage.js:58`); `halfDamageAgainst: "mindImmune" | "spellImmune"` as a halving factor in `applyAttackAndDefense` (`:38`), the mind-immune test being `mindless` (`battle.js:248`), the spell-immune one `spellLevelImmunity >= 5`.
- 6.5.25c data: `rebirthPercent: 20` on the Phoenix, carried by `createStack` (`game/heroes/battle.js:190`, beside `deathStareChance` at `:187`).
- 6.5.25c: the rebirth is its own saved fact, `fact.battle.stack.reborn` `{ stackId, count }`, emitted by the battle module once the action that killed the stack has been applied, as the Mana drain is (`drainEnemyHero`, `app/heroes/modules/battle.module.js:949`, emitted from `continueBattle` at `:899`). The count is rolled then, with `abilityRandom` (`:249`), and replayed from the fact on load. One place covers every way a stack dies (strike, shot, spell, Fire Shield, Death Stare, the moat, land mines), rather than a roll in each of them, and the strikes already planned for the killing attack stop at a dead target (`shotSequence`, `game/heroes/battle-damage.js:359`), which is the "attack ends there" rule.
- The fact is emitted even when the roll is 0, so a stack is rolled for once and a reload doesn't roll again. A stack raised again later (Resurrection, Sacrifice) that dies once more doesn't get a second roll, where the engine would give one after a roll of 0.
- `continueBattle` looks for a stack to rebirth before `isOver()` (`:878`), so the battle doesn't end on the Phoenixes' death.
- The reborn stack keeps its hex and its place in the turn order, with its spells gone as on any death, at full health, and `retaliationsUsed` set to its `retaliationsPerRound` until the next round (`battle.js:769-794` gives them back).

## How it is built (6.5.25a)

- `game/data/monsters.json`: the fourteen entries with `faction: "CONFLUX"` after the Fortress ones, before `PEASANT` (`:2510`).
- `scenarios/scenario.json`: Pixies, Air, Water, Fire and Earth Elementals, Psychic Elementals and Firebirds as map monsters near the Fortress ones (`node scripts/demo-map.mjs 46,36` for free tiles).
- No code, no tests ("Adding a town", step 8: a part that is all data needs no new tests). Breath (`behavior.battle-breath.test.js`), attacking all adjacent (`behavior.battle-attacks-all-adjacent.test.js`), spell immunities (`behavior.battle-spell-immunities.test.js`) and creature casters (the Ogre Magi) are already tested. Screenshots show a battle against Psychic Elementals and Firebirds.

## How it is built (6.5.25b)

- `game/heroes/battle.js` `createStack`: carry `spellVulnerability`, `opposes`, `halfDamageAgainst`.
- `game/heroes/battle-stats.js:121`: `getSpellDamageTaken` gets the spell id (its callers pass schools today) and doubles for a vulnerable stack.
- `game/heroes/battle-damage.js:52-58`: the opposing bonus and the halving.
- Tests: a new `tests/behavior/behavior.battle-elementals.test.js`, built as `behavior.battle-hate.test.js` and `behavior.battle-spell-immunities.test.js` (builder creatures with the new fields, `startBattle`, casting from the hero's spell book, `readCombatMessages`).

## Open questions (6.5.25c)

- No retaliation in the round it came back: only the engine says so; the wiki is silent. Planned as the engine has it.
- Does the reborn stack still take its turn this round if it hadn't acted? Neither source says; planned: it keeps its place in the turn order.
- "Each of the remaining": the wiki can be read as every creature after the sure ones (12 → 2 sure, 10 more at 20%); the engine rolls only the left-over below a multiple of five (12 → 2 sure, 2 more at 20%). The wiki's own example ("5 always rebirths one") fits the engine's reading. Planned as the engine has it.

## How it is built (6.5.25c)

- `game/data/monsters.json` (`PHOENIX`, `:2857`): `rebirthPercent: 20`; the ability text already says "Rebirth."
- `game/heroes/battle.js`: `rebirthPercent` and `rebirthSpent` on the stack in `createStack`; `getRebirths(battle)` (dead, not a clone, not spent, `rebirthPercent > 0`); `rollRebirth(stack, abilityRandom)`; `rebirthStack(battle, { stackId, count })` bringing it back, adding the effect (`spellHit` "Rebirth", as `summonDemons` at `:2179` does) and the log line.
- `app/events.js`: `APP_FACT_BATTLE_STACK_REBORN = 'fact.battle.stack.reborn'`, in the saved facts list (beside `APP_FACT_BATTLE_DEMONS_SUMMONED`, `:148` and `:314`); the battle module produces and consumes it (`battle.module.js:1958`, `:2007`).
- `app/heroes/modules/battle.module.js` `continueBattle` (`:899`): emit the rebirths first.
- `scenarios/scenario.json`: a few Phoenixes as a map monster near the Firebirds, for the screenshots and recording (a hero strong enough to kill them, or Phoenixes in the hero's army against a big stack).
- Tests: a new `tests/behavior/behavior.battle-rebirth.test.js`, built as `behavior.battle-death-stare.test.js` (builder creatures with `rebirthPercent`, `aFight`/`startBattle` from `battle-lasting-spells.fixtures.js`, `abilityRandom` through `appConfig`, `readBattleStacks`, `readCombatMessages`, `reloadBattle`).

## Planned scenarios

6.5.25a: none (data only).

6.5.25b, `tests/behavior/behavior.battle-elementals.test.js`:

- given the hero casts Lightning Bolt on a stack vulnerable to it, then the log names twice the damage it names against a stack that isn't
- given the hero casts a spell the stack is not vulnerable to, then it takes the usual damage
- given a vulnerable stack with its own spell damage reduction, then the damage is doubled before the reduction (the hero can't cast Protection on an enemy stack, so the order is tested with the stack's own reduction)
- given the Air-like stack attacks a stack it opposes, then it does twice the damage of the same attack on a stack it doesn't
- given the opposed stack strikes back, then it also does double damage
- given the Psychic-like stack attacks a stack immune to mind spells, then it does half the damage it does to a living stack
- given the Magic-like stack attacks a stack immune to all spells, then it does half damage; against one immune to mind spells only, full damage
- given the attack-all-adjacent stack hits a mind-immune and a living stack at once, then only the mind-immune one takes half
- given the hero casts Armageddon on the battlefield, then a vulnerable stack takes double and the others the usual damage
- given a vulnerable stack attacked by a Fire Shield stack (Water-like against Efreet Sultans), then the returned damage is not doubled
- given a stack took doubled spell damage, when the page reloads, then the counts are the same

6.5.25c, `tests/behavior/behavior.battle-rebirth.test.js`:

- given a stack of 10 reborn creatures is killed by a melee attack, then 2 of them stand on the same hex and the log says "2 Phoenix-likes rise from the dead!"
- given a stack of 5 is killed, then one comes back and the log says "1 … rises from the dead!"
- given a stack of 12 is killed and the two left over both roll under 20%, then 4 come back; when they roll over, 2
- given a stack of 4 is killed and every roll fails, then it stays dead and the log has no rebirth line
- given the reborn stack is killed again, then it stays dead
- given the reborn creatures are the defender's last stack, when they are killed, then the battle goes on; when the reborn stack is killed again, then the battle is won
- given a stack that took losses earlier in the battle is killed, then the number reborn comes from its count at the start of the battle
- given the stack is killed by the hero's damage spell, then it comes back
- given a double-attacking stack kills it with its first strike, then the second strike doesn't hit the reborn stack
- given the reborn stack is attacked again in the same round, then it doesn't strike back; in the next round it does
- given the hero's own reborn creatures die and come back, then after the battle the hero's army has the reborn count
- given a stack came back, when the page reloads, then the same number stand there and the log line is kept; given every roll failed, when the page reloads, then it is still dead
- given the battle had a rebirth, then the battle results count the losses as the start count less the reborn (one test for the results window, to show it reads the end count)

## Left for later

- Conflux's town (Magic University, Aurora Borealis, Elemental Conflux, Garden of Life's +10 Pixies) and its heroes and map dwellings.
- Summon Elemental spells (they exist in `spells.json` but cast nothing yet): with the adventure/battle spells still to come; the creatures they summon are these.
- Pixies' and elementals' artwork and animations (10.1).
