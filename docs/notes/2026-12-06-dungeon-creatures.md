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

## Left for later

- Strike and return, Stone Gaze, Paralyzing Venom: 6.5.16b to 6.5.16d.
- Dungeon's town (Mana Vortex, Portal of Summoning, Academy of Battle Scholars, Mushroom Rings' +7 Troglodytes) and its heroes and map dwellings.
- The creature popup listing abilities; a stack's own morale (the Minotaurs') in the battle's popups.
- Cursed Ground (magical terrain, not built).
