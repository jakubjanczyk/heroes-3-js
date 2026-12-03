import { castDamageSpell, getTurnSide } from './battle.js'
import { fightsFor } from './battle-stats.js'
import { healthOf, worthOfLoss } from './battle-worth.js'
import { BATTLEFIELD_COLUMNS, BATTLEFIELD_ROWS } from './battlefield.js'
import { canHeroCast, chooseHeroSpellTargets, heroCastCost, heroCastDetail } from './hero-casts.js'
import { battleSpellTargeting, castsOnAllStacks, knownSpells } from './spell-book.js'

// A loss of its own side's counts this many times against a cast.
const OWN_LOSS_WEIGHT = 4
// A chain spell's tie between hexes as near is weighed as the first of them.
const FIRST_OF_TIES = () => 0

const ALL_HEXES = Array.from({ length: BATTLEFIELD_ROWS }, (_, row) =>
  Array.from({ length: BATTLEFIELD_COLUMNS }, (_, column) => ({ row, column }))
).flat()

function aimsOf(battle, cast) {
  const targeting = battleSpellTargeting(cast)
  if (castsOnAllStacks(cast.hero, cast.spell)) {
    return [{}]
  }
  if (targeting.area) {
    return ALL_HEXES.map((hex) => ({ hex }))
  }
  return battle.stacks.filter(({ count }) => count > 0).map(({ id }) => ({ targetId: id }))
}

function worthLost(battle, before, after) {
  const now = after.stacks.find(({ id }) => id === before.id)
  const left = now ?? { ...before, count: 0, topHealth: 0 }
  return worthOfLoss(battle, before, {
    damage: healthOf(before) - healthOf(left),
    killed: before.count - left.count
  })
}

// What the enemy loses, less four times what the caster's own side loses. No stack is taken to
// resist.
function worthOfCast(battle, side, { hits, chained }) {
  const after = castDamageSpell(battle, { heroName: '', spellName: '', hits, chained })
  return battle.stacks
    .filter(({ count }) => count > 0)
    .reduce((worth, stack) => {
      const lost = worthLost(battle, stack, after)
      return fightsFor(stack) === side ? worth - OWN_LOSS_WEIGHT * lost : worth + lost
    }, 0)
}

function weighCast(battle, { cast, side, aim }) {
  const targets = chooseHeroSpellTargets(battle, cast, aim)
  if (!targets || targets.noOne) {
    return null
  }
  const { hits } = heroCastDetail(battle, cast, targets)
  return worthOfCast(battle, side, { hits, chained: Boolean(cast.spell.chain) })
}

const isBetter = (candidate, best) =>
  !best ||
  candidate.worth > best.worth ||
  (candidate.worth === best.worth && candidate.cost < best.cost)

function castsOfSpell(battle, { hero, side, definitions }, spellId) {
  const spell = definitions.spells?.[spellId]
  if (!spell?.damage || !canHeroCast(battle, { hero, spell, spellId, side, definitions })) {
    return []
  }
  const cast = { hero, spell, definitions, random: FIRST_OF_TIES }
  const cost = heroCastCost(battle, { hero, spell, side })
  return aimsOf(battle, cast).flatMap((aim) => {
    const worth = weighCast(battle, { cast, side, aim })
    return worth === null ? [] : [{ spellId, ...aim, worth, cost }]
  })
}

// The damage spell and target that cost the enemy the most, less four times what the caster's own
// side loses; on a tie the cheaper spell, then the hero's spells and targets in order. Nothing when
// no cast is worth more than nothing.
export function planHeroCast(battle, { hero, definitions }) {
  const side = getTurnSide(battle)
  if (!hero || !side) {
    return null
  }
  const best = knownSpells(hero, definitions)
    .flatMap((spellId) => castsOfSpell(battle, { hero, side, definitions }, spellId))
    .reduce((chosen, candidate) => (isBetter(candidate, chosen) ? candidate : chosen), null)
  if (!best || best.worth <= 0) {
    return null
  }
  const { worth, cost, ...aim } = best
  return aim
}
