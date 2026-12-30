# Battle spells as data (2026-12-30)

Roadmap 9.8, work order 69. Each way a battle spell works (damage, Teleport, Clone, ...) gets one place that says how it is cast, saved and replayed, so the missing spells (5.8.1 to 5.8.9) can be added without touching the battle module. Nothing the player sees changes.

In two parts: 9.8.1 is built, 9.8.2 is planned below.

## No game rules involved

Nothing here was looked up: every spell keeps the rules it has. Those are in `2026-11-01-casting-in-battle.md`, `2026-11-01-lasting-spells.md`, `2026-11-04-area-damage.md`, `2026-11-04-control-spells.md`, `2026-11-05-teleport-clone-sacrifice.md`, `2026-11-21-siege-combat.md` (Earthquake) and `2026-11-27-smarter-combat-ai.md`.

## What was there before 9.8.1

A spell in `game/data/spells.json` already names its effect by the field it has: `damage`, `lasting`, `removesSpells`, `heals`, `teleports`, `clones`, `sacrifices` or `earthquake`. No built spell has two. The code asks for these fields one by one, in these places:

| Question | Where |
|---|---|
| Can it be cast in battle | `canCastInBattle`, `game/heroes/battle-spells.js:22` |
| Whose stacks it goes on | `spellTargetSide`, `battle-spells.js:34`; `castRuleOf`, `:11`; `spellTargeting`, `:72` |
| Does it go on all stacks at once | `castsOnAllStacks`, `game/heroes/spell-book.js:93` |
| Can a stack resist it | `isResistible`, `game/heroes/spell-resistance.js:6` |
| Which stacks it hits when aimed | `chooseHeroSpellTargets`, `game/heroes/hero-casts.js:77` |
| What the saved fact holds | `heroCastDetail`, `hero-casts.js:160`; `castDetail`, `:127` |
| Where a teleported stack or a clone goes | `spellDestination`, `app/heroes/modules/battle.module.js:1401` |
| Earthquake's own cast, beside `castSpell` | `castEarthquake`, `battle.module.js:1422`; `requestCast`, `:1449` |
| What the fact does to the battle | `castSpellOn`, `battle.module.js:1506`, and the `wallHits` branch in the fact's handler, `:1740` |
| How the player aims it, once or twice | `app/heroes/modules/battle-view.module.js:487-615` and `castPickedSpellOn`, near `:1475` |
| Is there anyone to bring back | `clickSpell`, `app/heroes/modules/spell-book-view.module.js:269` |
| How the computer aims and weighs it | `aimsOf`, `castOnCopy`, `weighCast` and `castsOfSpell`, `game/heroes/battle-ai-spells.js:37`, `:179`, `:210`, `:241` |

## The parts

Each a PR of its own:

- **9.8.1 Casting, saving and replaying**: every row of the table but the last three. The battle module no longer knows any effect.
- **9.8.2 Aiming and the computer**: the last three rows.

## 9.8.1, as built

- **Which effect**: `spellEffectOf(spell)` names the field the spell has. A saved cast of a spell that is no longer in the data is replayed as damage, as before.
- **Two tables, because of the imports.** `battle.js` imports `battle-spells.js` (for the spells creatures cast by hitting), and the functions that change the battle are in `battle.js`, so one file holding both would import in a circle.
  - `EFFECTS` in `game/heroes/battle-spells.js`, **who a spell goes on**: `side`, `reachesAll` (all stacks at once), `resistible`, and `targetMust`, what the effect adds to the spell's targeting.
  - `CASTS` in `game/heroes/battle-spell-effects.js`, **what a cast does**: `plan(battle, cast, aim)` gives the fact's part for the effect (`detail`) and the stacks it reaches (`reachedIds`), `affectsNoOne` when the book says it does no good, or null when it can't be aimed there. `apply(battle, detail, cast)` gives the battle after the saved cast.
- **Adding a new effect** is an entry in each table. Until 9.8.2, one the player aims in a new way, or the computer casts, also needs the battle screen or the battle AI.
- **The battle module** calls `planSpellCast` and `applySpellCast`, and keeps what every cast shares: can the hero cast now, the cost, rolling who resists, emitting the fact, going on with the battle, and showing the hits on the walls when the planned detail has some.
- The battle AI plans its casts with `planSpellCast` too; how it aims and weighs them is as it was.
- **The dice stay in order**: the chain's ties use `random`, resistance `resistanceRandom` and Earthquake `catapultRandom`. Tests with a fixed roll and the replay property test depend on it.

### The saved fact

`fact.battle.spell.cast` keeps its name and every field: `heroId`, `spellId`, `cost`, and by effect `targetId` or `targetIds`, `hex`, `hits`, `effects`, `effectsByTarget`, `rounds`, `healings`, `destination`, `sacrificedId`, `healing`, `resistedIds`, `wallHits`. It is also heard by the hero panel, Eagle Eye, the spell book and the heroes slice (`game/heroes/state/hero-details.js:270`), which only need the shared fields or don't change.

Two older shapes must still replay:

- a bolt saved before area spells: `targetId` and `damage`, with no `hits`;
- a Cure saved before the spell specialties: one `healing` for all its stacks, with no `healings`.

A behavior test can't write a saved fact, so each has a unit test in `game/heroes/battle-spell-effects.test.js`.

## 9.8.2 Aiming and the computer (planned 2026-12-30)

The last three rows of the table: the battle screen, the spell book and the battle AI stop asking which spell it is. Nothing changes in how the player aims.

### How it is now

- **Battle screen** (`app/heroes/modules/battle-view.module.js`): `pickedSpell` holds the spell and, once the first of two aims is picked, `teleportingId` or `raisingId`. `describeSpellAim` (`:562`), `pickSpellCursor` (`:583`), `findSpellHexes` (`:599`), `findStacksSpellWouldHit` (`:747`) and `castPickedSpellOn` (`:1538`) each branch in the same order: sacrificing, teleporting, area, stack.
- **Spell book** (`app/heroes/modules/spell-book-view.module.js:269`): `clickSpell` casts a spell on all stacks at once, and asks `hasStackToRaise` (`:259`) for Sacrifice.
- **Battle AI** (`game/heroes/battle-ai-spells.js`): `aimsOf` (`:37`) lists the aims, `castOnCopy` (`:179`) casts again what `applySpellCast` already can, `weighCast` (`:210`) and `castsOfSpell` (`:241`) branch on the effect.

### What to build

- **`game/heroes/battle-spell-aiming.js`** (new, pure). A table by effect gives the steps the spell is aimed in: none for a spell that reaches all stacks (Earthquake too); a stack; an area, when its targeting has one; Teleport a stack, then where it lands; Sacrifice a stack to raise, then one to destroy. An effect with no entry of its own takes one step. The file imports `battle.js` and `battle-sacrifice.js`, so it can't be in `battle-spells.js` (the circle described under 9.8.1).
- **Each step answers** for a hex, given the battle, the targeting, the caster's side and what was picked so far: null when it can't be aimed there, else what it adds to the aim (`targetId`, `hex`, `destination`, `sacrificedId`), the hexes to light and the stacks that glow. It also has its status bar texts, its cursor, and what a wrong click does: the first step cancels the spell, a second one waits for another click.
- **Each step also lists its aims** (every hex, or every stack it can go on), for the computer. The spell book uses the same list: a two-step spell whose first step has none says "That spell will affect no one!". Only Sacrifice does so today; Teleport and Clone still open the battlefield with nothing to aim at, so the step says whether the book checks.
- **Battle screen**: `pickedSpell` becomes `{ id, name, effect, targeting, aim, step }`, and the five functions ask the current step. The command keeps its fields: `spellId`, `targetId`, `hex`, `destination`, `sacrificedId`. The screen passes `{ ...shown, walls: shown.siege }`, as `canTeleportPickedStackTo` does.
- **Event**: `ui.battle.spellPicked` gains `effect` (`spellEffectOf`); it isn't saved. No new event, module, screen or saved fact.
- **Battle AI**: a table by effect of how a cast is weighed: damage by losses, lasting and removing by threat, healing, Clone and Sacrifice by threat and health. Teleport and Earthquake have no entry, so the computer doesn't cast them, as now. The lasting entry keeps `WEIGHED_EFFECTS`. Every cast is made on the copy with `applySpellCast`, so `castOnCopy` and the hand-made `castLastingSpell`, `castDamageSpell` and `castRemovingSpell` calls go.
- **Order of the aims stays** (stacks in the battle's order, hexes row by row, Sacrifice by raised then sacrificed), as a tie goes to the first.

### One change to the computer's choices (to confirm)

The AI's own copy of a lasting cast leaves out the spell's rules (`lastingRule`), so a second Disrupting Ray on the same stack replaces the first instead of adding to it, and is worth nothing. Tried on 10 Champions against 50 Swordsmen: the computer casts it once and never again, though the first, second and third cast are each worth about 180. Weighed with `applySpellCast` it casts it again. The rule itself, that the casts add up, is built (`addsUp` in `game/data/spells.json`) and in the wiki's page on the spell.

Berserk and Hypnotize ending each other is weighed too, which only matters for a stack under one of them. To keep today's choices exactly, the lasting entry would leave the rules out as now.

### Refactor first

None apart: moving the aiming out of the battle screen is the part.

### Work in progress (2026-12-30)

- PR #472 (Water Walk): adventure spells and movement. It edits `game/data/spells.json`, which this part doesn't.
- PR #473 (9.5.1): town purchases, no shared file but the roadmap.
- PR #326 (Griffin artwork) also edits `battle-view.module.js`. It was last touched on 2026-12-12 and already conflicts with `main`.

### Scenarios (9.8.2)

New behavior is only the first one; the rest cover what no test checks today, so they pass before the change and must go red when the code they cover is broken.

`tests/behavior/behavior.battle-ai-spells.test.js`

- given the hero's Pikemen are already under Disrupting Ray when the next round comes then Valeska casts it on them again
- given Valeska knows only Teleport when the Swordsmen take their turn then she casts nothing

`tests/behavior/behavior.battle-siege-earthquake.test.js`

- given the hero attacking a town knows only Earthquake when Auto combat plays their turn then they cast nothing

`tests/behavior/behavior.battle-teleport.test.js`

- given the Cavaliers were picked to teleport when the player points at a free hex then both hexes they would stand on are lit

`tests/behavior/behavior.battle-sacrifice.test.js`

- given the Brutes died when Sacrifice is picked and the player points at them then their hex is lit
- given the Brutes were picked to rise when the player points at the Squires then the Squires glow

`tests/behavior/behavior.battle-berserk-and-hypnotize.test.js`

- given Advanced Fire Magic when Berserk is aimed where no stack stands in its area then the status bar asks for a target
- given Advanced Fire Magic when Berserk is clicked where no stack stands in its area then the spell is cancelled

Helpers: `readHighlightedBattleHexes` and `readStacksGlowingForSpell` (`tests/behavior/battle.utils.js:307`, `:318`; the glow needs `startBattleWithStyles`), `hoverBattleHex`, `pickSpell`. The AI tests' spells are built in their file: Disrupting Ray needs `addsUp` and `untilBattleEnds` in its `lasting`.

## Tests

The safety net was there: before any change, 511 behavior tests in the 21 spell files listed below pass (about 2 minutes), and each of the eight effects has a test that reloads after the cast. `tests/property/battle.property.test.js` also replays random battles, with every combat spell among those its heroes may know; the hero there is under Auto combat, so it never casts Teleport or Earthquake. `behavior.battle-teleport`, `-siege-teleport` and `-siege-earthquake` cover those two.

Files: `behavior.battle-{damage-spells,area-spells,chain-lightning,lasting-spells,dispel,cure,teleport,siege-teleport,clone,sacrifice,siege-earthquake,spells,spell-resistance,ai-spells,berserk-and-hypnotize,control-spells,protective-spells,spell-immunities}.test.js` and `behavior.{spell-specialties,eagle-eye,artifacts-spells}.test.js`. For creatures that cast, also `behavior.battle-{master-genies,pit-lords}.test.js`.

### Scenarios

`game/heroes/battle-spell-effects.test.js` (new)

- given a bolt saved with only its damage when it is replayed then its target loses that much health
- given a Cure saved with one amount for all its stacks when it is replayed then each of them gets that much health back

## Left for later

- The missing spells themselves: 5.8.1 to 5.8.9.
- Adventure map spells, which have their own code (`game/heroes/adventure-spells.js`).
