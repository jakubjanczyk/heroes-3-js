# Battle spells as data (2026-12-30)

Roadmap 9.8, work order 69. Each way a battle spell works (damage, Teleport, Clone, ...) gets one place that says how it is cast, saved and replayed, so the missing spells (5.8.1 to 5.8.9) can be added without touching the battle module. Nothing the player sees changes, but for the computer casting Disrupting Ray on a stack again.

In two parts, 9.8.1 and 9.8.2, both built.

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
- **Adding a new effect** is an entry in each table. One the player aims in a new way also needs its steps, and one the computer casts its weight (9.8.2).
- **The battle module** calls `planSpellCast` and `applySpellCast`, and keeps what every cast shares: can the hero cast now, the cost, rolling who resists, emitting the fact, going on with the battle, and showing the hits on the walls when the planned detail has some.
- The battle AI plans its casts with `planSpellCast` too.
- **The dice stay in order**: the chain's ties use `random`, resistance `resistanceRandom` and Earthquake `catapultRandom`. Tests with a fixed roll and the replay property test depend on it.

### The saved fact

`fact.battle.spell.cast` keeps its name and every field: `heroId`, `spellId`, `cost`, and by effect `targetId` or `targetIds`, `hex`, `hits`, `effects`, `effectsByTarget`, `rounds`, `healings`, `destination`, `sacrificedId`, `healing`, `resistedIds`, `wallHits`. It is also heard by the hero panel, Eagle Eye, the spell book and the heroes slice (`game/heroes/state/hero-details.js:270`), which only need the shared fields or don't change.

Two older shapes must still replay:

- a bolt saved before area spells: `targetId` and `damage`, with no `hits`;
- a Cure saved before the spell specialties: one `healing` for all its stacks, with no `healings`.

A behavior test can't write a saved fact, so each has a unit test in `game/heroes/battle-spell-effects.test.js`.

## 9.8.2 Aiming and the computer, as built

- **`game/heroes/battle-spell-aiming.js`** says how a spell is aimed. `spellAimSteps({ effect, targeting })` gives its steps: Teleport a stack, then where it lands; Sacrifice a stack to raise, then one to destroy; any other effect one step, an area when its targeting has one, else a stack. A spell that reaches all stacks is never aimed: the book and the computer cast it at once (`castsOnAllStacks`).
- **A step** has `aimAt(aiming, hex)`: null when the spell can't be aimed there, else what it adds to the cast (`aim`), the `hexes` to light, the stacks that glow (`stackIds`) and the status bar's `text`. It also has its `cursor`, its `missText`, and `aimsToTry`, every aim the computer weighs.
- **Battle screen**: `pickedSpell` holds the steps, how many are done and the aim so far, and asks the current step. A wrong click at the first step cancels the spell; at a second one it waits for another click.
- **Spell book**: a first step with `bookNeedsTarget` and nothing to aim at says "That spell will affect no one!". Only Sacrifice has it; Teleport and Clone still open the battlefield.
- **Event**: `ui.battle.spellPicked` also has `effect`. It isn't saved.
- **Battle AI**: `WEIGHTS` in `game/heroes/battle-ai-spells.js` says by effect what a cast is worth, given the battle before and after it. The cast is made with `applySpellCast`. Teleport and Earthquake have no entry, so the computer doesn't cast them. A tie goes to the first aim, so the order of `aimsToTry` matters.
- **Adding an effect**: an entry in `EFFECTS` and `CASTS` (9.8.1), steps in `STEPS` if it isn't aimed once at a stack or an area, and a weight in `WEIGHTS` if the computer casts it.

### One change to the computer's choices

The computer used to weigh a lasting spell without its rules, so a second Disrupting Ray on a stack was worth nothing to it, though the casts add up. Weighed with `applySpellCast` it casts it again. Berserk and Hypnotize ending each other is weighed too, which only matters for a stack under one of them.

### A bug fixed on the way

Teleport couldn't be aimed on a battlefield with obstacles. The screen is shown them as one list of hexes, while the rules expect each obstacle with its `hexes`, so pointing at a landing hex was an error. The battle screen now hands them over as the rules expect. Two scenarios in `behavior.battle-teleport.test.js`, under "on a battlefield with a rock", cover it.

### Scenarios (9.8.2)

New behavior is only the first one; the rest cover what no test checked before. They passed before the change, and each went red when the code it covers was broken.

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
