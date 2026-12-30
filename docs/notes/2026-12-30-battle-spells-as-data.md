# Battle spells as data (2026-12-30)

Roadmap 9.8, work order 69. Each way a battle spell works (damage, Teleport, Clone, ...) gets one place that says how it is cast, saved and replayed, so the missing spells (5.8.1 to 5.8.9) can be added without touching the battle module. Nothing the player sees changes.

Plan approved, in two parts.

## No game rules involved

Nothing here was looked up: every spell keeps the rules it has. Those are in `2026-11-01-casting-in-battle.md`, `2026-11-01-lasting-spells.md`, `2026-11-04-area-damage.md`, `2026-11-04-control-spells.md`, `2026-11-05-teleport-clone-sacrifice.md`, `2026-11-21-siege-combat.md` (Earthquake) and `2026-11-27-smarter-combat-ai.md`.

## What is there now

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

## 9.8.1, how to build it

- **Which effect**: `effectOf(spell)` returns the handler for the field the spell has. A saved cast of a spell that is no longer in the data is replayed as damage, as now.
- **Two files, because of the imports.** `battle.js` imports `battle-spells.js` (for the spells creatures cast by hitting), and the functions that change the battle (`castLastingSpell`, `teleportStack`, ...) are in `battle.js` with the private helpers they share. One file holding both halves of a handler would import in a circle.
  - `game/heroes/battle-spells.js` keeps **who a spell goes on**: for each effect its side, whether it hits all stacks at Expert or always, what its target must be, and whether it can be resisted.
  - `game/heroes/battle-spell-effects.js` (new, above `battle.js`, `hero-casts.js` and `spell-book.js`) has **what a cast does**, for each effect:
    - `plan(battle, cast, aim)`: the fact's part for this effect, or why it can't be cast (`noOne`, `noWalls`, or nothing said). Teleport's hex, the clone's hex and Earthquake's rolls are worked out here.
    - `apply(battle, detail, { spell, names })`: the battle after the saved cast.
- **Adding a new effect** is then an entry in each of the two files. A new spell of an existing effect is only its entry in `spells.json`, as it is for most spells today.
- **The battle module** keeps what every cast shares: can the hero cast now, the cost, rolling who resists, emitting `fact.battle.spell.cast` or `ui.battle.spellAffectsNoOne`, and going on with the battle. `castEarthquake`, `requestCast`, `spellDestination` and `castSpellOn` go.
- **Earthquake's hits on the walls** are drawn from `wallHits`, a variable set after the fact and shown by an extra `showBattle()` (`battle.module.js:1440`). The module keeps that, reading the hits from the planned detail rather than from the kind of spell.
- `lastingRule` (`battle.module.js:234`) moves to the lasting effect; `stackCastOn` (`:1388`), for creatures that cast, uses it from there.
- **The dice stay in order**: the chain's ties use `random`, resistance `resistanceRandom` and Earthquake `catapultRandom`. Tests with a fixed roll and the replay property test depend on it.

### The saved fact

`fact.battle.spell.cast` keeps its name and every field: `heroId`, `spellId`, `cost`, and by effect `targetId` or `targetIds`, `hex`, `hits`, `effects`, `effectsByTarget`, `rounds`, `healings`, `destination`, `sacrificedId`, `healing`, `resistedIds`, `wallHits`. It is also heard by the hero panel, Eagle Eye, the spell book and the heroes slice (`game/heroes/state/hero-details.js:270`), which only need the shared fields or don't change.

Two older shapes must still replay:

- a bolt saved before area spells: `targetId` and `damage`, with no `hits`;
- a Cure saved before the spell specialties: one `healing` for all its stacks, with no `healings`.

Neither has a test: a behavior test can't write a saved fact. `apply` is a plain function, so 9.8.1 adds a unit test for each.

## 9.8.2, as far as read

Each effect also says how it is aimed: at nothing, a stack, a hex, a stack then a hex (Teleport), or a stack then a stack (Sacrifice). The battle view keeps the steps picked so far in place of `teleportingId` and `raisingId`, and asks the effect for the text, cursor and hexes of the current step. The computer's `castOnCopy` uses `apply`, and each effect says how its result is weighed. The computer still never casts Earthquake. Planned in full when its turn comes.

## Tests

The safety net is there: before any change, 511 behavior tests in the 21 spell files listed below pass (about 2 minutes), and each of the eight effects has a test that reloads after the cast. `tests/property/battle.property.test.js` also replays random battles, with every combat spell among those its heroes may know; the hero there is under Auto combat, so it never casts Teleport or Earthquake. `behavior.battle-teleport`, `-siege-teleport` and `-siege-earthquake` cover those two.

Files: `behavior.battle-{damage-spells,area-spells,chain-lightning,lasting-spells,dispel,cure,teleport,siege-teleport,clone,sacrifice,siege-earthquake,spells,spell-resistance,ai-spells,berserk-and-hypnotize,control-spells,protective-spells,spell-immunities}.test.js` and `behavior.{spell-specialties,eagle-eye,artifacts-spells}.test.js`. For creatures that cast, also `behavior.battle-{master-genies,pit-lords}.test.js`. After the change, the wider property run from `AGENTS.md`.

### Scenarios

`game/heroes/battle-spell-effects.test.js` (new)

- given a bolt saved with only its damage when it is replayed then its target loses that much health
- given a Cure saved with one amount for all its stacks when it is replayed then each of them gets that much health back

## Left for later

- 9.8.2, above.
- The missing spells themselves: 5.8.1 to 5.8.9.
- Adventure map spells, which have their own code (`game/heroes/adventure-spells.js`).
