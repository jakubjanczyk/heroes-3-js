# Battle spells as data (2026-12-30)

Roadmap 9.8, work order 69. Each way a battle spell works (damage, Teleport, Clone, ...) gets one place that says how it is cast, saved and replayed, so the missing spells (5.8.1 to 5.8.9) can be added without touching the battle module. Nothing the player sees changes.

In two parts: 9.8.1 is built, 9.8.2 is left.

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

## 9.8.2, as far as read

Each effect also says how it is aimed: at nothing, a stack, a hex, a stack then a hex (Teleport), or a stack then a stack (Sacrifice). The battle view keeps the steps picked so far in place of `teleportingId` and `raisingId`, and asks the effect for the text, cursor and hexes of the current step. The computer's `castOnCopy` uses `applySpellCast`, and each effect says how its result is weighed. The computer still never casts Earthquake. Planned in full when its turn comes.

## Tests

The safety net was there: before any change, 511 behavior tests in the 21 spell files listed below pass (about 2 minutes), and each of the eight effects has a test that reloads after the cast. `tests/property/battle.property.test.js` also replays random battles, with every combat spell among those its heroes may know; the hero there is under Auto combat, so it never casts Teleport or Earthquake. `behavior.battle-teleport`, `-siege-teleport` and `-siege-earthquake` cover those two.

Files: `behavior.battle-{damage-spells,area-spells,chain-lightning,lasting-spells,dispel,cure,teleport,siege-teleport,clone,sacrifice,siege-earthquake,spells,spell-resistance,ai-spells,berserk-and-hypnotize,control-spells,protective-spells,spell-immunities}.test.js` and `behavior.{spell-specialties,eagle-eye,artifacts-spells}.test.js`. For creatures that cast, also `behavior.battle-{master-genies,pit-lords}.test.js`.

### Scenarios

`game/heroes/battle-spell-effects.test.js` (new)

- given a bolt saved with only its damage when it is replayed then its target loses that much health
- given a Cure saved with one amount for all its stacks when it is replayed then each of them gets that much health back

## Left for later

- 9.8.2, above.
- The missing spells themselves: 5.8.1 to 5.8.9.
- Adventure map spells, which have their own code (`game/heroes/adventure-spells.js`).
