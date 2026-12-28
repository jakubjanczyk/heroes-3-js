# Stronghold's creatures (6.5.19)

The first of Stronghold's three parts (`docs/notes/2026-11-24-town-factions.md` holds the plan for every faction: creatures, then town, then heroes and map dwellings). Dungeon's town (6.5.17a, PR #321) is on another branch and its heroes (6.5.18) build on it; this part touches neither: no town, building, hero or spell data, only `monsters.json`, the battle's damage and the demo map's monsters.

In three parts:

- **6.5.19a The creatures**: the fourteen creatures with the abilities the battle already reads (the Wolf Raiders strike twice, the Orcs and Cyclopes shoot, the Rocs and Thunderbirds fly, the Behemoths are kings), the Ogre Magi's Bloodlust (the Master Genies' `casts`, data only), and one new rule: the Behemoths ignoring part of their target's Defense.
- **6.5.19b The Thunderbirds' lightning strike**.
- **6.5.19c The Cyclopes battering the walls** in a siege.

Until its part, a creature fights without that ability. Recruiting them comes with Stronghold's town and its map dwellings.

## The creatures (6.5.19a)

Checked against the Heroes 3 wiki's raw page source (`Template:Creature/<name>` for each, and the pages "Goblin and Hobgoblin", "Wolf Rider and Wolf Raider", "Orc and Orc Chieftain", "Ogre and Ogre Mage", "Roc and Thunderbird", "Cyclops and Cyclops King", "Behemoth and Ancient Behemoth" with the RoE manual quoted there) and the reference engine's Stronghold creature data (levels, upgrades, double-wide, shots and abilities). The engine's data holds no stats, so attack, defense, damage, health, speed, growth, cost and AI value come from the wiki only, as the other factions' did. Where the wiki gives a Horn of the Abyss AI value beside the original's (`{{swh|HotA|original}}`), the original's is used: Cyclops King 1433 (not 1544). The ability texts are the game's (`Translation_Data/CRTRAITS.TXT`).

| Creature | Tier | Att | Def | Damage | HP | Speed | Growth | Cost | AI value | Abilities |
|---|---|---|---|---|---|---|---|---|---|---|
| Goblin | 1 | 4 | 2 | 1–2 | 5 | 5 | 15 | 40 | 60 | none |
| Hobgoblin | 1 | 5 | 3 | 1–2 | 5 | 7 | 15 | 50 | 68 | none |
| Wolf Rider | 2 | 7 | 5 | 2–4 | 10 | 6 | 9 | 100 | 130 | double-wide |
| Wolf Raider | 2 | 8 | 5 | 3–4 | 10 | 8 | 9 | 140 | 203 | double-wide, strikes twice |
| Orc | 3 | 8 | 4 | 2–5 | 15 | 4 | 7 | 150 | 192 | shoots, 12 shots |
| Orc Chieftain | 3 | 8 | 4 | 2–5 | 20 | 5 | 7 | 165 | 240 | shoots, 24 shots |
| Ogre | 4 | 13 | 7 | 6–12 | 40 | 4 | 4 | 300 | 416 | none |
| Ogre Mage | 4 | 13 | 7 | 6–12 | 60 | 5 | 4 | 400 | 672 | Bloodlust, 3 times a battle |
| Roc | 5 | 13 | 11 | 11–15 | 60 | 7 | 3 | 600 | 1027 | flies, double-wide |
| Thunderbird | 5 | 13 | 11 | 11–15 | 60 | 11 | 3 | 700 | 1106 | as the Roc, lightning strike (6.5.19b) |
| Cyclops | 6 | 15 | 12 | 16–20 | 70 | 6 | 2 | 750 | 1266 | shoots, 16 shots, attacks walls (6.5.19c) |
| Cyclops King | 6 | 17 | 13 | 16–20 | 70 | 8 | 2 | 1100 | 1433 | shoots, 24 shots, attacks walls (6.5.19c) |
| Behemoth | 7 | 17 | 17 | 30–50 | 160 | 6 | 1 | 1500 | 3162 | double-wide, ignores 40% of the target's Defense, king of the first group |
| Ancient Behemoth | 7 | 19 | 19 | 30–50 | 300 | 9 | 1 | 3000 + 1 crystal | 6168 | as the Behemoth, ignores 80% |

- Each basic creature gets `upgradesTo` its upgrade (both sources agree on the pairs).
- The Goblins' +8 from the Mess Hall comes with Stronghold's town.
- The Behemoths are kings of the first group for Slayer, as the Dragons (`king: 1`; the engine's `KING` 0). Already in Slayer's description (`game/data/spells.json:1650`).
- The Orcs and Cyclopes have the melee penalty (no `noMeleePenalty`; the wiki's list of shooters without it names neither).

### The Ogre Magi's Bloodlust

- Checked against the wiki ("Special Ability: Spellcaster": "Ogre Magi cast Bloodlust at 6 power at advanced level, 3 times per battle"; the RoE manual's "on any allied troop") and the engine (`SPELLCASTER` bloodlust at level 2, `CASTS` 3, `CREATURE_ENCHANT_POWER` 6).
- Data only: `casts: { times: 3, skillLevel: 2, power: 6, spells: ["BLOODLUST"] }`, as the Master Genies' (`game/data/monsters.json`, `MASTER_GENIE`). The casting, aiming, log ("The Ogre Magi cast Bloodlust"), Bloodlust's `usefulWhen: targetWalks` (no cursor over shooters), a stack already bloodlusted, the saved `fact.battle.stack.cast` and the computer's casts are the Genies' code (`game/heroes/battle-spellcasters.js`), already tested in `tests/behavior/behavior.battle-master-genies.test.js`. No new tests.

### The Behemoths ignoring Defense

- Checked against the wiki (the RoE manual: "The attack of the behemoth reduces target defense value by 40%. Ancient behemoth attacks reduce it by 80%"; the page: "The defense is reduced only for the Behemoth's attack, and is returned to normal immediately after that"; the analysis there works on the Defense in the Attack-Defense difference) and the engine (`ENEMY_DEFENCE_REDUCTION` 40 and 80, a bonus of the attacker).
- The game's text: "Target enemy's defense is reduced 40%." / "80%." (`CRTRAITS.TXT`).
- The reduction is of the target's whole Defense as the battle counts it (creature, hero, spells such as Stone Skin, the moat's penalty); the wiki's tactics advise against Stone Skin against them, as "they ignore most of the bonus defense".
- It works on every strike the Behemoths make, their strike back included (the engine's bonus is the attacker's, not the attack's), and nothing else: an attack on the Behemoths, or another stack's attack on the same target, meets its full Defense.
- A Frenzied target already has no Defense; nothing to reduce.

## What we decided (6.5.19a)

- New: `ignoresDefensePercent: 40` on `BEHEMOTH`, `80` on `ANCIENT_BEHEMOTH`, carried by `createStack` (`game/heroes/battle.js:195`, beside `hates`), and taken off the defender's Defense in `applyAttackAndDefense` (`game/heroes/battle-damage.js:34`, `getStackDefense(defender)` at `:49`). That one place covers the strike, the strike back, the second strike, the damage shown on hover (`:76`), the computer's estimates and the replay on load.
- What is left is rounded down (Defense 13 less 40% is 7): decided with the user, the sources give the percentage only.
- The creature window already shows `abilityText`.

## How it is built (6.5.19a)

- `game/data/monsters.json`: the fourteen entries with `faction: "STRONGHOLD"` after `BLACK_DRAGON` (`:1857`), before the neutral ones (`PEASANT`, `:1877`): `doubleWide`, `strikesTwice`, `ranged` with `shots`, `flying`, `king: 1`, `casts` on the Ogre Magi, `ignoresDefensePercent` on the Behemoths, `abilityText` from `CRTRAITS.TXT`. No `monthOfCreature` (no other new faction has it).
- `game/heroes/battle.js:195` (`createStack`): `ignoresDefensePercent: definition.ignoresDefensePercent ?? 0`.
- `game/heroes/battle-damage.js:49`: the defender's Defense less the attacker's `ignoresDefensePercent`.
- `scenarios/scenario.json`: Goblins, Wolf Riders, Orcs, Ogre Magi, Rocs, Cyclopes and Behemoths as map monsters near the Dungeon ones (`:204`; `node scripts/demo-map.mjs` for free tiles), and Ogre Magi in a demo hero's army if a slot is free, so Bloodlust can be seen.
- Tests: a new `tests/behavior/behavior.battle-ignoring-defense.test.js`, built as `tests/behavior/behavior.battle-hate.test.js`: a builder creature (`aCreatureDefinition()` in `tests/behavior/builders.js:287`, a new builder method `withIgnoresDefensePercent`) with chosen Attack and fixed damage, fights from `tests/behavior/battle-lasting-spells.fixtures.js` (`aFight`, `:426`), `startBattle`, `attackBattleHexFrom`, `reloadBattle` (`tests/behavior/battle.utils.js`), the log read with `readCombatMessages`, the hover text with `getBattleStatusBarText`. No tests for the creature data itself (AGENTS.md).
- `docs/ROADMAP.md`: 6.5.19 with its three parts, below 6.5.16. PR #321 adds 6.5.17 at the same place, so whichever merges second resolves a one-line conflict.

## Planned scenarios (6.5.19a)

`tests/behavior/behavior.battle-ignoring-defense.test.js`:

- given creatures that ignore 40% of Defense attack a stack with Defense 20, then the log's damage is worked out against Defense 12
- given they ignore 80%, then against Defense 4
- given the target's Defense is raised by Stone Skin, then the 40% is taken off its raised Defense
- given the target strikes back at them, then the strike back meets the creatures' full Defense
- given they strike back at a stack that attacked them, then their strike back also ignores 40% of that stack's Defense
- given another stack attacks the same target after them, then it meets the target's full Defense
- given the mouse is over a stack they can attack, then the status bar's damage counts the reduced Defense
- given the attack is reloaded, then the target's count is the same as before the reload
- given a target with Defense 13 attacked by creatures that ignore 40%, then the damage is worked out against Defense 7

## The Thunderbirds' lightning strike (6.5.19b)

Checked against the wiki ("Roc and Thunderbird", its "Special Ability: Lightning Strike" section, the RoE manual quoted there) and the engine (`config/creatures/stronghold.json`: `SPELL_AFTER_ATTACK` thunderbolt, val 20; `SPECIFIC_SPELL_POWER` thunderbolt 10; `config/spells/ability.json`: thunderbolt, level 2, no school, flags damage and negative).

- When the Thunderbirds attack, a 20% chance that lightning strikes the target "before the enemy has a chance to retaliate", for 10 damage per attacking Thunderbird.
- Neither Sorcery nor the Orb of the Firmament raises it (wiki); it has no school, so Protection from Air doesn't lessen it.
- "Unaffected by most combat modifiers" (wiki): no Attack/Defense, luck or Stone Skin; it is a spell's damage, not a strike's.
- The log: "A bolt of lightning strikes the %s!" (`core.genrltxt.367`).

## What we decided (6.5.19b)

- Data: a new ability spell `THUNDERBOLT` in `game/data/spells.json` (level 2, no school, `special: true` as the other creature spells, so no Mage Guild, book or scroll offers it), and on `THUNDERBIRD` `spellAfterAttack: { spell: "THUNDERBOLT", chance: 20, damagePerCreature: 10 }`.
- The roll and its order are the other after-attack spells' (`castAfterHit`, `game/heroes/battle.js:1316`): rolled only when the hit leaves the target alive, after the strike's damage line and before the strike back; also on the Thunderbirds' own strike back, as the Medusas' and Scorpicores' (the engine casts after every attack of theirs).
- Damage: 10 times the Thunderbirds' count when they strike (the count before any strike back). Lessened only by the target's `spellDamageReduction` (the Golems'), not by Protections (no school) or Sorcery.
- Immunity and Magic Resistance as for the other after-attack spells: a target immune to level 2 spells (the Black Dragons, the Red and Gold Dragons' 1-3) gets no roll; a resisted bolt does nothing (open question 2).
- Log: "A bolt of lightning strikes the Pikemen!" then "The lightning does 50 damage." and the losses (`describeDamage`, `:1594`), and the Lightning Bolt's hit effect (`spellHit`) on the target.
- The status bar's damage on hover leaves the bolt out (a chance, not a sure thing). The computer doesn't weigh it (5.7b).

## How it is built (6.5.19b)

- `game/heroes/battle.js:1300` `spellAfterAttackOf` returns only `lasting` spells: add a damage branch (`ability.damagePerCreature`), so `castAfterHit` (`:1316`) yields either a spell put on the struck stack or a lightning damage; `game/heroes/battle-damage.js:242` (`strike`) takes the damage off the struck stack before the strike back (`:262`), and records it on the strike (beside `castsSpell`), so the saved strike replays the same on load.
- `strikeStack` (`game/heroes/battle.js:1510`): the bolt's messages and `spellHit` effect after the strike's damage line, its losses through `damageStack`/`describeLossesOfAll`.
- `game/heroes/battle-stats.js:126`: the Golems' reduction applied to the bolt's damage.
- `game/data/monsters.json:2072` and `game/data/spells.json` (beside `LIGHTNING_BOLT`, `:572`).
- Tests: a new `tests/behavior/behavior.battle-lightning-strike.test.js`, built as `tests/behavior/behavior.battle-paralyzing-venom.test.js` (builder creatures with `withSpellAfterAttack`, `aFight` from `tests/behavior/battle-lasting-spells.fixtures.js`, `appConfig: { abilityRandom, resistanceRandom }` with `startBattle`, `attackBattleHexFrom`, `reloadBattle`, `readCombatMessages`). Builders already have `withSpellLevelImmunity`, `withMagicResistance`; a `withSpellDamageReduction` if missing.

## Planned scenarios (6.5.19b)

`tests/behavior/behavior.battle-lightning-strike.test.js`:

- given 5 Strikers hit the Pikemen when the roll is under 20%, then after the damage line the log says "A bolt of lightning strikes the Pikemen!" and that the lightning does 50 damage
- given the bolt kills Pikemen, then the log says how many perish and the Pikemen's count drops by them
- given the roll is 20%, then the log has no lightning line
- given the bolt kills the rest of the stack, then there is no strike back
- given the bolt leaves the Pikemen alive, then they strike back after it
- given the Strikers' hit kills the whole stack, then the log has no lightning line
- given the Swordsmen attack the Strikers and are struck back when the roll is under 20%, then lightning strikes the Swordsmen
- given the target has high Defense and Stone Skin, then the lightning still does 10 per Striker
- given the target takes 50% less from spells, then the lightning does half
- given the target is immune to level 2 spells, then no lightning strikes it
- given the target resists it, then no lightning strikes it
- given the bolt struck, when the page reloads, then the Pikemen's count is the same as before

## The Cyclopes battering the walls (6.5.19c)

### The rules, as checked

Checked against the wiki ("Cyclops and Cyclops King", quoting the RoE manual: "Both can target siege walls and damage them like a catapult ... Cyclops catapult attacks are applied with Basic Ballistics skill. Cyclops kings do the same at the Advanced Ballistics skill level"; "Fortifications": the Cyclopes are among the four things that damage the walls, its Targeting section) and the engine (the Cyclopes' `CATAPULT` ability, the King's one extra level, the ability's catapult effect and the wall-shot action).

- Who: a stack of Cyclopes or Cyclops Kings of the attacking side, on its own turn, in a siege while a wall part stands. Its turn is spent on it as on a shot.
- Chances, from the catapult's table at that level (`siegeShots` on `CATAPULT`, `game/data/monsters.json:2290`): the Cyclopes at Basic (one throw: segment 60%, drawbridge 30%, Keep 7%, tower 15%; damage 1 or 2 points, 50/50), the Kings at Advanced (two throws at the same chances; the second goes at the same part, or the nearest standing one if the first brought it down). The engine's ability holds the same numbers (60/30/7/15, half 1 and half 2 points; 1 throw, 2 at the next level).
- A miss lands on the nearest standing segment, as any catapult shot (`landingOf`, `game/heroes/siege-walls.js:295`; the engine uses the catapult's own effect).
- What it aims at: the engine lets the player click any standing part (segment, drawbridge, Keep, tower) with the catapult cursor. The wiki's Fortifications page says the Cyclopes "use the same 'fewest hitpoints remaining' rule, and always attack a wall segment, never the drawbridge or a tower". The sources disagree; decided with the user: wall segments only, the throw going at the one clicked.
- Shots: the engine's wall throw doesn't use up one of the stack's shots; the wiki says nothing. Decided: no shot used.
- A Cyclops stack with an enemy next to it: the engine still offers the wall throw (its check is only "a siege, not the tactics phase"); the wiki says nothing. Decided: it can.
- Not found in either source: a combat log line for the throw (the game logs no catapult hits, 5.10.5) and a status bar text over the wall.

### Our decisions

- Data: `"battersWalls": "BASIC"` on `CYCLOPS` and `"ADVANCED"` on `CYCLOPS_KING` in `game/data/monsters.json` (`:2113` and the King below), read as an index into the catapult's `siegeShots` tables, so the Cyclopes take the catapult's chances, damage and throws.
- The player's Cyclopes: on their turn, a standing wall part shows the catapult cursor and the status bar "Throw a boulder at the <part>" (our own wording, as "Shoot the Catapult at the …", `app/heroes/modules/battle-view.module.js:414`); a click throws, a boulder flies from the stack to the part as the catapult's stone does, the part shows its hit as now, the log uses the catapult's lines with the stack's name ("The Cyclopes hit the Upper Wall." etc., our own wording beside the catapult's). Over a stack the usual shot stays.
- Saved: a new fact `fact.battle.wall.battered` (stack id and its throws: aim, part, damage), replayed on load through `hitWall` (`game/heroes/siege-walls.js:359`) and ending the stack's turn.
- The computer's Cyclopes and Auto combat: they keep shooting stacks; weighing a wall throw goes to Smarter combat AI (5.7b). The engine's own AI does the same (only its catapult throws).

### For the build

- `game/heroes/siege-walls.js:325` `planCatapultShot`: reuse with the level's `hitChance`/`damageChance` and `aimed` set to the clicked part; `describeCatapultTargets` (`:349`) gives the clickable parts.
- `game/heroes/battle.js:298` `catapultShootingOf` shows how the level's numbers are read; a `wallBatteringOf(stack, definitions)` beside it; the throw ends the turn as `shootCatapult` (`:2154`) records the catapult's.
- `app/heroes/modules/battle.module.js:1019` `aimCatapultAt` and `:1811` (`command.battle.catapult_aim_requested`) are the model for a new `command.battle.wall_battering_requested`; the view's `isAimingCatapult`/`findCatapultTarget`/`pickCatapultCursor` (`battle-view.module.js:400`) for the cursor and status bar on the stack's turn; `app/events.js` for the new command and saved fact.
- Tests: a new `tests/behavior/behavior.battle-siege-cyclopes.test.js`, built as `behavior.battle-siege-catapult-aim.test.js` (`aTown` with walls, `aCreatureDefinition().withAbilities(...)`, `appConfig: { catapultRandom }`, `hoverBattleHex`, `getCursorOver`, `getBattleStatusBarText`, `clickBattleHex`, `readBattleWalls`, `readWallHits`, `countCatapultStones`, `readCombatMessages`); a builder method `withWallBattering(level)` in `tests/behavior/builders.js:287`.

## Planned scenarios (6.5.19c)

`tests/behavior/behavior.battle-siege-cyclopes.test.js`:

- given a stack that batters walls at Basic on its turn in a siege, when hovering a standing wall segment, then the cursor is the catapult's and the status bar says "Throw a boulder at the <segment>"
- given the same, when hovering an enemy stack, then the cursor and status bar are the usual shot's
- given it clicks a segment and the roll hits, then a boulder flies from the stack to it, the segment shows its damage and the log says "The Cyclopes hit the <segment>."
- given the roll misses at Basic (61%), then the boulder lands on the nearest standing segment
- given a hit with the damage roll under 50%, then the segment takes 1 point (damaged); at 50% or more, 2 points
- given a stack that batters at Advanced, when it clicks a segment, then two boulders fly, both at that segment
- given the Advanced stack's first boulder brings the segment down, then the second goes at the nearest standing part
- given the throw, then the stack's turn ends and the next stack acts
- given the throw, then the stack's shots left are the same
- given a defending stack that batters walls, then over a wall it shows no catapult cursor
- given all parts are down, then over the walls the usual cursor shows
- given a non-siege battle, then the stack has no wall cursor
- given a segment was battered, when the page reloads, then the wall shows the same damage and the stack's turn has passed

## Left for later

- The Goblins' Mess Hall growth, the dwellings and recruiting: Stronghold's town (6.5.20) and map dwellings (6.5.21).
- The computer weighing the Behemoths' reduction beyond the damage estimate it already reads (5.7b).

- The computer weighing the Thunderbirds' lightning when it picks an attack, and the hover damage leaving it out as a chance (5.7b).

### Left for later (6.5.19c)

- The computer's Cyclopes, and Auto combat, never throw at the walls: Smarter combat AI (5.7b).
- A wall throw doesn't roll for good morale (an extra turn), unlike a shot.
