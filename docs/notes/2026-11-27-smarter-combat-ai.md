# Smarter combat AI (2026-11-27)

Roadmap 5.7b, "Smarter combat AI". Follows `docs/notes/2026-10-20-combat-ai.md` (the first, simple AI: the nearest stack) and `docs/notes/2026-10-20-wait-defend-auto-combat.md`. The same AI plays the monsters, auto combat and the battles computer heroes fight unseen (8.4.5), so every part changes all three.

## Parts

1. **5.7b.1 Targets by worth.** Among the stacks a stack can shoot or attack this turn, it picks the one whose losses are worth the most, less what it would lose to the retaliation. With none in reach it still walks toward the nearest.
2. **5.7b.2 Wait and Defend.** A stack that can't attack this turn waits, or stays back, rather than walk into an enemy's first strike; it defends when it has nothing better to do.
3. **5.7b.3 Positioning.** Walkers go for the enemy's shooters and stand where they block them, and a stack with nothing in reach walks toward the enemy worth the most rather than the nearest.
4. **5.7b.4 A computer hero casts damage spells**, the spell and the target whose losses are worth the most, once a round.
5. **5.7b.5 A computer hero casts its other spells**, in three parts:
   - **5.7b.5a Lasting spells**: the helpful ones on its own stacks and the harmful ones on the enemy's (Bless, Haste, Stone Skin, Curse, Slow, Weakness, ...), weighed by how they change the attacks each side can make.
   - **5.7b.5b Control spells**: Blind, Berserk, Hypnotize, Forgetfulness and Dispel.
   - **5.7b.5c Healing and raising**: Cure, Clone and Sacrifice. Resurrection, Animate Dead and the summoned elementals can't be cast by anyone yet; they come with those spells (5.8 later), weighed the same way.
6. **5.7b.6 A computer hero retreats** when the battle is lost; it never surrenders, and it accepts every surrender of the player's.
7. **5.7b.7 Spells on the adventure map side**, in two parts (left out in 8.4.3, 8.4.7b and 8.4.8 until computer heroes cast):
   - **5.7b.7a Learning spells**: a computer hero learns its town's Mage Guild spells, and buys a spell book there.
   - **5.7b.7b Weighing magic**: the Mage Guild as a building to build, the School of Magic's Power or Knowledge, spell points as a reward, and the hero's magic in its strength.

## The game's rules

The original game's combat AI is not documented: the wiki has no page on it, and the reference engine's forum posts on it can't be reached from here. The rules below follow (agreed) the reference engine's battle AI (its attack evaluation: the worth of the damage dealt less the worth of the damage taken back), checked in its source. We already weigh an arrow tower's or a Ballista's target the same way (`game/heroes/self-aimed-shots.js`, `docs/notes/2026-11-26-war-machines.md`).

## 5.7b.1 Targets by worth

- **Which targets.** A stack that can shoot weighs every enemy stack it can shoot. A stack that can't shoot weighs every enemy stack it can attack this turn, from every hex next to it in reach. The hex matters only to a stack with a breath: a Dragon attacks from where its breath also hits a second enemy stack when it can (agreed).
- **What an attack is worth.** The attack is planned as it would be made, twice: with every damage roll at its lowest and at its highest, no luck and no ability triggered by chance (Blinding, Curse, Death Blow); its worth is the average of the two (as the arrow towers average the lowest and highest damage). Each strike in it costs the stack struck its worth lost: the damage, at most all its health, at its creature's AI value per health point, plus the creatures it kills at their AI value (the arrow towers' rule). The attack is worth what the other side loses less what the attacker's side loses: the retaliation, a second strike's retaliation, a Fire Shield's burn, a Dragon's breath on a stack of its own side.
- **Picking.** The attack worth the most; on a tie, the nearer hex (fewest hexes to walk), then the earlier army slot, then the order of `getHexesNextTo` (as today). A shot has no retaliation, so a shooter's choice is only the worth it destroys.
- **An attack worth less than nothing is still made** in this part (agreed); 5.7b.2 adds waiting and defending instead.
- **None in reach.** The stack walks or flies toward the nearest enemy stack, as today.
- **Unchanged.** A berserk stack still attacks the nearest stack (the spell's rule). War machines keep their own aim (the Ballista, the arrow towers, the First Aid Tent, the Catapult).
- The plan stays a pure function of the battle state and the rolls passed in, so a reload replays it as now.
- Built in `game/heroes/battle-ai.js`: each attack is planned and resolved on a copy of the battle, and the stacks' losses compared. The worth of a loss is in `game/heroes/battle-worth.js`, shared with the arrow towers' aim.

## 5.7b.2 Wait and Defend

Checked in the reference engine's battle evaluator: a stack whose best attack isn't worth making, or that has nothing in reach and would only walk, waits the first time it is active in a round; once it has waited it walks toward its target, and with nowhere to go it defends. Its scoring of where to walk (how it stays out of the enemy's reach) is in a file we could not read, so "staying back" below is our own rule (agreed). A stack always waits once, even when it is the last to act in the round (agreed).

- **Attack.** A stack with an attack in reach worth more than nothing makes it, as now (a shooter shoots, as now).
- **Wait.** Otherwise, if it hasn't waited this round, it waits, so the enemy may come to it, or walk into its reach, first.
- **After waiting.** The attack in reach worth the most is made, even one worth less than nothing (agreed: defending instead left both sides defending for ever). With none, it walks toward the nearest enemy stack as now, but stops on the hex nearest that stack that no enemy stack can attack next turn, when there is one on its way (agreed); with no such hex it walks as today.
- **Defend.** A stack that has waited and has no attack in reach and no hex to move to defends (`defendStack`), instead of passing its turn.
- **Unchanged.** Berserk stacks, war machines, healers, spellcasters and the Pit Lords' summoning keep their own rules. Auto combat and unseen battles use the same plan.
- `planComputerTurn` returns `{ wait: true }` or `{ defend: true }`; the battle module saves them as the player's Wait and Defend facts (`fact.battle.stack.waited`, `fact.battle.stack.defended`).

## 5.7b.3 Positioning

Checked in the reference engine's battle AI: an attack is worth more by the enemy shooters it blocks (its attack evaluation's blocked-shooters term), and a stack with nothing in reach walks toward the enemy whose attack on arrival is worth the most, discounted when one of its own stacks is closer to that enemy or when the enemy is faster (its move toward unreachable enemies). A web search found nothing on the original game's AI beyond players' accounts. The reference engine has no rule for a shooter stepping away from an enemy next to it, nor for guarding its own shooters outside the Tactics phase: both are left out (agreed).

- **Blocking shooters.** A hand-to-hand attack from a hex next to an enemy shooter that could shoot (it has shots and no enemy next to it yet) is worth more by what the shooter loses: its worth (`worthOf`) times the share of its damage the melee penalty takes, half for an ordinary shooter, nothing for a shooter without the penalty. Every such shooter next to the hex counts, the target too. The stack attacked from a hex weighs the hex's blocking, so of two attacks worth the same, the one that blocks a shooter is made; and an attack that blocks a shooter can be worth making where it otherwise would wait (5.7b.2).
- **Whom to walk toward.** With no attack in reach, a stack weighs, for every enemy stack it can get next to in some turns, the attack it would make on arrival (as 5.7b.1, the blocking left out: the shooter may have moved by then), scaled down by the nearest distance one of its own stacks has to that enemy over its own, when that stack is nearer, and by its own speed over the enemy's, when the enemy is faster. It walks toward the one worth the most; on a tie the one reached in fewer turns, then the nearer, then as today. A slow stack therefore leaves an enemy its own faster stacks are already closing in on, and goes for a shooter that stands still before a fast walker that will come to it.
- The walk itself is unchanged: as far as its speed takes it, and after a wait staying out of reach (5.7b.2).
- **Unchanged.** Berserk stacks, war machines, healers, spellcasters, the Pit Lords' summoning and shooters that can shoot.
- Built in `game/heroes/battle-ai.js`: the shooters blocked are those that can shoot before the attack and can't after it, on the same copy of the battle the attack is weighed on; the attack on arrival is weighed with the stack standing at the end of its way, from the nearest hex next to each enemy stack.

## 5.7b.4 Damage spells

Checked in the reference engine's battle AI (its spell evaluation before each of its stacks acts) and its spell code; the original game's own rules aren't documented. The game's Auto-Combat Options have a Spells box (`core.genrltxt.396`, `399`, checked against the wiki's copy of the text table and the reference engine's options screen, where it is on by default).

- **Who casts.** A hero in battle that the computer plays: a computer hero attacking the player, defending against the player (on the map or in a town), or fighting unseen. Its spells are those it knows (a starting spell, the scenario's), from its spell points, with its Spell Power, schools and artifacts, as the player's casts.
- **When.** On the turn of any of its side's stacks, before the stack acts, if its side hasn't cast this round. The cast doesn't use the stack's turn: the stack then acts as 5.7b.1 to 5.7b.3 say.
- **Which spells.** The damage spells it can pay for: the bolts, Implosion, Chain Lightning, the area spells (Fire Ball, Frost Ring, Inferno, Meteor Shower), Death Ripple and Armageddon.
- **Which casts are weighed.** Every damage spell on every target the player could pick for it: each stack it may target, each hex for an area spell, the whole battlefield for Death Ripple and Armageddon.
- **What a cast is worth.** Each stack hit loses its worth (`worthOf`, as an attack's losses in 5.7b.1): the enemy's losses count for the cast, its own side's losses four times against it (agreed). No stack is taken to resist (Dwarves' chance, Magic Resistance); a stack immune to the spell takes nothing, as it would.
- **Picking.** The cast worth the most is made when it is worth more than nothing; on a tie the cheaper spell, then the order the hero knows its spells in, then the earlier target (army slot, hex). With none worth more than nothing, no spell is cast and the stack acts.
- **The cast itself** is the player's: resistance rolled, the same fact (`fact.battle.spell.cast`, with the computer hero's id), log line and animation, spell points spent.
- **Auto combat.** The player's hero casts the same way under Auto combat (the Spells box, on; agreed). The box itself, with the other Auto-Combat Options, waits for the System options screen.
- The plan stays a pure function of the battle and the hero, so a reload replays it.
- Built in `game/heroes/battle-ai-spells.js` (`planHeroCast`), which weighs each cast on a copy of the battle with `castDamageSpell`; a hero's targets and cast detail, shared with the player's casts, are in `game/heroes/hero-casts.js`. The battle module asks for a cast before a computer-played stack's turn and casts it as the player's.

Left out (agreed): the reference engine skips a cast when its stacks would win before the enemy acts again; here a spell worth casting is always cast.

## 5.7b.5a Lasting spells

Checked in the reference engine's battle AI (`attemptCastingSpell` and its scoring of spell effects): every spell it can cast is cast on a copy of the battle, on every target the player could pick, and the cast is worth the change it makes to what the stacks can do next, plus the health it takes or gives (an own stack's loss four times against it, as 5.7b.4). Its worth of what a stack can do comes from a model of each creature's combat value with its bonuses that we don't have; the rule below is our own, built on 5.7b.1's attack worth (agreed needed). The original game's AI isn't documented.

- **Which spells.** The lasting spells the hero knows and can pay for: on its own stacks Bless, Bloodlust, Precision, Stone Skin, Prayer, Haste, Shield, Air Shield, Fire Shield, Counterstrike, Slayer, Frenzy, Fortune; on the enemy's Curse, Weakness, Disrupting Ray, Slow, Misfortune. Each on every stack the player could pick for it, or on all at once at Expert (`castsOnAllStacks`). They are weighed together with the damage spells of 5.7b.4, once a round, before a stack of the side acts.
- **What a cast is worth.** The spell is put on its stacks on a copy of the battle (`castLastingSpell`, no stack taken to resist). For every living stack, its *threat* is the worth of its best attack (5.7b.1: what the other side loses less what its own side loses, the average of the lowest and highest rolls, nothing by chance); with no attack in reach this turn, the attack it would make on arrival at the enemy worth the most, divided by the turns it takes to get there (5.7b.3's arrival, without the share an ally nearer has). The cast is worth the sum of its own stacks' threat gained and the enemy's threat lost, after against before. So a Haste that brings a stack within reach, a Shield that makes the enemy's walkers' attacks worth less, or a Slow that leaves an enemy stack out of reach all count.
- **Already on.** A spell the stack already has changes nothing, so it is worth nothing and not cast again (the reference engine also skips a spell with two or more rounds left).
- **Picking.** As 5.7b.4: the cast worth the most among the damage and lasting casts, when worth more than nothing; on a tie the cheaper spell, then the order the hero knows its spells in, then the earlier target.
- **The cast itself** is the player's: the same fact (`fact.battle.spell.cast` with its effects and rounds, `castSpellOn` in `app/heroes/modules/battle.module.js:1275`), log line, spell points spent, the stack's resistance and immunities rolled as for the player.
- **Auto combat.** The player's hero casts lasting spells too under Auto combat.
- **Unchanged.** War machines, berserk stacks, the creatures' own casts (`game/heroes/battle-spellcasters.js`).

- **Decided.** The caster's own stacks caught by Berserk count once, as the threat rule (not 4 times as own losses do for damage spells). No rule against attacking a stack just blinded. Berserk is weighed only on hexes whose area holds a stack.
- **Scenarios** (`behavior.battle-ai-spells.test.js`, "control spells"): Blind on the worthiest stack; nothing more while it is still blind; Forgetfulness on the Archers, not the Pikemen; hypnotized Pikemen attack the hero's other stack; Berserk on two enemy stacks side by side, one attacks the other; Berserk not aimed where it takes in the Swordsmen; Dispel takes Slow off the Swordsmen; Advanced Dispel takes Bloodlust off the Pikemen; Blind chosen over a Bolt that kills little.

- Not covered by a test: a computer hero walking into its town during its turn and learning there. It learns by the same command, sent each time the hero stands in its own town before a move, but no test map yet makes the computer choose to walk into its own town.

### Where it is built

- `game/heroes/battle-ai-spells.js:69` `castsOfSpell` takes only `spell.damage`; it gains the lasting spells, each weighed by a new `worthOfLastingCast` with `heroCastDetail` (`game/heroes/hero-casts.js:122`) and `castLastingSpell` (`game/heroes/battle.js:1652`).
- A stack's threat comes from `game/heroes/battle-ai.js`: `findAttackWorthMost` (`:102`) and `weighArrival` (`:171`) are exported through one `threatOf(battle, stack)`; nothing of their own plans changes.
- `app/heroes/modules/battle.module.js:1258` `castForTurnSide` already casts any aim `planHeroCast` returns.
- Speed: up to (stacks × spells) copies, each weighing every stack's best attack. If Auto combat gets slow in tests, weigh only the stacks whose threat the spell can change (those it lands on, and the enemy stacks that could attack them).
- Tests: `tests/behavior/behavior.battle-ai-spells.test.js` (its `aFight`, `aBlueCaster`, `castsBy`; lasting spells built with `aSpellDefinition().withLasting(...)` in `tests/behavior/builders.js`), helpers from `tests/behavior/battle.utils.js`.
- In progress elsewhere: 4.8.14 (the Orbs) changes spell damage in `game/heroes/battle-spells.js`/`spell-book.js`; this part reads them only.

### Decided

- The threat rule is our own (agreed).
- Luck counts as its average (agreed): a stack's attack is weighed with its damage times one plus its luck chance (luck / 24, at most 3 / 24 under the hero's luck rules), so Fortune and Misfortune change the threat. Morale is left out, so Mirth and Sorrow are worth nothing and not cast in this part.
- Frenzy and Counterstrike are weighed by the same threat rule (agreed).

## 5.7b.5b Control spells

Checked in the reference engine's battle AI (`attemptCastingSpell`): it has no rule of its own for a control spell. Every spell it can cast is cast on a copy of the battle and weighed like the others, by what the stacks can then do over the next turns and its model of each creature's worth with its bonuses (a blind stack doesn't act, a hypnotized one fights for the caster, a berserk one attacks the nearest stack). The original game's AI isn't documented (the wiki has no page on it). So the rule below is 5.7b.5a's threat rule carried over to the control spells (our own, as 5.7b.5a's).

- **Which spells.** Blind, Forgetfulness and Hypnotize on the enemy's stacks, Berserk on a hex (either side's stacks in its area), Dispel on the stacks its level allows (own at Basic, either side's at Advanced, every stack at Expert). Each on every target the player could pick for it (Hypnotize's health limit, Forgetfulness's shooters only, Berserk's hexes with a stack it can go on, no undead for the mind spells), and weighed together with the damage and lasting spells, once a round, before a stack of the side acts.
- **What a cast is worth.** As 5.7b.5a: the spell is put on its stacks on a copy of the battle (`castLastingSpell`, or `castRemovingSpell` for Dispel, no stack taken to resist), and the cast is worth its own stacks' threat gained and the enemy's lost, after against before. For that, a stack's threat (`threatOf`) learns the control spells:
  - a **blind** stack has no threat (it doesn't act); the stacks attacking it weigh its weaker retaliation, as the attack is resolved with Blind on;
  - a **berserk** stack's threat is the attack it will make, on the nearest stack of either side (its own rule, not the worthiest), weighed as what the side it fights for loses against what the other side loses, so a berserk enemy stack hitting its own side counts for the caster, and one of the caster's own stacks berserked counts against it;
  - a **hypnotized** stack counts on the side it fights for (`fightsFor`), so its threat moves from the enemy's sum to the caster's;
  - a **forgetful** shooter's shots are weighed at their halved damage, and one that can't shoot is weighed as a walker.
- **Dispel** is worth the threat its removal changes: taking the enemy's harmful spells off its own stacks (Slow, Weakness, Blind, ...) is worth casting, taking its own helpful ones off nothing or less. A stack with no spell on it changes nothing.
- **A clone's loss is worth nothing to its own side** when a stack's attack is weighed (the enemy still counts killing it): it vanishes at the first hit or when the battle ends. Without this a clone never attacks (the retaliation kills it) and the enemy's threat on it outweighs what it does.
- **Clone is weighed with the enemy's threat as if the new clone weren't there**: the enemy's attack on it would count the whole stack killed, though it takes away only the clone's own threat.
- **A clone fights for its caster's side** (fixed while building this part): it used to be put on the attacking side whoever cast it, so a defending hero's clone attacked its own stack.
- **Picking, the cast itself, Auto combat**: as 5.7b.4 and 5.7b.5a (the cast the player's, "The %s cannot see!" for Blind, Auto combat casts them for the player's hero).
- **Unchanged.** Frenzy is already weighed (5.7b.5a). The stacks' own turns: a stack still attacks a blind stack when that attack is worth the most, waking it.

- Not covered by a test: a computer hero walking into its town during its turn and learning there. It learns by the same command, sent each time the hero stands in its own town before a move, but no test map yet makes the computer choose to walk into its own town.

### Where it is built

- `game/heroes/battle-ai-spells.js:51` `WEIGHED_EFFECTS` gains `blind`, `retaliationDamagePercent`, `shotDamagePercent`, `berserk` and `hypnotized`; `castsOfSpell` (`:112`) takes `removesSpells` too, and `weighCast` (`:93`) weighs a Dispel with `castRemovingSpell` (`game/heroes/battle.js:1815`) by the same threat change as `worthOfLastingCast` (`:81`).
- `game/heroes/battle-ai.js:434` `threatOf`: nothing for a blind stack (`isBlind`, `game/heroes/battle-stats.js:33`); for a berserk one the attack `planNearestAttackOrMove` (`:399`) would make, weighed with `worthOfOutcome` (`:74`), or its arrival at the nearest stack.
- `areEnemies` and `weighLosses` (`battle-ai.js:59`) already go by `fightsFor`, so a hypnotized stack's threat counts for the caster with no change; check it.
- Berserk is an area spell (every hex is an aim, `aimsOf`, `:18`): weigh only hexes whose area holds a stack (`chooseHeroSpellTargets` returns `noOne` for the rest).
- Tests: `tests/behavior/behavior.battle-ai-spells.test.js`, a new `describe` for the control spells; the spells built with `aSpellDefinition()` and their `lasting` / `removesSpells` as in `game/data/spells.json` (`BLIND`, `BERSERK`, `HYPNOTIZE`, `FORGETFULNESS`, `DISPEL`). The player's casts that the Dispel scenarios need come from `tests/behavior/battle.utils.js`.
- In progress elsewhere: 4.8.15 (spell scrolls) changes the spell book and artifacts, 6.5.10 (Tower's heroes) the hero and dwelling data; this part touches neither.

## 5.7b.5c Healing and raising

Checked in the reference engine's battle AI (`attemptCastingSpell`, its loop over each unit's health before and after a cast, and its list of the casts it considers): every cast is made on a copy of the battle and is worth what the stacks can then do, plus the health it changed:

- health an own stack gains counts for the cast at the worth of that health (once), health an own stack loses counts four times against it, as 5.7b.4's own losses;
- health gained by an own stack that is a clone or was summoned counts nothing ("it leaves when the battle ends"), so healing a clone or the clone's own health is worth nothing; a clone is worth only what it can do;
- a spell aimed at two things at once (Sacrifice: the stack raised and the one destroyed; also Teleport) is never considered: its AI casts only spells with one aim.

The original game's AI isn't documented (the wiki has no page on it). The rule below is 5.7b.5a's threat rule with the health part added (our own, as the parts before).

- **Which spells.** Cure (on each hurt own stack, or every own stack at Expert), Clone (each own stack it can copy, the clone standing where the player's clone would, `findCloneHex`) and Sacrifice (every pair of a stack to raise and an own stack to destroy that the player could pick). Weighed together with the damage, lasting and control spells, once a round, before a stack of the side acts.
- **What a cast is worth.** The spell is cast on a copy of the battle, with no stack taken to resist, and is worth:
  - the threat its own side gains and the enemy loses (5.7b.5a's `threatOf`, after against before): a clone adds its own threat, creatures raised by Sacrifice add theirs;
  - plus the worth of the health its own stacks gain (`worthOfLoss` of that health and the creatures it brings back), not counting a clone's;
  - less the worth its own stacks lose (the stack Sacrifice destroys), counted once: Sacrifice is a straight trade of the stack destroyed against the health raised (decided; the reference AI never casts Sacrifice, we let it).
- **Cure** only heals the top creature here (removing harmful spells waits, roadmap 4.8.4.4), so it is worth the health of that creature, little; a damage spell that kills more is cast instead.
- **A clone's loss is worth nothing to its own side** when a stack's attack is weighed (the enemy still counts killing it): it vanishes at the first hit or when the battle ends. Without this a clone never attacks (the retaliation kills it) and the enemy's threat on it outweighs what it does.
- **Clone is weighed with the enemy's threat as if the new clone weren't there**: the enemy's attack on it would count the whole stack killed, though it takes away only the clone's own threat.
- **A clone fights for its caster's side** (fixed while building this part): it used to be put on the attacking side whoever cast it, so a defending hero's clone attacked its own stack.
- **Picking, the cast itself, Auto combat**: as 5.7b.4 and 5.7b.5a. The cast is the player's (`fact.battle.spell.cast`, its log line, "1 Swordsman rises from the dead!" for Sacrifice, the clone placed by `findCloneHex`), and the player's hero under Auto combat casts them too.
- Resurrection, Animate Dead and the four Summon Elemental spells: no one casts them yet (5.8 later, `docs/ROADMAP.md` "The four Summon Elemental spells, Resurrection and Animate Dead"). With them, Resurrection and Animate Dead are weighed as Sacrifice's raising (health gained plus threat), the elementals as a clone (threat only, their health counts nothing).

- Not covered by a test: a computer hero walking into its town during its turn and learning there. It learns by the same command, sent each time the hero stands in its own town before a move, but no test map yet makes the computer choose to walk into its own town.

### Where it is built

- `game/heroes/battle-ai-spells.js:112` `castsOfSpell` takes `spell.heals`, `spell.clones` and `spell.sacrifices` too.
- `aimsOf` (`:18`): for Sacrifice, a `{ targetId, sacrificedId }` for each pair `sacrificeTargetIds` (`game/heroes/battle-sacrifice.js:35`) and `canBeSacrificed` (`:26`) allow; `chooseHeroSpellTargets` (`game/heroes/hero-casts.js`) already checks the pair. `planHeroCast` returns `sacrificedId` with the aim, which `castSpell` (`app/heroes/modules/battle.module.js`, around `:1240`) already takes.
- `weighCast` (`:93`): Cure through `castHealingSpell` (`game/heroes/battle.js:1911`), Clone through `cloneStack` (`:1796`) with `findCloneHex` (`:1810`; no hex, no cast), Sacrifice through `sacrificeStack` (`:1853`), each with `heroCastDetail` (`hero-casts.js:121`) for the healing and rounds. A new `worthOfHealthChange(before, after, side)` beside `worthLost` (`:28`): own gains once (clones left out, `cloneOf`), the stack Sacrifice destroys once; added to the threat change of `worthOfLastingCast`.
- `threatOf` (`game/heroes/battle-ai.js:434`) already counts every living stack, so a new clone and raised creatures are weighed with no change; check a clone's threat (it acts like its original).
- Speed: Sacrifice weighs up to (own stacks)² copies; fine for seven slots.
- Tests: `tests/behavior/behavior.battle-ai-spells.test.js`, a new `describe('healing and raising')`; Cure, Clone and Sacrifice built with `aSpellDefinition()` `.withHeals(...)`, `.withClones(...)`, `.withSacrifices(...)` as in `tests/behavior/battle-lasting-spells.fixtures.js:166`, `:325`, `:334`. The player's own casts of these are tested in `behavior.battle-cure.test.js`, `behavior.battle-clone.test.js`, `behavior.battle-sacrifice.test.js`; not repeated here.
- In progress elsewhere: 6.5.13d (the Liches' death cloud) changes `game/heroes/battle.js` (shooting) and `monsters.json`; this part reads `battle.js` only.

## 5.7b.6 Retreat

### The rules

Checked against the wiki's Combat page (raw source, "AI Retreat" and "Surrender") and the reference engine's battle AI (its check before each of its stacks acts, its retreat decision and its fighting strength of a side).

- **A computer hero retreats; it never surrenders.** The wiki: "Same applies for enemy AI heroes, which however never surrender"; the engine's AI only ever retreats.
- **When it is asked.** The engine asks before each of its stacks acts, after the hero's chance to cast (a cast lets the stack act instead). The wiki: "if the AI thinks the player is going to lose after the current move".
- **When it retreats** (the engine only; the wiki says only "based on its estimation of state of the battle, and value of the hero"): its side's strength is under 5000 and under a tenth of the enemy side's. These are the engine's numbers for Normal difficulty; Easy is 2000 and a tenth, Hard and above 10000 and three tenths.
- **A side's strength** (the engine): the worth of each living stack, times the hero's magic, `sqrt((1 + 0.05 × Knowledge × points / max points) × (1 + 0.05 × Power × points / max points))`, counted only when the hero has a spell book with a battle spell in it (1 otherwise). A side with no hero (monsters) has no magic factor.
- **It never retreats** (the wiki and the engine agree): when its player has no town with a Tavern (the town being besieged doesn't count), or when the scenario is won by beating this hero.
- **Difficulty** (the wiki only): never on Easy, "only 50% chance to consider retreating" on medium (Normal). The engine has no such roll. Our games are always Normal. Open question.
- **The player's surrender.** The wiki: "The enemy may refuse a surrender" (not in Horn of the Abyss), with no rule for when; the engine never refuses. 8.4.6b agreed the computer always accepts; this part keeps that.
- **Not built here:** the engine also retreats from a stalemate (30 rounds of its stacks defending, or without enemy losses); our own stalemate rule (`endStalemate`) already ends those battles. The wiki's "AI will always retreat from failed siege" (attacker, town with a Fort, drawbridge up, no breach, no flyers, shooters or catapult, every defender inside the walls) waits.

### What we decided (built)

- No 50% roll on Normal: we follow the engine, which has none, and its thresholds (5000 and a tenth).

- A stack's worth is its creature's AI value times its count (`worthOf`, `game/heroes/battle-worth.js`), as 5.7b.1 weighs. The engine's newer combat value also takes in the hero's Attack and Defense; we leave them out.
- Clones and summoned creatures count, as they fight (the engine counts every living stack).
- Monsters, a garrison with no hero, and a hero defending a town never retreat (`canLeave`, `app/heroes/modules/battle.module.js:294`). The player's hero under Auto combat doesn't either (the wiki's prompt offering the player a retreat is left for later).
- What happens after is what already happens when a hero leaves a battle: the retreating hero leaves the map for its player's tavern with its artifacts and one creature (8.1.10b, 8.4.6b), the winner gets the experience for the creatures it killed only (no 500), and the results window shows the player Victorious with "A glorious victory!" and "For valor in combat, … receives N experience". Unseen battles (8.4.5: a computer hero against monsters or another computer hero) retreat the same way, with no window; the monsters keep what is left.

- Not covered by a test: a computer hero walking into its town during its turn and learning there. It learns by the same command, sent each time the hero stands in its own town before a move, but no test map yet makes the computer choose to walk into its own town.

### Where it is built

- A new `game/heroes/battle-retreat.js`: `sideStrength(battle, side, hero, definitions)` and `shouldRetreat(...)`, the two thresholds as named constants. Whether the player may retreat at all (a town with a Tavern other than the besieged one, `tavernCountOf`-like over `builtIn`, `game/heroes/state/towns.js:243`; the `defeatHero` goal, `victoryConditionOf`, `game/heroes/state/scenario-goal.js`) is worked out in the module from `state`.
- `app/heroes/modules/battle.module.js` `continueBattle` (`:815`): when the active stack is the computer's (`!isPlayers(stack)`) on a side with a hero who may leave, and `castForTurnSide()` didn't cast, ask `shouldRetreat` before `playComputerTurn` (`:678`). A retreat emits `APP_FACT_BATTLE_FINISHED` with `{ outcome: BATTLE_OUTCOME_RETREATED, side }`, the computer's side, as `finishAs` (`:761`) does for the player; `finishBattle` (`:768`) closes it at once when unseen. `closeResults` (`:750`) then takes the existing paths: `defenderLeft` (`:607`) for a defender, `loseBattle` (`:592`) for an attacker. Check that `describeBattleResults` (`game/heroes/battle-results.js`) shows the player Victorious when the computer attacker retreats while the player defends, and the player's experience (`defendingHeroExperience`, `game/heroes/enemy-hero-battle.js:10`).
- No new fact or event: the retreat is the saved `fact.battle.finished`, so a reload shows the results window again.
- Tests: `tests/behavior/behavior.enemy-hero-battle.test.js` (red attacks blue) and `tests/behavior/behavior.computer-attacks.test.js` (blue attacks red; its `aWhitemoon` gives a town with a Tavern), a new `describe('blue retreating')` in each; `tests/behavior/behavior.computer-battles.test.js` for an unseen battle. Helpers already there: `waitForBattleResults`, `readBattleResultsSide`, `readBattleResultsMessage` (`tests/behavior/battle.utils.js:413`).
- In progress elsewhere: 6.5.13e changes `game/heroes/battle.js`, `battle-damage.js` and the battle view; 6.5.14a is Necropolis's town. This part touches none of them.

## 5.7b.7a Learning spells

### The rules

- A hero with a spell book learns a guild's spells on walking into the town, when a guild level is built while it is there, and when hired there (`docs/notes/2026-10-31-mage-guild.md`); nothing in the rules is the player's alone. Today a computer hero learns nothing: `fact.town.visited` is `viewingPlayerOnly` (`app/heroes/interaction-outcomes.js:406`), so the Mage Guild module never hears of its visit. Hiring and building already teach it (`app/heroes/modules/mage-guild.module.js:243-252`).
- **Buying the book** (reference engine's AI, checked in its source, `AIGateway` town visit): a hero without a spell book in a town with Mage Guild level 1 buys one when the player's free gold (beyond what it keeps back) is at least 500, then learns the spells at once. The engine buys only for its main hero; we have no hero roles, so every computer hero buys one (agreed). The original game's AI is not documented.

### What we decided

- A computer hero standing in its own town on its turn (walked in, or there when its turn's moves are played, as recruiting is, `recruitWhereHeroStands`, `app/heroes/modules/computer-players.module.js:162`) learns the guild's spells. The book is bought after recruiting, from what is left beyond what blue keeps for a building (`spendableOf`, `:110`), so the army comes first.
- Learning and buying save the same facts as the player's (`fact.hero.spells.learned`, `fact.resources.spent`, `fact.hero.spellBook.bought`); nothing opens on the player's screen.
- What the player sees: the computer hero casting the guild's spell in a battle against them, and blue's gold 500 lower in the Thieves' Guild.

- Not covered by a test: a computer hero walking into its town during its turn and learning there. It learns by the same command, sent each time the hero stands in its own town before a move, but no test map yet makes the computer choose to walk into its own town.

### Where it is built

- `computer-players.module.js` emits a new `command.mageGuild.learnRequested` `{ heroId, entityId }` next to its recruit commands (`recruitInTown`, `:126`); `mage-guild.module.js` handles it: buys the book when asked and affordable (`SPELL_BOOK_COST`), then `rollAndTeach` (`:122`). The amount it may spend travels on the command (`treasury`), as the module doesn't know what is kept back.
- Tests: `tests/behavior/behavior.computer-attacks.test.js` (blue's hero casting, `:343`, `startBlueAttack`, `readCombatMessages`); give blue a town with `MAGE_GUILD_1` near the fight and spells definitions with one level-1 damage spell, so the roll is known.
- In progress elsewhere: 6.5.13f (battle abilities) and 6.5.14a (Necropolis's town, PR #303: buildings and town data). This part touches neither.

## 5.7b.7b Weighing magic

A computer hero now casts in battle (5.7b.4 to 5.7b.5c) and learns its town's spells (5.7b.7a), but the adventure map side still weighs a hero as if it had no magic: its strength counts only Attack and Defense, the School of Magic is never a target, a Magic Well's or Magic Spring's spell points are worth nothing, and a Mage Guild is worth nothing to build (left out in 8.4.3, 8.4.7b and 8.4.8, `docs/notes/2026-11-15-ai-decision-making.md`).

### The rules

The original game's AI is not documented (the wiki has no page on it), so these are our rules, checked against the reference engine's AI source:

- **A hero's strength** (checked in its hero code, the hero strength its AI uses for every hero, its own and the enemy's): fighting strength × magic strength, times the army's total AI value. Fighting strength is today's √((1 + 0.05 × Attack) × (1 + 0.05 × Defense)). Magic strength is 1 for a hero with no spell book, or with no combat spell in it; otherwise √((1 + 0.05 × Knowledge × sp / max) × (1 + 0.05 × Spell Power × sp / max)), where sp is the hero's spell points and max its maximum. So a hero with no spell points left is as strong as one without magic.
- **The Mage Guild to build** (its building evaluation): each guild level is worth a little of its own (a skill reward of 2 × its level), and a guild level no other town of the player has yet is worth the army cost of each of the player's heroes whose Spell Power and Knowledge add up to more than their Attack and Defense and whose maximum spell points are above 30.
- **Spell points as a reward** (its stay-in-town reward, the one place it weighs spell points): its adventure-spell strength × 10000 × (1 − √(sp / max)). Its adventure-spell strength scores only the adventure spells, which our computer heroes don't cast.
- **A choice of rewards** (its object visits): it takes the last option, whatever it is (the School of Magic's Knowledge, the Arena's Defense). We already take the lower of Attack and Defense instead (8.4.7b, agreed).

### What we decide (proposed)

- **Strength.** `heroStrength` (`game/heroes/computer-strength.js:12`) is multiplied by the magic strength above, for every hero weighed: a computer hero's own (monsters, guards, heroes, towns it attacks, `computer-heroes.js:58`, `:85`, `:119`, `:151`, `:253`, `:268`) and the player's heroes it fears or attacks (`computer-threats.js:11`). A combat spell is a known spell (`knownSpells`, `game/heroes/spell-book.js:37`) of `kind: "combat"`; spell points from `getHeroSpellPoints` (`game/heroes/spell-points.js:19`). The magic strength uses the hero's Spell Power and Knowledge with artifacts, as Attack and Defense do (`getHeroPrimarySkills`).
- **Spell points as a reward** (Magic Well, Magic Spring): worth what the hero's strength gains, its army's AI value × fighting strength × (magic strength with the points − without), at the AI value's 1 for 1 gold as everywhere in 8.4.8. Our own rule: the reference engine's adventure-spell weighing doesn't fit, as our computer heroes cast only in battle. A hero with full points, no book or no combat spell gains nothing, so the Well is not a target for it.
- **A choice of Spell Power or Knowledge** (the School of Magic): a hero with a spell book and a combat spell weighs it as it weighs Attack or Defense: of every primary skill on offer that it can use (Attack and Defense always; Spell Power and Knowledge only with a book and a combat spell), the lowest, ties to the earlier option. A hero with no book or no combat spell still leaves the School of Magic alone. `computerChoiceAt` (`game/heroes/computer-choices.js:7`), used by the visit (`app/heroes/modules/visitable-objects.module.js:208`) and the weighing (`computer-worth.js:127`, `computer-heroes.js:133`).
- **The Mage Guild to build**: a guild level no other town of its owner has is worth, on top of the town's worth (`townDevelopmentWorth`, `computer-worth.js:175`), the army AI value of each of the owner's heroes whose Spell Power and Knowledge add up to more than their Attack and Defense and whose maximum spell points are above 30 (the reference engine's rule, with AI value for army cost, as 8.4.8 counts armies). The reference engine's 2 × level skill reward has no gold scale here and is left out. `buildingGoal` (`game/heroes/computer-towns.js:37`, called from `goalsOf`, `:86`) gains the owner's heroes and the guild levels its other towns have, through `context`.

### Where it is built

- `game/heroes/computer-strength.js`: `magicStrength(hero, definitions)` beside `heroStrength`; `heroStrength` = army × fighting × magic.
- `game/heroes/computer-worth.js:98` `REWARD_WORTH` gains `spellPoints` (the reward's `spellPoints`, `game/heroes/visitable-objects/rewards.js:97`).
- `game/heroes/computer-choices.js:7` `computerChoiceAt` takes Spell Power and Knowledge for a hero that can use them.
- `game/heroes/computer-towns.js:37` `buildingGoal` and `app/heroes/modules/computer-players.module.js` (which builds the town's `context`) pass the owner's magic heroes and its other towns' guild levels.
- Tests: `tests/behavior/behavior.computer-battles.test.js` or `behavior.computer-weighing.test.js` (strength against monsters), `behavior.computer-threats.test.js` (the player's hero's magic), `behavior.computer-objects.test.js:457` (the School of Magic test changes, Magic Well), `behavior.computer-towns.test.js` (the Mage Guild). Spells built with `aSpellDefinition()` in `tests/behavior/builders.js`.
- In progress elsewhere: 6.5.14a (Necropolis's town, PR #303: towns, monsters and spells data, a new Skeleton Transformer module) and 7.12.1 (Campfire and Lean-To: pickups, `bonus-objects.json`). This part touches neither file; it reads `bonus-objects.json` only.

### Scenarios (proposed)

`behavior.computer-battles.test.js` (or `computer-weighing`), strength against a monster:
- blue's hero with a spell book, Magic Arrow and full spell points attacks a monster it outmatches only with its magic;
- the same hero with no spell points left leaves the monster alone;
- the same hero with a spell book holding only an adventure spell leaves it alone.

`behavior.computer-threats.test.js`:
- blue's hero leaves alone the player's hero whose spell book and spell points make it stronger, which it would attack without them.

`behavior.computer-objects.test.js`:
- blue's hero with a spell book and a combat spell pays 1000 gold at a School of Magic and gains the lower of Spell Power and Knowledge;
- blue's hero with no combat spell still leaves a School of Magic alone (the existing test, renamed);
- blue's hero with spent spell points and a combat spell goes to a Magic Well before a nearer small pile;
- blue's hero with full spell points walks past the Magic Well to the pile.

`behavior.computer-towns.test.js`:
- blue's town builds its Mage Guild before its Town Hall when blue has a hero whose Spell Power and Knowledge outweigh its Attack and Defense, with more than 30 spell points;
- blue's town builds its Town Hall when blue's hero is a fighter;
- blue's second town doesn't build a Mage Guild for that hero when blue's first town has one.

### Open questions

- Spell points as a reward: our rule (the strength gained) instead of the reference engine's adventure-spell rule.
- The School of Magic choice: the lowest primary skill the hero can use, or always Spell Power / Knowledge for a magic hero.
- The Mage Guild: a guild level counts a magic hero's whole army, every level the same (the reference engine), or only the first level.

## Left for later

- Stacks guarding their own shooters, perhaps with computer heroes using Tactics. A shooter stepping away from an enemy next to it is left out: no source has it.
- Pacing (10.3): a computer hero's cast is shown at once and its stack moves before the spell's animation ends; the computer's actions should wait for the one before to finish, with a short pause between them.
- The Auto-Combat Options (Creatures, Spells, Catapult, Ballista, First Aid Tent) on the System options screen.
- Mirth and Sorrow: morale is not weighed yet, so they are never cast.
- With 5.7b.6: the computer refusing a surrender (no source says when); the wiki's retreat from a failed siege; the prompt offering the player's hero under Auto combat a retreat; the Easy and Hard thresholds, once difficulty can be chosen.
- Cure removing harmful spells (roadmap 4.8.4.4, "Cure removing harmful spells"): now that computer heroes put harmful spells on the player's stacks it can be built, and the computer's Cure would then also be worth the threat those spells took away.
- A stack far from any stack it could attack well has no threat (its arrival is worth nothing against a stronger stack), so a control spell on it is worth nothing either. A stack's threat over more than its next move is for a later part.
- Lasting spells, control spells included, are weighed as if they lasted; how many rounds they last isn't weighed yet.
- Spells the reference engine's AI doesn't cast either or that only matter against an enemy hero's spells: Teleport, Force Field, Fire Wall, Quicksand, Land Mine, Remove Obstacle, Earthquake, Anti-Magic, Magic Mirror and the Protections.
