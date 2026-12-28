# Fortress's creatures (6.5.22)

The first of Fortress's three parts (`docs/notes/2026-11-24-town-factions.md` holds the plan for every faction: creatures, then town, then heroes and map dwellings). It touches no town, building, hero or spell data: only `monsters.json`, the battle's rules for who a strike hits, and the demo map's monsters. Stronghold's Escape Tunnel (6.5.20b, `app/heroes/modules/battle.module.js`) and town picture (6.5.20d) are in progress elsewhere; neither touches these files.

In four parts:

- **6.5.22a The creatures and the Hydras' attack**: the fourteen creatures with the abilities the battle already reads (the Lizardmen shoot, the Serpent Flies, Dragon Flies and Wyverns fly, the Basilisks' Stone Gaze as the Medusas', the Hydras block retaliation, are kings and turn into Bone Dragons at a Skeleton Transformer), and one new rule: the Hydras attacking all adjacent enemies.
- **6.5.22b The Serpent Flies dispelling** the target's beneficial spells after their attack, and the Dragon Flies also casting Weakness.
- **6.5.22c The Mighty Gorgons' Death Stare**.
- **6.5.22d The Wyvern Monarchs' poison**.

Until its part, a creature fights without that ability. Recruiting them comes with Fortress's town (the Gnolls' +6 from the Captain's Quarters with it) and its map dwellings.

## The creatures (6.5.22a)

Checked against the wiki's raw page source (`Template:Creature/<name>` for each, the page "Hydra and Chaos Hydra" with the RoE manual quoted there) and the reference engine's Fortress creature data (`config/creatures/fortress.json`: levels, upgrades, double-wide and abilities). The engine's data holds no stats, so they come from the wiki, as the other factions' did. Where the wiki gives a Horn of the Abyss AI value beside the original's, the original's is used: Lizardman 126 (not 151), Lizard Warrior 156 (not 209). The ability texts are the game's (`Translation_Data/CRTRAITS.TXT`).

| Creature | Tier | Att | Def | Damage | HP | Speed | Growth | Cost | AI value | Abilities |
|---|---|---|---|---|---|---|---|---|---|---|
| Gnoll | 1 | 3 | 5 | 2–3 | 6 | 4 | 12 | 50 | 56 | none |
| Gnoll Marauder | 1 | 4 | 6 | 2–3 | 6 | 5 | 12 | 70 | 90 | none |
| Lizardman | 2 | 5 | 6 | 2–3 | 14 | 4 | 9 | 110 | 126 | shoots, 12 shots |
| Lizard Warrior | 2 | 6 | 8 | 2–5 | 15 | 5 | 9 | 140 | 156 | shoots, 24 shots |
| Serpent Fly | 3 | 7 | 9 | 2–5 | 20 | 9 | 8 | 220 | 268 | flies, dispels (6.5.22b) |
| Dragon Fly | 3 | 8 | 10 | 2–5 | 20 | 13 | 8 | 240 | 312 | flies, dispels and Weakness (6.5.22b) |
| Basilisk | 4 | 11 | 11 | 6–10 | 35 | 5 | 4 | 325 | 552 | double-wide, Stone Gaze 20% |
| Greater Basilisk | 4 | 12 | 12 | 6–10 | 40 | 7 | 4 | 400 | 714 | double-wide, Stone Gaze 20% |
| Gorgon | 5 | 10 | 14 | 12–16 | 70 | 5 | 3 | 525 | 890 | double-wide |
| Mighty Gorgon | 5 | 11 | 16 | 12–16 | 70 | 6 | 3 | 600 | 1028 | double-wide, Death Stare (6.5.22c) |
| Wyvern | 6 | 14 | 14 | 14–18 | 70 | 7 | 2 | 800 | 1350 | flies, double-wide |
| Wyvern Monarch | 6 | 14 | 14 | 18–22 | 70 | 11 | 2 | 1100 | 1518 | flies, double-wide, poison (6.5.22d) |
| Hydra | 7 | 16 | 18 | 25–45 | 175 | 5 | 1 | 2200 | 4120 | double-wide, attacks all adjacent enemies, no enemy retaliation |
| Chaos Hydra | 7 | 18 | 20 | 25–45 | 250 | 7 | 1 | 3500 + 1 sulfur | 5931 | as the Hydra |

- Each basic creature gets `upgradesTo` its upgrade (both sources agree on the pairs).
- The Lizardmen have the melee penalty (no `noMeleePenalty`; neither source says otherwise).
- The Basilisks' Stone Gaze: the engine's `SPELL_AFTER_ATTACK` stoneGaze at 20%, the Medusas' numbers; data only, `spellAfterAttack` as on `MEDUSA` (`game/data/monsters.json:1748`). Already tested in the Medusas' tests.
- The Hydras: `noRetaliation` (the engine's `BLOCKS_RETALIATION`), `king: 1` (the engine's `KING` 0, as the Behemoths), `skeletonTransformsTo: "BONE_DRAGON"` (both sources: "can be transformed into Bone Dragons at a Skeleton Transformer"), all read already.
- Texts (`CRTRAITS.TXT`): Serpent Fly "Dispels beneficial spells.", Dragon Fly "Dispels beneficial spells.  Weakens enemies.", Basilisks "Petrifying attack.", Mighty Gorgon "Death stare.", Wyvern Monarch "Poisonous.", Hydras "Attacks all adjacent enemies.  Enemies cannot retaliate." The rest have none. The text goes in now, as the Thunderbirds' did before their part.

### The Hydras attacking all adjacent enemies

- RoE manual (wiki): "When they attack, they attack all adjacent enemy troops. This attack is so overwhelming no counterstrike is possible." The engine: `ATTACKS_ALL_ADJACENT`.
- **Who is hit**: the target and every enemy stack on any hex next to either of the Hydras' two hexes. Friendly stacks next to them are not (the ability names enemies; the engine picks enemies only). A double-wide stack touching them on both halves is hit once (the engine never hits a stack twice), as the Cerberi's heads.
- **Their strike back too**: the wiki's tactics, "each time they attack or counterattack, they damage all enemy troops around them"; the engine runs the same attack for a strike back. So a stack that attacks Hydras, and every other enemy next to them, are hit.
- **No strike back from anyone**: the target doesn't (blocks retaliation), and the stacks also hit never do (as the Cerberi's).
- **Fire Shield**: "If a Hydra attacks multiple creatures with a Fire Shield, they get the damage from all Fire Shields" (wiki). Each stack also hit stands next to the Hydras, so each burns them, as the Cerberi's heads.
- Everything else as the Cerberi's heads (`docs/notes/2026-11-24-town-factions.md`, 6.5.8c): each stack its own roll, luck doubles only the target's damage, the hit still lands on the others when it kills the target, being hit wakes a blinded stack, the log says the whole damage once and counts all the creatures that perish ("The Hydras do 300 damage.", "12 creatures perish."), the saved strike lists `alsoHits`, and the computer attacks from where the most stacks are hit.

## What we decided (6.5.22a)

- New: `attacksAllAdjacent: true` on `HYDRA` and `CHAOS_HYDRA`, carried by `createStack` (`game/heroes/battle.js:227`, beside `threeHeads`), read in `alsoHitTargetFinder` (`game/heroes/battle.js:1293`) as a third source of stacks also hit, all `nextToStriker: true`. Everything after the finder (rolls, log, Fire Shield, saving, reload, the computer's weighing) is the Cerberi's code, already tested; the new tests check who is hit.

## How it is built (6.5.22a)

- `game/data/monsters.json`: the fourteen entries with `faction: "FORTRESS"` after `ANCIENT_BEHEMOTH` (`:2165`), before `PEASANT` (`:2189`).
- `game/heroes/battle-three-heads.js`: beside `findStacksBeside`, a `findStacksAdjacent(stacks, striker, struck)`: living enemy stacks other than the target with a hex next to any of the striker's hexes (`getHexNeighbours`, `getOccupiedHexes`, `areEnemies`). The file may be renamed to `battle-also-hit.js` if both live there.
- `game/heroes/battle.js:1300` (`beside`): the adjacent finder when `striker.attacksAllAdjacent`.
- `scenarios/scenario.json`: Gnolls, Lizardmen, Serpent Flies, Basilisks, Gorgons, Wyverns and Hydras as map monsters near the Stronghold ones (`:213`; `node scripts/demo-map.mjs` for free tiles).
- Tests: a new `tests/behavior/behavior.battle-attacks-all-adjacent.test.js`, built as `tests/behavior/behavior.battle-three-heads.test.js` (its builder creature, fights and helpers): a builder creature with `withAttacksAllAdjacent(true)` and `noRetaliation`, `startBattle`, `attackBattleHexFrom`, `reloadBattle`, `readCombatMessages` (`tests/behavior/battle.utils.js`).
- `docs/ROADMAP.md`: 6.5.22 with its four parts, below 6.5.21.

## Planned scenarios (6.5.22a)

`tests/behavior/behavior.battle-attacks-all-adjacent.test.js`:

- given the Biters attack the Plodders with enemy stacks on hexes next to the Biters away from the target (behind them, above and below), then all those stacks lose creatures
- given an enemy stack stands two hexes away from the Biters, then it loses no creatures
- given a stack of the Biters' own side stands next to them, then it loses no creatures
- given a two-hex enemy stack touches the Biters with both halves, then it takes the hit once
- given a two-hex Biters stack, then the enemies next to its back half are hit too
- given the Biters attack, then neither the target nor the others strike back
- given the Hitters attack the Biters and are struck back, then the other enemy stacks next to the Biters lose creatures too
- given the Biters' hit kills the whole target, then the other stacks next to them still lose creatures
- given the Biters hit several stacks, when the page reloads, then all show the same counts

## Built (6.5.22a)

- `findStacksAdjacent` in `game/heroes/battle-three-heads.js`, picked in `alsoHitTargetFinder` (`game/heroes/battle.js`) when the striker `attacksAllAdjacent`. A two-hex Hydra standing as the attacker hits enemies next to its back half too, and a two-hex attacker may strike with its back half.
- The demo map holds Gnolls, Lizardmen, Serpent Flies, Basilisks, Gorgons, Wyverns and a Hydra east of the Tower town (`node scripts/demo-map.mjs 46,36`).

## The flies' dispelling and Weakness (6.5.22b)

Checked against the wiki's raw page source ("Serpent Fly and Dragon Fly", quoting the SoD manual) and the reference engine (`config/creatures/fortress.json`, its `dispelHelpful` spell in `config/spells/ability.json`, and its after-attack casting in the server's battle code).

- **When**: after every melee hit of either fly, also when they strike back (the engine casts after each attack, a strike back included, as the Medusas' Stone Gaze here). Chance 100% for both (engine: `SPELL_AFTER_ATTACK` val 100; wiki: "every time they attack"). Nothing when the hit kills the whole target. The flies don't shoot, so no ranged case.
- **Dispelling**: removes every helpful spell from the target (the engine's dispel with `dispelPositive` only; wiki: "they can only dispel beneficial magic"), and only from the target, not from the stacks also hit. No stack is immune and it can't be resisted (wiki: "No creatures are immune to it and it can not be resisted in any way"; engine: `ignoreImmunity`). So it also takes Anti-Magic off (wiki: "thus enabling them to dispel Anti-Magic"). Harmful spells (Slow, Curse, binding, Weakness) stay; so does a spell that can't be removed. The clone isn't a spell put on a stack in the engine; it stays.
- **Before the strike back**: the cast comes right after the hit, so a Blessed or Bloodlusted target strikes back without it (engine order: cast after the attack, then the strike back).
- **Dragon Flies' Weakness**: cast on the target after the hit, for 3 rounds (wiki). Being a normal spell, it goes through immunity (a stack immune to level 2 spells, or Anti-Magic'd before the dispel takes it off) and magic resistance (the engine checks `canBeCastAt` and the spell's resistance; the wiki says only the dispel can't be resisted). The engine casts Weakness first, then the dispel (spells after an attack go in spell order, Weakness 61 before 78); as the dispel never takes off a harmful spell, the order changes nothing, except that a target with Anti-Magic stays protected from the Weakness of the hit that takes the Anti-Magic off.
- **Log**: no line for either (the engine's ability caster writes no cast line, and neither spell has a line of its own, unlike Stone Gaze or Blind). The target flashes with the Weakness hit effect, as other spells after an attack do; the dispel flashes the target with Dispel's spell-hit effect (our call, approved: we don't have the engine's own animation, so the Dispel spell's flash stands in).

## What we decided (6.5.22b)

- `dispelsHelpfulAfterAttack: true` on `SERPENT_FLY` and `DRAGON_FLY`, carried by `createStack` (`game/heroes/battle.js:227`), applied in `castAfterHit` (`game/heroes/battle.js:1347`) before the spell's roll, so the struck stack passed to the strike back is already without its helpful spells. Being certain, it needs no saved roll: `strikeStack` (`:1562`) takes the helpful spells off the target again when the facts are replayed, from the attacker's ability, after the hit (target still alive).
- `spellAfterAttack: { "spell": "WEAKNESS", "chance": 100, "rounds": 3, "skill": 2 }` on `DRAGON_FLY` (advanced, −6 Attack, as the wiki says; the engine's level 0 would be −3; approved): data only, the code already rolls, resists and saves it (`castsSpell`).

## How it is built (6.5.22b)

- `game/data/monsters.json:2272` (`SERPENT_FLY`), `:2295` (`DRAGON_FLY`).
- `game/heroes/battle.js`: `createStack` (`:227`), `castAfterHit` (`:1347`), `strikeStack` (`:1562`); a `removeHelpfulSpellsFrom` beside `removeSpellsFrom` (`:1728`), filtering out `helpful` spells (`removable: false` stays).
- Tests: a new `tests/behavior/behavior.battle-dispelling-attack.test.js`, built as `tests/behavior/behavior.battle-stone-gaze.test.js` and `behavior.battle-blinding-attack.test.js`: builder creatures (`aCreatureDefinition().withDispelsHelpfulAfterAttack(true)`, `.withSpellAfterAttack(...)`), the hero's casts from `tests/behavior/battle-lasting-spells.fixtures.js` (`aCaster`, `aFight`, `PIKEMEN_CLOSE_BY`, `attackPikemenAfter`), `startBattle`, `castSpellAt`, `attackBattleHexFrom`, `readBattleStacks`, `reloadBattle`, the creature window for the spells on a stack (`tests/behavior/battle.utils.js`).

## Planned scenarios (6.5.22b)

`tests/behavior/behavior.battle-dispelling-attack.test.js`:

- given the Pikemen are Blessed and Hasted when the Dispellers hit them then neither spell is on them any more
- given the Pikemen are Slowed and Blessed when the Dispellers hit them then Slow stays on them and Bless is gone
- given the Pikemen have Anti-Magic when the Dispellers hit them then Anti-Magic is gone
- given the Pikemen are Bloodlusted when the Dispellers attack them then the Pikemen strike back without Bloodlust's bonus
- given the Swordsmen are Blessed when they attack the Dispellers and are struck back then Bless is gone from the Swordsmen
- given the Dispellers' hit kills the whole stack then nothing more happens (no error, the log has only the damage line)
- given the Dispellers hit a stack immune to spells then its helpful spells are gone all the same
- given the Dispellers hit Resisters then resistance doesn't stop the dispelling
- given the Dispellers took Bless off the Pikemen when the page reloads then Bless is still gone
- given the Weakeners hit the Pikemen then the Pikemen have Weakness for three rounds and their Attack is lower by the spell's amount
- given the Weakeners hit Resisters when the resistance roll succeeds then they get no Weakness
- given the Weakeners hit a stack immune to level 2 spells then it gets no Weakness
- given the Weakeners hit the Pikemen then the log has no line for the Weakness after the damage line
- given the Weakeners weakened the Pikemen when the page reloads then the Pikemen still have Weakness

## Built (6.5.22b)

- `dispelsHelpfulAfterAttack` on both flies, read in `castAfterHit` (`game/heroes/battle.js`) after the spell after an attack, so Weakness is rolled against the stack as it was hit and the strike back sees the dispelled stack; `strikeStack` takes the helpful spells off again on replay and shows a Dispel flash over the target. A spell with `removable: false` stays.
- The Dragon Flies' Weakness is data: `spellAfterAttack` at skill 2 (−6 Attack), 100%, 3 rounds.
- The struck-back test gives the Swordsmen good morale every time, so they act again before the Dispellers' next attack and the spells can be read in between.

## The Mighty Gorgons' Death Stare (6.5.22c)

Checked against the wiki's raw page source ("Gorgon and Mighty Gorgon", its "Special Ability: Death Stare" section and the RoE manual quoted there; the texts in `Translation_Data/GENRLTXT.TXT`) and the reference engine (`config/creatures/fortress.json`: `deathStare`, val 10, melee; its death stare battle event script; the `deathStare` spell in `config/spells/ability.json` and its damage script's log lines).

- **When**: after the Mighty Gorgons' melee hit, and after their strike back (wiki: "after the Mighty Gorgons attack or retaliate"; the engine runs it after every attack, a strike back included). Not when the hit already killed the whole target, nor when the Gorgons are dead by then (engine). They don't shoot. Only the target, never a stack also hit.
- **How many die**: each Mighty Gorgon in the stack rolls 10%; the creatures killed are the successes, capped at a tenth of the stack rounded up (1–10 Gorgons kill at most 1, 11–20 at most 2). Wiki and engine agree (binomial, cap `ceil(count × 10 / 100)`).
- **Which creatures**: the wiki says the top creature (the wounded one) dies and the new top creature has full health ("Death Stare will always kill the topmost unit(s)"). The engine instead deals `killed × the creature's health` as damage, which leaves the next creature wounded when the top one was. We follow the wiki's rule.
- **Who is immune**: only living stacks (wiki: "living units", immune Golems, Gargoyles, Elementals, War Machines; engine: not non-living, undead, mechanical, siege weapon or Gargoyle). Here: `undead`, `nonLiving` and war machines. Not stopped by magic resistance, spell immunity or Anti-Magic (the engine's spell is level 0 and neither helpful nor harmful; the wiki lists no other immunity).
- **Before the strike back**: the creatures die right after the hit, so fewer strike back (engine: after-attack effects, then the strike back). A stack it wipes out doesn't strike back.
- **Log** (`core.genrltxt.118`, `.119`), after the damage line: "One %s dies under the terrible gaze of the %s." (one creature, singular name) or "%d %s die under the terrible gaze of the %s." (several, plural), the second `%s` the Gorgons' stack name: "One Pikeman dies under the terrible gaze of the Mighty Gorgons."
- **Flash**: an effect of its own over the target, as the death blow's (the engine plays the spell's own animation; we have none; our call).

## What we decided (6.5.22c)

- `deathStareChance: 10` on `MIGHTY_GORGON` (`game/data/monsters.json:2395`), carried by `createStack` (`game/heroes/battle.js:236`, beside `deathBlowChance`).
- Rolled in `strikeSequence`'s `strike` (`game/heroes/battle-damage.js`) right after the hit and before `castAfterHit`, on the struck stack while it and the striker are alive and it is living: one `abilityRandom` draw per Gorgon. The count is saved on the strike as `deathStare`, so a reload replays it without rolling, and taken off the struck stack there, before the strike back is decided (`:260`).
- `strikeStack` (`game/heroes/battle.js:1573`) applies the saved count after the hit (count down, top creature at full health), adds the flash and the log line after the damage line.
- The computer's weighing of the stare: with the smarter combat AI (5.7b). The hover's damage estimate leaves it out.

## How it is built (6.5.22c)

- `game/heroes/battle-damage.js`: a `rollDeathStare` beside `rollsChance` (`:111`), used in `strike` (`:228`).
- `game/heroes/battle.js`: `createStack` (`:236`), `strikeStack` (`:1573`), a `describeDeathStare` beside `describeDeathBlow` (`:1463`), `strikeEffects` (`:1454`).
- `app/heroes/modules/battle-view.module.js:89`: a `deathStare` effect kind beside `deathBlow`.
- Tests: a new `tests/behavior/behavior.battle-death-stare.test.js`, built as `behavior.battle-death-blow.test.js`: a builder creature with a new `.withDeathStareChance(10)` (`tests/behavior/builders.js`), `appConfig.abilityRandom` to fix the rolls, `startBattle`, `attackBattleHexFrom`, `readBattleStacks`, `readCombatMessages`, `readBattleEffects`, `reloadBattle` (`tests/behavior/battle.utils.js`), the fights in `tests/behavior/battle-lasting-spells.fixtures.js`.

### Adding an ability that acts after a hit

Refactored with this part, so a new one (the Wyvern Monarchs' poison, 6.5.22d) is an entry in two lists rather than edits across `strike` and `strikeStack`:

- Its creature's numbers go into `strikeTraitsOf` (`game/heroes/battle.js`), which copies the strike abilities onto the battle stack.
- If it rolls, a roller in `AFTER_HIT_ROLLS` (`game/heroes/battle-damage.js`) takes the striker, the struck stack and `abilityRandom`, and returns the struck stack after it and what to save on the strike, or null.
- In `AFTER_HIT` (`game/heroes/battle.js`), an entry takes the saved strike and the struck stack, and returns `change` (the stack after it), its `effects` and its log `messages`, or null. The order of the list is the order of the log lines.
- A new flash is an entry in `PLAIN_EFFECTS` (`app/heroes/modules/battle-view.module.js`) and its CSS in `game/ui/battle.css`.

## Scenarios (6.5.22c)

`tests/behavior/behavior.battle-death-stare.test.js`, against test "Victims" (no strike back against them, so their own turn doesn't bring a second stare). Built as planned, except: the war machine and Anti-Magic cases are not tested on their own (war machines go through the same living check as the undead; the stare never looks at spells, shown by a target with full magic resistance).

- given 10 Starers whose rolls all succeed attack the Pikemen, then one Pikeman more dies than the damage kills, and the log says "One Pikeman dies under the terrible gaze of the Starers."
- given 11 Starers whose rolls all succeed, then two more die and the log says "2 Pikemen die under the terrible gaze of the Starers."
- given 25 Starers whose rolls succeed for only 2 of them, then two more die (below the cap of 3)
- given the Starers' rolls all fail, then only the damage kills and the log has no gaze line
- given the hit leaves the top Pikeman wounded and the stare kills one, then the Pikemen's top creature has full health
- given the stare kills creatures, then fewer Pikemen strike back (the strike back's damage)
- given the stare kills the last Pikemen the hit left, then nobody strikes back
- given the Swordsmen attack the Starers, when the Starers strike back, then the stare kills a Swordsman too
- given the Starers attack undead, non-living creatures or a war machine, then the stare kills none
- given the target resists spells or has Anti-Magic, then the stare kills all the same
- given the stare kills a Pikeman, then a death stare flash shows over the Pikemen
- given the stare killed a Pikeman, when the page reloads, then the Pikemen's count and the log line are the same

## The Wyvern Monarchs' poison (6.5.22d)

Checked against the wiki's raw page source ("Wyvern and Wyvern Monarch" with the RoE manual quoted there, "Poisonous", "Cure", "Dispel"; the log texts in `Translation_Data/GENRLTXT.TXT`, the name in `Translation_Data/SPTRAITS.TXT`) and the reference engine (`config/creatures/fortress.json`: `SPELL_AFTER_ATTACK` poison, val 30; the `poison` ability spell in `config/spells/ability.json`; the poison's growth at a stack's turn in the server's battle flow).

- **When**: after the Wyvern Monarchs' melee hit, and after their strike back (wiki: "after they have attacked or retaliated"; the engine casts after every attack). Chance 30% (both). Not when the hit killed the whole target, nor when the Monarchs are dead by then (engine). Only the target.
- **Before the strike back** (wiki: "after the attack and before the stack has chance to retaliate"; engine order the same).
- **Who is immune**: living stacks only: not undead, non-living (Golems, Gargoyles, Elementals) or war machines (both).
- **What it does**: every creature's health is lowered by 10% of the creature's own health at once, the top creature losing the same (wiki: "10% of previous maximum health is reduced, and the amount of health left is reduced by the same amount"; engine: −10% at the cast). Then 10% more at each of the next rounds, for three rounds in all: −30% (wiki: "10% for every combat round for three rounds ... after three rounds ... lost 30%"; engine: −10% more at each of the stack's turns while poisoned, at most −30, once a round, not again after waiting).
- **Removed only by Cure** (RoE manual: "Poisoning can only be removed by the cure spell"; wiki's Cure and Dispel pages list it as untouched by Dispel). So neither Dispel, Anti-Magic nor the flies' dispel take it off.
- **Log**, after the damage line: "The Pikemen writhe in pain as the poison courses through their veins." / "The Pikeman writhes in pain as the poison courses through its veins." (`core.genrltxt.562` / `561`, the engine's poison log lines). No line when it grows (the engine writes none; the wiki says nothing).
- **Name**: "Poison" (`SPTRAITS.TXT`). Its description in the creature window is our own wording ("Lowers the health of every creature by 10% each round."), nobody's text being found.

Where the sources disagree (open questions, below):

- **After the three rounds**: the wiki says the health stays lowered for the rest of the battle ("After three rounds, the creature is no longer poisoned, but the maximum health remains decreased"), and a stack poisoned again loses more, at most 50% in all. The engine gives the health back when the poison ends and never goes past 30%.
- **Poisoned again while poisoned**: the wiki: "There is no change even if it takes a poisonous effect again" (no new 10% at once); the engine restarts the effect. Proposed: no new loss, the rounds start over (as Age).
- **With Age**: the wiki says the two multiply ("the creature stack's health could potentially be quartered"); our Age adds percentages (`settleHealth`, `game/heroes/battle.js:1788`), as the engine does. Proposed: multiply, as the wiki.
- **Spell immunity and magic resistance**: the engine gives the poison level 1, so creatures immune to level 1 spells (Green and Gold Dragons, Black Dragons) are spared, and the cast goes through resistance like any spell after an attack; the wiki's immune list names only the not-living ones and says nothing on resistance. Proposed: as Disease and Age, the spell's level (1) counts and resistance is rolled.

## What we decided (6.5.22d)

Proposed, pending the open questions:

- A spell entry `POISON` in `game/data/spells.json` beside `AGE` (`:2139`): `special: true`, `level: 1`, `livingOnly`, `notOnWarMachines`, its log lines as `castMessage` / `castMessageOne`, `lasting.effects.healthPercent` −10, and a new `lasting.curedOnly: true` (kept by Dispel, Anti-Magic and the flies' dispel, taken off by Cure). The Wyvern Monarchs' `spellAfterAttack: { "spell": "POISON", "chance": 30, "rounds": 3, "skill": 0 }` (`game/data/monsters.json:2438`): rolled, resisted, saved and replayed by the code the Knights' curse and Age use.
- Growth: a new `lasting.growsEachRound: { "healthPercent": -10 }`, applied in `countDownSpells` (`game/heroes/battle.js:711`) to a spell still on the stack, so −10 at the hit, −20 and −30 at the next two round starts, then it ends. It grows at the round's start rather than at the stack's turn (the engine): the same three steps, and it needs no turn hook.
- If the wiki is followed: as the poison ends, what it took stays as the stack's lasting health loss (`poisonedPercent`, at most −50 with later poisonings), read by `settleHealth`; Cure while poisoned gives all of it back.

## How it is built (6.5.22d)

- `game/data/spells.json`, `game/data/monsters.json` as above.
- `game/heroes/battle.js`: `castAfterAttack` (`:1356`) carries `curedOnly` and `growsEachRound` onto the stack's spell; `putSpellOn` (`:1757`) keeps the effects and resets the rounds for a stack already poisoned; `countDownSpells` (`:711`) grows it; `removeSpellsFrom` / `removeHelpfulSpellsFrom` / `removeHarmfulSpellsFrom` (`:1818`-`:1836`) and `isEndedBy` (`:1752`, Anti-Magic) keep a `curedOnly` spell, Cure takes it; `settleHealth` (`:1788`) multiplies the health changes if agreed.
- The creature window shows "Health 70 (63)" and Poison in its spells with no change (`withStackValue`, `game/heroes/creature-window.js:108`).
- Tests: a new `tests/behavior/behavior.battle-poison.test.js`, built as `tests/behavior/behavior.battle-aging.test.js`: a builder Poison spell (`aSpellDefinition().withLasting({ ..., curedOnly: true, growsEachRound: ... })`), a builder creature `withSpellAfterAttack({ spell: 'POISON', chance: 30, rounds: 3, skill: 0 })`, the roll set by `appConfig: { abilityRandom }`, the fixtures of `tests/behavior/battle-lasting-spells.fixtures.js` (`aCaster` with Cure, Dispel, Anti-Magic), `attackBattleHexFrom`, `castSpellAt`, `playOnToNextRound`, `readCombatMessages`, `reloadBattle` (`tests/behavior/battle.utils.js`), `readCreatureWindowStats`, `readCreatureWindowSpells` (`tests/behavior/creature-window.utils.js`).
- `scenarios/scenario.json:221`: the Wyverns map monster becomes Wyvern Monarchs, so the player can be poisoned by their strike back in the real app.

## Planned scenarios (6.5.22d)

`tests/behavior/behavior.battle-poison.test.js`, against Pikemen with health 10 (Health read from the creature window):

- given the Poisoners hit the Pikemen when the roll is under 30% then the log says "The Pikemen writhe in pain as the poison courses through their veins." after the damage line
- given one Pikeman is hit when the roll is under 30% then the log says "The Pikeman writhes in pain as the poison courses through its veins."
- given the roll is 30% then the log has no poison line and Health is unchanged
- given the Pikemen are poisoned then their creature window shows Poison and Health 10 (9), and the top creature lost 1
- given the Pikemen were poisoned when the next round starts then Health is 10 (8), and the round after 10 (7)
- given the Pikemen were poisoned when the fourth round starts then Poison is gone from the creature window (and Health stays 10 (7), or is back to 10, by the answer)
- given the poisoned Pikemen strike back then they strike back with the lowered health (a hit kills by it)
- given the Swordsmen attack the Poisoners and are struck back with the roll under 30% then the Swordsmen are poisoned
- given the Poisoners hit undead or non-living creatures when the roll is under 30% then nothing is poisoned
- given the Poisoners' hit kills the whole stack then there is no poison line
- given the Swordsmen are poisoned when the hero casts Cure then Poison is gone and their health is back
- given the Swordsmen are poisoned when the hero casts Dispel or Anti-Magic on them then Poison stays
- given the Pikemen are poisoned again while poisoned then they lose no more at once and the rounds start over
- given the Pikemen were poisoned when the page reloads then Poison and the lowered Health are the same
- if the wiki is followed: given the Pikemen are poisoned again after the first poison ended then Health goes down 10% more, never below half
- if multiplied: given the Pikemen are aged and poisoned then Health is 10 → 5 → 5 × 0.9

## Built (6.5.22d)

- Approved answers: the lost health stays after the poison ends (`lingeringHealthPercent` on the stack, at most −50 with later poisonings); poisoned again while poisoned loses nothing at once and the rounds start over; Age and Poison multiply in `settleHealth`; the spell's level 1 and magic resistance count; it grows at each round's start.
- `POISON` in `game/data/spells.json` (`curedOnly`, `growsEachRound: { healthPercent: -10, until: -30 }`), the Wyvern Monarchs' `spellAfterAttack`. A `curedOnly` spell is kept by Dispel, Anti-Magic and the flies' dispel (`removable: false`); Cure takes it and the lingering loss off.
- The tests read the immediate loss while a slow stand-by stack of the hero's has its turn; the Swordsmen's cases are read once the next round started (−20%).
- The demo map's Wyverns are Wyvern Monarchs.

## Left for later (6.5.22d)

- The computer weighing the poison when picking a target: with the smarter combat AI (5.7b).
- The poison's own picture over the stack and its sound (10.4): the spell-hit flash stands in, as for Age.
- Resurrecting a poisoned stack by its lowered health: with Resurrection, if not already so through `health`.

## Left for later (6.5.22)

- The Mighty Gorgons' stare under Berserk kills their own side's creatures as any berserk attack hits them; nothing of its own.
- The hover's damage estimate shows only the target's, as for the Cerberi.
- The Gnolls' Captain's Quarters growth: with Fortress's town.
- The flies' spells blocked on Cursed Ground and by Magic Plains' level: with the special battlefields (5.3).
- The computer weighing the flies' dispel when picking a target: with the smarter combat AI's weighing (5.7b).
