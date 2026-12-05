import { castDamageSpell, castLastingSpell, castRemovingSpell, getTurnSide } from './battle.js'
import { threatOf } from './battle-ai.js'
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

// The effects a stack's threat answers to; a spell with any other effect is left out.
const WEIGHED_EFFECTS = new Set([
  'maximumDamage',
  'minimumDamage',
  'meleeAttack',
  'rangedAttack',
  'attack',
  'defense',
  'speed',
  'speedPercent',
  'luck',
  'morale',
  'meleeDamageTakenPercent',
  'rangedDamageTakenPercent',
  'fireShieldPercent',
  'attackAgainstKings',
  'kingsReached',
  'attackFromDefensePercent',
  'extraRetaliations',
  'blind',
  'retaliationDamagePercent',
  'shotDamagePercent',
  'berserk',
  'hypnotized'
])

const isWeighedLasting = ({ lasting }) =>
  Boolean(lasting) && Object.keys(lasting.effects ?? {}).every((key) => WEIGHED_EFFECTS.has(key))

const sumOfThreats = (battle, side) =>
  battle.stacks.reduce((total, stack) => {
    const threat = threatOf(battle, stack)
    return fightsFor(stack) === side ? total + threat : total - threat
  }, 0)

// The battle before a cast is weighed against every cast, so its threat is worked out once.
const threatsBefore = new WeakMap()

function totalThreat(battle, side) {
  const known = threatsBefore.get(battle)?.[side]
  if (known !== undefined) {
    return known
  }
  const threat = sumOfThreats(battle, side)
  threatsBefore.set(battle, { ...threatsBefore.get(battle), [side]: threat })
  return threat
}

// Its own side's threat gained and the enemy's lost. No stack is taken to resist.
function worthOfLastingCast(battle, { side, spellId, targetIds, effects, rounds }) {
  const after = castLastingSpell(battle, {
    heroName: '',
    spellName: '',
    targetIds,
    spellId,
    effects,
    rounds
  })
  return leavesNoEnemy(after, side) ? 0 : totalThreat(after, side) - totalThreat(battle, side)
}

// Hypnotizing the enemy's last stack leaves nothing to win the battle against while it lasts.
const leavesNoEnemy = (battle, side) =>
  !battle.stacks.some((stack) => stack.count > 0 && !stack.warMachine && fightsFor(stack) !== side)

function worthOfRemovingCast(battle, { side, targetIds }) {
  const after = castRemovingSpell(battle, { heroName: '', spellName: '', targetIds })
  return totalThreat(after, side) - totalThreat(battle, side)
}

function weighCast(battle, { cast, side, aim, spellId }) {
  const targets = chooseHeroSpellTargets(battle, cast, aim)
  if (!targets || targets.noOne) {
    return null
  }
  if (cast.spell.removesSpells) {
    return worthOfRemovingCast(battle, { side, targetIds: targets.targetIds })
  }
  const detail = heroCastDetail(battle, cast, targets)
  if (cast.spell.lasting) {
    const { effects, rounds } = detail
    return worthOfLastingCast(battle, {
      side,
      spellId,
      targetIds: targets.targetIds,
      effects,
      rounds
    })
  }
  return worthOfCast(battle, side, { hits: detail.hits, chained: Boolean(cast.spell.chain) })
}

const isBetter = (candidate, best) =>
  !best ||
  candidate.worth > best.worth ||
  (candidate.worth === best.worth && candidate.cost < best.cost)

function castsOfSpell(battle, { hero, side, definitions }, spellId) {
  const spell = definitions.spells?.[spellId]
  const weighed = spell?.damage || spell?.removesSpells || (spell && isWeighedLasting(spell))
  if (!weighed || !canHeroCast(battle, { hero, spell, spellId, side, definitions })) {
    return []
  }
  const cast = { hero, spell, definitions, random: FIRST_OF_TIES }
  const cost = heroCastCost(battle, { hero, spell, side })
  return aimsOf(battle, cast).flatMap((aim) => {
    const worth = weighCast(battle, { cast, side, aim, spellId })
    return worth === null ? [] : [{ spellId, ...aim, worth, cost }]
  })
}

// The damage or lasting spell and target worth the most: a damage spell by what it costs the
// enemy less four times what the caster's own side loses, a lasting one by the threat it changes.
// On a tie the cheaper spell, then the hero's spells and targets in order. Nothing when no cast is
// worth more than nothing.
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
