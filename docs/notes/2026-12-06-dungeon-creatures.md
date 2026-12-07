# Dungeon's creatures (6.5.16)

The first of Dungeon's three parts (`docs/notes/2026-11-24-town-factions.md` holds the plan for every faction: creatures, then town, then heroes and map dwellings). Necropolis's town (6.5.14) and heroes (6.5.15) are on other branches; this part touches neither.

In four parts, as Necropolis's creatures were split:

- **6.5.16a The creatures**: the fourteen creatures with the abilities the battle already reads, the Titans' and Black Dragons' Hate, and two small new rules: Troglodytes immune to Blind, Minotaurs' morale never below +1.
- **6.5.16b The Harpies' strike and return**.
- **6.5.16c The Medusas' Stone Gaze** (petrify), with the Troglodytes' immunity to it. The Basilisks (Fortress) share it.
- **6.5.16d The Scorpicores' Paralyzing Venom**.

Until its part, a creature fights without that ability. Recruiting them comes with Dungeon's town and its map dwellings.

## The creatures (6.5.16a)

Checked against the Heroes 3 wiki's raw page source (`Template:Creature/<name>` for each) and the reference engine's Dungeon creature data (levels, upgrades, double-wide, shots and abilities). The engine's data holds no stats, so attack, defense, damage, health, speed, growth, cost and AI value come from the wiki only, as the other factions' did. Where the wiki gives a Horn of the Abyss AI value beside the original's (`{{swh|HotA|original}}`), the original's is used: Scorpicore 1589 (not 1685), Red Dragon 4702 (not 5003), as for the Ghost Dragons.

| Creature | Tier | Att | Def | Damage | HP | Speed | Growth | Cost | AI value | Abilities |
|---|---|---|---|---|---|---|---|---|---|---|
| Troglodyte | 1 | 4 | 3 | 1–3 | 5 | 4 | 14 | 50 | 59 | immune to Blind (and Stone Gaze, 6.5.16c) |
| Infernal Troglodyte | 1 | 5 | 4 | 1–3 | 6 | 5 | 14 | 65 | 84 | as the Troglodyte |
| Harpy | 2 | 6 | 5 | 1–4 | 14 | 6 | 8 | 130 | 154 | flies, strike and return (6.5.16b) |
| Harpy Hag | 2 | 6 | 6 | 1–4 | 14 | 9 | 8 | 170 | 238 | as the Harpy, no enemy retaliation |
| Beholder | 3 | 9 | 7 | 3–5 | 22 | 5 | 7 | 250 | 336 | shoots, 12 shots, no melee penalty |
| Evil Eye | 3 | 10 | 8 | 3–5 | 22 | 7 | 7 | 280 | 367 | shoots, 24 shots, no melee penalty |
| Medusa | 4 | 9 | 9 | 6–8 | 25 | 5 | 4 | 300 | 517 | double-wide, shoots, 4 shots, no melee penalty, Stone Gaze (6.5.16c) |
| Medusa Queen | 4 | 10 | 10 | 6–8 | 30 | 6 | 4 | 330 | 577 | as the Medusa, 8 shots |
| Minotaur | 5 | 14 | 12 | 12–20 | 50 | 6 | 3 | 500 | 835 | morale at least +1 |
| Minotaur King | 5 | 15 | 15 | 12–20 | 50 | 8 | 3 | 575 | 1068 | as the Minotaur |
| Manticore | 6 | 15 | 13 | 14–20 | 80 | 7 | 2 | 850 | 1547 | flies, double-wide |
| Scorpicore | 6 | 16 | 14 | 14–20 | 80 | 11 | 2 | 1050 | 1589 | as the Manticore, Paralyzing Venom (6.5.16d) |
| Red Dragon | 7 | 19 | 19 | 40–50 | 180 | 11 | 1 | 2500 + 1 sulfur | 4702 | flies, double-wide, breath, immune to spells of level 1–3, king of the first group |
| Black Dragon | 7 | 25 | 25 | 40–50 | 300 | 15 | 1 | 4000 + 2 sulfur | 8721 | as the Red Dragon, immune to spells of every level (1–5), hates Titans |

- Each basic creature gets `upgradesTo` its upgrade (both sources agree on the pairs).
- The Dragons are kings of the first group for Slayer, as the Green, Gold, Bone and Ghost Dragons (`king: 1`; the engine's `KING` 0).
- Spell immunity by level applies to friendly spells too, as it already does for the Gold Dragons (`isImmuneTo`, `game/heroes/battle-spells.js:99`): the Black Dragons take no spell at all.
- The Red and Black Dragons turn into Bone Dragons in the Skeleton Transformer (`skeletonTransformsTo`), once that building is on `main` (6.5.14a, PR #303); whichever PR merges second adds it.

### Hate

- Checked against the wiki ("Hate": Titans and Black Dragons hate each other, +50% base damage; "Giants and Red Dragons do not hate anyone") and the engine's data (`HATE` titan 50 on the Black Dragon; Tower's data has the Titans' hate of Black Dragons).
- Data only: `hates: ["BLACK_DRAGON"]` on `TITAN`, `hates: ["TITAN"]` on `BLACK_DRAGON` (the bonus is `game/heroes/battle-damage.js:51`).
- The wiki: the Black Dragons' breath does 150% to Titans standing behind the struck stack, even their own. The breath already works its damage per stack it reaches, through the same function; one test checks it.

### Troglodytes immune to Blind

- Checked against the wiki ("Troglodyte and Infernal Troglodyte": immune to Blind and Stone Gaze, not to Paralyzing Venom) and the engine (`SPELL_IMMUNITY` blind and stoneGaze).
- New: a creature's list of spells it can't take, `immuneToSpells: ["BLIND"]`, read in `isImmuneTo` (`game/heroes/battle-spells.js:99`) against the spell's id, which `spellTargeting` (`:66`) then carries. That covers the hero's Blind and the Unicorns' blinding attack (`game/heroes/battle.js:1308` already asks `isImmuneTo`). Stone Gaze joins the list in 6.5.16c.

### Minotaurs' morale

- Checked against the wiki ("Minotaur and Minotaur King": minimum morale +1; Sorrow, the different-towns and undead penalties and the enemy's Bone Dragons can't take it below +1; only Cursed Ground and the Spirit of Oppression, which work on the roll, stop it) and the engine (`MORALE` 1, `AT_LEAST`).
- New: `moraleAtLeast: 1` on both, applied in `getStackMorale` (`game/heroes/battle-stats.js:150`) after spells and before the ±3 limit. A side whose morale is cancelled in battle (the Spirit of Oppression, `cancelledInBattle`) gets no good morale, the Minotaurs included.
- The creature popup and hero window show the side's morale as now; showing the Minotaurs' own is left for later.

## How it is built (6.5.16a)

- `game/data/monsters.json`: the fourteen entries with `faction: "DUNGEON"`, the abilities the battle reads (`flying`, `doubleWide`, `ranged`, `shots`, `noMeleePenalty`, `noRetaliation`, `breath`, `spellLevelImmunity` 3 and 5, `king: 1`), `immuneToSpells` on the Troglodytes, `moraleAtLeast` on the Minotaurs, `hates` on the Black Dragons and Titans (Titan's `abilityText` already says it).
- `game/heroes/battle.js:94` (`spellTraitsOf`): carry `immuneToSpells`; `:185` the stack's `moraleAtLeast`.
- `scenarios/scenario.json`: Troglodytes, Harpies, Beholders, Medusas, Minotaurs, Manticores and Red Dragons as map monsters near the Necropolis ones (`node scripts/demo-map.mjs` for free tiles). PRs #303 and #309 also add lines there, in other places.
- `docs/ROADMAP.md`: the line "The Titans' and Black Dragons' Hate, with Dungeon's creatures" becomes 6.5.16 with its four parts. PR #303 adds 6.5.14 and 6.5.15 just above it, so whichever merges second resolves a one-line conflict.
- Tests (builders in `tests/behavior/builders.js`, `aCreatureDefinition()`; new builder methods `withImmuneToSpells`, `withMoraleAtLeast`):
  - `tests/behavior/behavior.battle-spell-immunities.test.js`: a `describe('creatures immune to one spell')` beside "creatures immune to spells up to a level" (`:258`).
  - `tests/behavior/behavior.battle-blinding-attack.test.js`: the Blinders hitting a stack immune to Blind.
  - `tests/behavior/behavior.battle-morale-and-luck.test.js`: a `describe('creatures whose morale is at least +1')` beside "the enemy's Bone Dragons" (`:514`), with its `moraleRandom` rolls.
  - `tests/behavior/behavior.battle-breath.test.js`: the breath reaching a hated stack (its setup is there).
  - `tests/behavior/behavior.battle-morale-and-luck-spells.test.js`: the morale floor under Sorrow and the Spirit of Oppression.
- Built: the creature's spell id reaches `isImmuneTo` through `spellTargeting`'s `spellId` (`battleSpellTargeting` finds it in the definitions); the floor is `withMoraleFloor` in `game/heroes/battle-stats.js`.
  - No tests for the creature data itself (AGENTS.md).

## The Harpies' strike and return (6.5.16b)

Checked against the wiki's raw source ("Harpy and Harpy Hag", "Special Ability: Strike and Return"; the RoE manual's line "a swooping attack that returns them to the hex they started from") and the reference engine (its melee tests: a Harpy "returns after striking", even when berserk).

- A Harpy or Harpy Hag flies next to its target, strikes, takes the retaliation (the Harpies; the Hags get none), then flies back to the hex it started its action from.
- It returns whether or not the target died, and whether it moved at all: one already standing next to its target stays where it is.
- It returns only if it is still alive after the retaliation (or a Fire Shield).
- Berserk Harpies return too (engine).
- Bound by a retaliating Dendroid: the wiki says the Harpies return and are bound after the return, and in the original game stay bound until attacked or dispelled (fixed in HotA). Our binding drops as soon as no binder is next to the bound stack (`withoutBrokenBindings`, `game/heroes/battle-binding.js:41`), so the returned Harpy is free at once, as in HotA (decided).
- Blinded by the retaliation (Unicorns): it doesn't return; it stays next to its target (decided; the sources say nothing). The same for any effect that stops it acting (Stone Gaze in 6.5.16c).
- HotA's choice to strike and stay is not built.
- The `docs/notes/2026-11-24-town-factions.md` line "a bound Harpy doesn't fly back (engine)" was wrong against the wiki; it now points here.

### How it is built (6.5.16b)

- `game/data/monsters.json`: `"returnsAfterStrike"` in the abilities of `HARPY` (`:1662`) and `HARPY_HAG` (`:1678`), with their `abilityText`.
- `game/heroes/battle.js`: `createStack` (`:159`) carries `returnsAfterStrike`; `resolveAttack` (`:1982`) remembers the attacker's hex before `moveStack`, and after the strikes puts a living attacker back there (`placeOn`, `:820`) when it moved. No new fact: the saved attack fact (its `path`) replays to the same place, and good morale is rolled on the resolved battle as now (`withGoodMoraleRoll`, `app/heroes/modules/battle.module.js:659`).
- `app/heroes/modules/battle.module.js` `walkThenShow` (`:1065`): after the flight and the strike, the view flies the Harpy back along the reverse of its path with the same `moving` overlay, so the player sees the swoop. The computer's Harpies go the same way (`playComputerTurn`).
- The demo map already has Harpies (6.5.16a).
- Tests: a new `tests/behavior/behavior.battle-strike-and-return.test.js`, with `aCreatureDefinition().withAbilities(['flying', 'returnsAfterStrike'])` (the object builder's generated setter, `tests/behavior/builders.js:287`); helpers `startBattle`, `attackBattleHexFrom`, `readBattleStacks`, `reloadBattle`, `waitMs` (`tests/behavior/battle.utils.js`, `app.utils.js`). The Dendroid case goes in `tests/behavior/behavior.battle-binding.test.js`.

### Left for later

- The computer weighing a Harpy's safe return when it picks a target (5.7b).
- HotA's strike without returning.

## The Medusas' Stone Gaze (6.5.16c)

Checked against the Heroes 3 wiki's raw page source ("Medusa and Medusa Queen" with the RoE manual quoted there; "Petrifying attack", which Stone Gaze and Petrification redirect to; "Basilisk and Greater Basilisk"; `Translation_Data/GENRLTXT.TXT` for the log; `Translation_Data/SPTRAITS.TXT` for the name) and the reference engine (the Medusas' spell after the attack, Stone Gaze, chance 20, melee only; the Stone Gaze ability spell: level 3, cannot act, no retaliation and 50% less damage, each until attacked or for its rounds, not on war machines, neither helpful nor harmful; the Troglodytes' immunity to it).

### The rules

- After a Medusa's or Medusa Queen's **melee** hit, a 20% chance to turn the struck stack to stone for 3 rounds (manual: "Their hand-to-hand attacks ... have a 20% chance of petrifying their targets for three rounds"; engine: chance 20, melee only). Their shots never petrify. The strike back counts too (wiki: "after they have attacked or retaliated").
- A stack the hit kills isn't petrified (as the Unicorns' blinding).
- A petrified stack can't act: it loses its turns as a blind stack does, and can't strike back (wiki: petrified by the Medusas' attack, "the target will not have a chance to retaliate"; engine: no retaliation).
- Attacked while petrified (melee or shot): it takes half the damage, is freed, and strikes back at full strength (manual: "take 50% damage, and become unfrozen when attacked"; wiki: "takes half damage (both melee and ranged attacks) and retaliates at full strength").
- It ends after 3 rounds, when attacked, or by Cure or Dispel (wiki).
- Who can't be petrified (wiki's list, engine): war machines; Troglodytes and Infernal Troglodytes (`immuneToSpells`); Green, Gold, Red and Black Dragons, which is their level immunity since Stone Gaze is a level 3 spell (engine); Magic Elementals (not built). Undead and non-living creatures can be petrified (neither source spares them).
- The log, after the damage line: "The Pikemen have been turned to stone!" / "The Pikeman has been turned to stone!" (`core.genrltxt.559` / `558`).
- The name in the creature window: "Stone Gaze" (`SPTRAITS.TXT`).
- The Basilisks (Fortress) have the same ability; with their faction it is only data.

### What we decided (6.5.16c)

- Stone Gaze is a spell entry `STONE_GAZE` in `game/data/spells.json` beside `DISEASE` and `AGE`: `special: true`, `level: 3`, `notOnWarMachines`, `lasting.effects` `petrified: [1, 1, 1, 1]`, `meleeDamageTakenPercent` and `rangedDamageTakenPercent` `[-50, ...]`, `castMessage` / `castMessageOne`. Description text in our own wording (the game's isn't in the sources): "Turns the creatures to stone: they can't move or strike back, and take half damage until attacked."
- The Medusas' `spellAfterAttack: { "spell": "STONE_GAZE", "chance": 20, "rounds": 3, "skill": 0 }`; shots never call `castAfterHit` (only the melee `strikeSequence` does, `game/heroes/battle-damage.js:233`), so melee only comes for free.
- `"STONE_GAZE"` joins `immuneToSpells` on both Troglodytes (`game/data/monsters.json:1643`, `:1660`).
- A spell that wears off when the stack is attacked: today that is `wakeUp` (`game/heroes/battle.js:513`), which knows only `blind`. It takes `petrified` off too.
- The strike back: a stack petrified before this attack is freed by the hit and strikes back at full strength; one petrified by this very hit doesn't strike back. So in `strikeSequence` (`game/heroes/battle-damage.js:243`) the struck stack loses an earlier petrification before the retaliation check, and the new one (the cast) blocks it.
- A damage spell frees a petrified stack too (decided by the user; the sources only speak of attacks). It does its full damage: the halving is for attacks (engine). Breath, the death cloud, the heads' and other also-hit strikes are attacks: half damage, and they free it (as they wake a blind stack now).
- Magic resistance: see the open question below.
- Refactor first, small: the places that ask `isBlind` to mean "can't act" (`actingStacks` `game/heroes/battle.js:511`, the next stack `:595`, the Harpies' return `:2000`, the AI `game/heroes/battle-ai.js:446`, `game/heroes/self-aimed-shots.js:21`) ask one `cannotAct(stack)` in `game/heroes/battle-stats.js`, blind or petrified. The blind-only rule (retaliation at 50%) stays on `isBlind`.
- A petrified Harpy doesn't return (6.5.16b decided so for any effect that stops it acting); the `cannotAct` check covers it.

### How it is built (6.5.16c)

- Data: `STONE_GAZE` in `game/data/spells.json` (beside `AGE`, `:1748`); `spellAfterAttack` on `MEDUSA` (`game/data/monsters.json:1732`) and `MEDUSA_QUEEN` (`:1750`); `immuneToSpells` on the Troglodytes.
- `game/heroes/battle-stats.js`: `isPetrified`, `cannotAct`; the damage taken already reads `meleeDamageTakenPercent` / `rangedDamageTakenPercent` (`:95`).
- `game/heroes/battle.js`: `wakeUp` (`:513`) also drops `petrified`; `hitStack` (`:1429`) and `describeCastAfterHit` (`:1435`) need no change; the `isBlind` call sites above become `cannotAct`.
- `game/heroes/battle-damage.js` `strikeSequence` (`:243`): free an earlier petrification before the retaliation check; a fresh one (`castsSpell`) means no retaliation. The saved attack fact already carries `castsSpell`, so no new fact; a reload replays the same.
- The view: the creature window lists Stone Gaze with its rounds as it lists Disease; the stack's picture greyed while petrified (a `petrified` class on the battle stack in `app/heroes/modules/battle-view.module.js`, beside the blind one if there is one, else new CSS).
- The demo map already has Medusas (`scenarios/scenario.json:202`) and Troglodytes.
- Tests: a new `tests/behavior/behavior.battle-stone-gaze.test.js`, built as `behavior.battle-disease.test.js` and `behavior.battle-blinding-attack.test.js`: a builder Medusa-like creature (`aCreatureDefinition().withSpellAfterAttack({ spell: 'STONE_GAZE', chance: 20, rounds: 3, skill: 0 })`), a builder Stone Gaze spell in the definitions, the roll set by `appConfig: { abilityRandom }`, fights from `battle-lasting-spells.fixtures.js`; creature window read with `readCreatureWindowStats` / `readCreatureWindowSpells` (`tests/behavior/creature-window.utils.js`). The immunity case goes in `tests/behavior/behavior.battle-spell-immunities.test.js` ("creatures immune to one spell"), the Harpy case in `behavior.battle-strike-and-return.test.js`.

### Planned scenarios (6.5.16c)

`tests/behavior/behavior.battle-stone-gaze.test.js`:

- the Medusas hit the Pikemen in melee with the roll under 20%: the log says "The Pikemen have been turned to stone!" after the damage line
- the same with one Pikeman left: "The Pikeman has been turned to stone!"
- the roll at 20%: no stone line, the Pikemen strike back
- the petrified Pikemen don't strike back at the Medusas' hit
- the creature window of the petrified Pikemen lists Stone Gaze
- the petrified Pikemen lose their turns: the next round passes them over
- the Medusas shoot the Pikemen with the roll under 20%: no stone line (shots never petrify)
- the Swordsmen attack the Medusas and are struck back with the roll under 20%: the Swordsmen are turned to stone
- the Medusas' hit kills the whole stack: no stone line
- the Swordsmen attack the petrified Pikemen: they take half the damage, are freed (Stone Gaze gone from the creature window) and strike back at full strength
- a shot at the petrified Pikemen does half the damage and frees them
- a Magic Arrow on the petrified Pikemen does its full damage and frees them
- after three rounds the Pikemen act again
- Cure on the petrified Pikemen frees them
- the petrified Pikemen after a reload: still petrified, still pass their turns
- the Medusas hit a war machine (First Aid Tent) with the roll under 20%: no stone line

`tests/behavior/behavior.battle-spell-immunities.test.js` ("creatures immune to one spell"):

- a creature immune to Stone Gaze (Troglodyte-like) is hit with the roll under 20%: not petrified, it strikes back

`tests/behavior/behavior.battle-strike-and-return.test.js`:

- the Harpies strike Medusas that turn them to stone with the strike back: they stay next to the Medusas

### Decided with the user (6.5.16c)

- Magic resistance: Disease and Age roll the target's resistance (decided in 6.5.13f, the sources silent). The engine counts Stone Gaze as neither helpful nor harmful, which its resistance skips, so Dwarves couldn't resist it; the wiki names only the Recanter's Cloak and Cursed Ground as stopping it. Decided: no resistance roll for Stone Gaze (a `resistible: false` on the spell).
- A Crusader-like creature (strikes twice) turned to stone by the Medusas' strike back: it doesn't strike its second time (decided; the sources say nothing).

### Left for later (6.5.16c)

- Built: the stack turned to stone looks grey on the battlefield (`battle-stack--petrified`). The immunity case went into `behavior.battle-stone-gaze.test.js`, as Stone Gaze is never cast by a hero. Resistance is skipped by `resistible: false` on the spell.

- The Basilisks (Fortress's creatures).
- The Recanter's Cloak (artifact) and Cursed Ground (battlefield terrain) stopping it.
- The computer doesn't weigh the petrify chance when it picks a target, nor see a petrified stack as one that won't strike back.
- Stone Gaze's own animation and sound (10.3, 10.4).

## The Scorpicores' Paralyzing Venom (6.5.16d)

Checked against the Heroes 3 wiki's raw page source ("Manticore and Scorpicore", which Paralyzing venom and Paralyze redirect to, with the RoE manual quoted there; `Translation_Data/GENRLTXT.TXT` for the log; `Translation_Data/SPTRAITS.TXT` for the name) and the reference engine (the Scorpicores' spell after the attack, chance 20; the Paralyze ability spell: level 4, cannot act and no retaliation until attacked or for its rounds, its attack cut by 75% until after its next attack sequence, harmful, not on war machines).

### The rules

- After a Scorpicore's hit (it has no shot; the strike back counts, as the Medusas'), a 20% chance to paralyze the struck stack for 3 rounds (wiki: "the remainder of the current combat round and the two combat rounds thereafter"; engine: chance 20). Manticores don't have it.
- A stack the hit kills isn't paralyzed.
- A paralyzed stack can't act: it loses its turns as a blind or petrified stack does.
- Unlike Stone Gaze it takes **full** damage (wiki: "Paralyzed creatures take full damage from attacks"; the manual's "take 50% damage" is copied from Petrification, the wiki says, and the engine has no damage reduction).
- Attacked while paralyzed: it is freed and strikes back at a quarter of its strength (wiki: "retaliate at only a quarter of their strength"; engine: attack reduced by 75%).
- It ends after 3 rounds, when attacked, or by Cure or Dispel (wiki).
- Who can't be paralyzed: war machines; Gold and Black Dragons (their level immunity, Paralyze being level 4: Gold Dragons immune to levels 1 to 4, Black to all; Green and Red Dragons, immune to 1 to 3, can be); Magic Elementals (not built) (wiki's Resist list, engine). Troglodytes can (their immunity is to Blind and Stone Gaze, 6.5.16a).
- The log, after the damage line: "The Pikemen are paralyzed and cannot move!" / "The Pikeman is paralyzed and cannot move!" (`core.genrltxt.564` / `563`).
- The name in the creature window: "Paralyze" (`SPTRAITS.TXT`).

### What we decided (6.5.16d)

- `PARALYZE` in `game/data/spells.json` beside `STONE_GAZE` (`:1770`): `special: true`, `level: 4`, `notOnWarMachines`, `lasting.effects` `paralyzed: [1, 1, 1, 1]`, `retaliationDamagePercent: [-75, -75, -75, -75]`, `castMessage` / `castMessageOne`. Description in our own wording (the game's isn't in the sources): "Paralyzes the creatures: they can't move or strike back until attacked, then strike back at a quarter of their strength."
- `SCORPICORE` (`game/data/monsters.json:1820`) gets `spellAfterAttack: { "spell": "PARALYZE", "chance": 20, "rounds": 3, "skill": 0 }` and "Paralyzing Venom." in its `abilityText`.
- `game/heroes/battle-stats.js`: `isParalyzed`; `cannotAct` (`:37`) adds it. `wakeUp` (`game/heroes/battle.js:513`) drops `paralyzed` too, so an attack, shot, breath or damage spell frees it, as it frees a blind or petrified stack.
- The quarter strike back comes free: the earlier paralysis stays on the stack until the sequence's `wakeUp`, so `getRetaliationDamagePercent` (`battle-stats.js:50`) reads its -75 as it reads Blind's -50.
- A stack paralyzed by this very hit doesn't strike back (engine: no retaliation; wiki silent), as one turned to stone. In `strikeSequence` (`game/heroes/battle-damage.js:253`) the `!isPetrified(first.struck)` check also asks whether this hit paralyzed it (`first.castsSpell` and `isParalyzed`), since an earlier paralysis stays on the stack for the quarter strike back. Blind from the hit itself keeps its weaker strike back.
- A Crusader-like creature paralyzed by the strike back doesn't strike its second time (as with Stone Gaze, line `:264`).
- The battlefield: no picture of its own for now (the stone look is Stone Gaze's); the creature window lists Paralyze with its rounds.
- The computer: a paralyzed stack is passed over by `cannotAct` in `game/heroes/battle-ai.js:446`; it doesn't weigh the paralyze chance.

### How it is built (6.5.16d)

- Data: `PARALYZE` in `game/data/spells.json`; `spellAfterAttack` and `abilityText` on `SCORPICORE`.
- Code: `game/heroes/battle-stats.js` (`isParalyzed`, `cannotAct`), `game/heroes/battle.js` (`wakeUp`), `game/heroes/battle-damage.js` (`strikeSequence`, fresh-cast check). No new fact: the attack fact already carries `castsSpell`, a reload replays it.
- Tests: a new `tests/behavior/behavior.battle-paralyzing-venom.test.js`, built as `behavior.battle-stone-gaze.test.js`: a builder Scorpicore-like creature ("Stingers", `aCreatureDefinition().withSpellAfterAttack({ spell: 'PARALYZE', chance: 20, rounds: 3, skill: 0 })`), a builder Paralyze spell in the definitions, the roll set by `appConfig: { abilityRandom }`, fights from `battle-lasting-spells.fixtures.js`; creature window read with `readCreatureWindowSpells` (`tests/behavior/creature-window.utils.js`).
- The demo map: check for a Scorpicore with `node scripts/demo-map.mjs`; add a stack near the hero if there is none, so the screenshots can show it.

### Planned scenarios (6.5.16d)

`tests/behavior/behavior.battle-paralyzing-venom.test.js`:

- the Stingers hit the Pikemen with the roll under 20%: the log says "The Pikemen are paralyzed and cannot move!" after the damage line
- the same with one Pikeman left: "The Pikeman is paralyzed and cannot move!"
- the roll at 20%: no paralysis line, the Pikemen strike back
- the Pikemen paralyzed by the hit don't strike back
- the creature window of the paralyzed Pikemen lists Paralyze
- the paralyzed Pikemen lose their turns for three rounds and take their turn in the fourth
- the Swordsmen attack the Stingers and are struck back with the roll under 20%: the Swordsmen are paralyzed
- the Stingers' hit kills the whole stack: no paralysis line
- the Stingers attack the paralyzed Pikemen again: full damage, freed (Paralyze gone from the creature window), and they strike back at a quarter of their damage
- a shot at the paralyzed Pikemen does full damage and frees them
- a Magic Arrow on the paralyzed Pikemen frees them
- Cure on the paralyzed Swordsmen frees them
- creatures immune to level 4 spells (Gold Dragon-like) hit with the roll under 20%: not paralyzed, they strike back
- a First Aid Tent hit with the roll under 20%: not paralyzed
- the paralyzed Pikemen after a reload: still lose their turn
- (depends on the open question) Resisters hit with the roll under 20% and resistance rolled: not paralyzed / still paralyzed

### Decided with the user (6.5.16d)

- Magic resistance (Dwarves): the engine counts Paralyze as harmful, so its resistance applies; the wiki's Resist list doesn't name Dwarves. Disease and Age roll it (6.5.13f), Stone Gaze doesn't (6.5.16c, which the engine counts as neither). Proposed: roll it, as the engine does.
- A stack paralyzed by the hit itself: no strike back (engine), as Stone Gaze; the wiki is silent.

### Left for later (6.5.16d)

- Built as planned, with both open questions decided as proposed: magic resistance rolls against Paralyze, and a stack paralyzed by the hit itself doesn't strike back. A Scorpicore stack is on the demo map at (41, 29).

- The Recanter's Cloak and Cursed Ground stopping it.
- The computer doesn't weigh the paralyze chance or see a paralyzed stack as one striking back weaker.
- Paralyze's own animation and sound (10.3, 10.4).

## Left for later

- Dungeon's town (Mana Vortex, Portal of Summoning, Academy of Battle Scholars, Mushroom Rings' +7 Troglodytes) and its heroes and map dwellings.
- The creature popup listing abilities; a stack's own morale (the Minotaurs') in the battle's popups.
- Cursed Ground (magical terrain, not built).
