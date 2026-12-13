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

## Left for later (6.5.22)

- 6.5.22b, c, d as above, each planned with its own sources check when it comes.
- The hover's damage estimate shows only the target's, as for the Cerberi.
- The Gnolls' Captain's Quarters growth: with Fortress's town.
