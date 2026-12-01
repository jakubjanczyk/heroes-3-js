import {
  canShoot,
  chooseHealTarget,
  getApproaches,
  getFrontHexReach,
  getShotTargets,
  getStackHexes,
  getStackReach,
  getWayThisTurn,
  hasWaited,
  planStackAttack,
  planStackHeal,
  planStackShot,
  resolveAttack,
  resolveShot
} from './battle.js'
import { planSummonMost } from './battle-demons.js'
import { getCastTargets, planStackCast } from './battle-spellcasters.js'
import { areEnemies, getMovementRange, isBerserk } from './battle-stats.js'
import { healthOf, worthOf, worthOfLoss } from './battle-worth.js'
import { getHexDistance, getHexNeighbours, hexKey } from './battlefield.js'
import { chooseSelfAimedTarget } from './self-aimed-shots.js'

// An attack is weighed as the average of its outcome with every damage roll at its lowest and at
// its highest, with no luck and nothing left to chance (an ability cast on a hit, a Resistance
// roll).
const NOTHING_BY_CHANCE = { luckRandom: () => 1, abilityRandom: () => 1, resistanceRandom: () => 1 }
const WEIGHING_ROLLS = [
  { random: () => 0, ...NOTHING_BY_CHANCE },
  { random: () => 0.999999, ...NOTHING_BY_CHANCE }
]

const averageOf = (values) => values.reduce((sum, value) => sum + value, 0) / values.length

function worthLostBy(battle, before, after) {
  const now = after.stacks.find(({ id }) => id === before.id)
  const left = now ?? { ...before, count: 0, topHealth: 0 }
  return worthOfLoss(battle, before, {
    damage: healthOf(before) - healthOf(left),
    killed: before.count - left.count
  })
}

// What the other side loses, less what the stack's own side loses.
function worthOfOutcome(battle, stack, after) {
  return battle.stacks
    .filter(({ count }) => count > 0)
    .reduce((worth, other) => {
      const lost = worthLostBy(battle, other, after)
      return areEnemies(other, stack) ? worth + lost : worth - lost
    }, 0)
}

const isWorthMore = (candidate, best) =>
  !best ||
  candidate.worth > best.worth ||
  (candidate.worth === best.worth && candidate.distance < best.distance)

const mostWorth = (candidates) =>
  candidates.reduce((best, candidate) => (isWorthMore(candidate, best) ? candidate : best), null)

function weighAttack(battle, stack, { targetId, fromHex, distance }) {
  const attacks = WEIGHING_ROLLS.map((rolls) =>
    planStackAttack(battle, stack, { targetId, fromHex, ...rolls })
  )
  if (!attacks[0]) {
    return null
  }
  const worth = averageOf(
    attacks.map((attack) =>
      worthOfOutcome(
        battle,
        stack,
        resolveAttack(battle, { stackId: stack.id, targetId, ...attack })
      )
    )
  )
  return { targetId, fromHex, distance, worth }
}

function findAttackWorthMost(battle, stack) {
  const range = getMovementRange(stack)
  return mostWorth(
    getApproaches(battle, stack)
      .filter(({ distance }) => distance <= range)
      .map((approach) => weighAttack(battle, stack, approach))
      .filter(Boolean)
  )
}

function findNearestApproach(battle, stack) {
  const approaches = getApproaches(battle, stack)
  if (approaches.length === 0) {
    return null
  }

  return approaches.reduce((best, approach) =>
    approach.distance < best.distance ? approach : best
  )
}

function planFlightToward(battle, stack, goal) {
  let nearest = null
  let nearestDistance = getHexDistance(stack.hex, goal)
  for (const hex of getFrontHexReach(battle, stack)) {
    const distance = getHexDistance(hex, goal)
    if (distance < nearestDistance) {
      nearest = hex
      nearestDistance = distance
    }
  }
  return nearest ? [nearest] : null
}

function chooseWarMachineTarget(battle, stack) {
  const targets = getShotTargets(battle, stack).map(({ stackId, damage }) => ({
    stack: battle.stacks.find(({ id }) => id === stackId),
    damage
  }))
  return { stackId: chooseSelfAimedTarget(battle, targets).id }
}

function findShotTarget(battle, stack) {
  if (stack.warMachine) {
    return chooseWarMachineTarget(battle, stack)
  }
  return isBerserk(stack) ? findNearestShotTarget(battle, stack) : findShotWorthMost(battle, stack)
}

const shotDistance = (battle, stack, { stackId }) => {
  const target = battle.stacks.find(({ id }) => id === stackId)
  return Math.min(...getStackHexes(target).map((hex) => getHexDistance(stack.hex, hex)))
}

function findNearestShotTarget(battle, stack) {
  return getShotTargets(battle, stack).reduce((best, target) =>
    shotDistance(battle, stack, target) < shotDistance(battle, stack, best) ? target : best
  )
}

function weighShot(battle, stack, { stackId: targetId }) {
  const worth = averageOf(
    WEIGHING_ROLLS.map((rolls) => {
      const shot = planStackShot(battle, stack, { targetId, ...rolls })
      return worthOfOutcome(battle, stack, resolveShot(battle, { stackId: stack.id, ...shot }))
    })
  )
  return { stackId: targetId, distance: shotDistance(battle, stack, { stackId: targetId }), worth }
}

const findShotWorthMost = (battle, stack) =>
  mostWorth(getShotTargets(battle, stack).map((target) => weighShot(battle, stack, target)))

function planHeal(battle, stack, { random }) {
  const target = chooseHealTarget(battle, stack)
  return target ? { heal: planStackHeal(battle, stack, { targetId: target.id, random }) } : null
}

// `{ shot }` with the target and the shots, `{ attack }` with the target, the way there and the
// strikes, `{ heal }` with the target and the health, `{ summon }` with the corpse and the Demons, `{ path }` for a move, or null when the
// stack can do nothing and its turn passes.
// A spellcaster casts while it can, on the stack of its side worth the most.
function planCast(battle, stack, { random }) {
  const target = getCastTargets(battle, stack).reduce(
    (best, other) => (!best || worthOf(battle, other) > worthOf(battle, best) ? other : best),
    null
  )
  const cast = target && planStackCast(battle, stack, { targetId: target.id, random })
  return cast ? { cast } : null
}

export function planComputerTurn(battle, stack, rolls) {
  if (stack.healing > 0) {
    return planHeal(battle, stack, rolls)
  }
  const cast = isBerserk(stack) ? null : planCast(battle, stack, rolls)
  if (cast) {
    return cast
  }
  const summon = planSummonMost(battle, stack)
  if (summon) {
    return { summon }
  }
  if (canShoot(battle, stack)) {
    const { stackId: targetId } = findShotTarget(battle, stack)
    return { shot: { targetId, ...planStackShot(battle, stack, { targetId, ...rolls }) } }
  }

  if (isBerserk(stack) || stack.warMachine) {
    return planNearestAttackOrMove(battle, stack, rolls)
  }
  return planAttackWaitOrDefend(battle, stack, rolls)
}

// A stack with no attack worth making waits once a round for the enemy to come; then it attacks
// all the same, or walks toward the enemy, and defends with nowhere to go.
function planAttackWaitOrDefend(battle, stack, rolls) {
  const best = findAttackWorthMost(battle, stack)
  if (best && best.worth > 0) {
    return planAttack(battle, stack, best, rolls)
  }
  if (!hasWaited(battle, stack.id)) {
    return { wait: true }
  }
  if (best) {
    return planAttack(battle, stack, best, rolls)
  }
  const path = planMoveStayingBack(battle, stack)
  return path ? { path } : { defend: true }
}

function planAttack(battle, stack, { targetId, fromHex }, rolls) {
  const attack = planStackAttack(battle, stack, { targetId, fromHex, ...rolls })
  return attack ? { attack: { targetId, ...attack } } : null
}

// Hexes an enemy stack that fights hand to hand could attack on its next turn.
function getEnemyThreat(battle, stack) {
  const threatened = new Set()
  const walkers = battle.stacks.filter(
    (other) =>
      other.count > 0 && areEnemies(other, stack) && !other.warMachine && !canShoot(battle, other)
  )
  for (const enemy of walkers) {
    for (const hex of [...getStackHexes(enemy), ...getStackReach(battle, enemy)]) {
      for (const next of getHexNeighbours(hex)) {
        threatened.add(hexKey(next))
      }
    }
  }
  return threatened
}

const isOutOfReach = (stack, threatened) => (hex) =>
  getStackHexes(stack, hex).every((part) => !threatened.has(hexKey(part)))

// The hex nearest the enemy on the way there that no enemy stack can attack next turn.
function planMoveStayingBack(battle, stack) {
  const approach = findNearestApproach(battle, stack)
  if (!approach) {
    return null
  }
  const goal = approach.way.at(-1) ?? approach.fromHex
  const path = stack.flying
    ? planFlightToward(battle, stack, goal)
    : getWayThisTurn(battle, stack, approach.way)
  if (!path?.length) {
    return null
  }
  const isSafe = isOutOfReach(stack, getEnemyThreat(battle, stack))
  const safe = stack.flying
    ? findSafeFlight(battle, stack, goal, isSafe)
    : findSafeWalk(stack, path, isSafe)
  return safe ?? path
}

function findSafeWalk(stack, path, isSafe) {
  for (let end = path.length; end > 0; end -= 1) {
    if (isSafe(path[end - 1])) {
      return path.slice(0, end)
    }
  }
  return null
}

function findSafeFlight(battle, stack, goal, isSafe) {
  let nearest = null
  let nearestDistance = getHexDistance(stack.hex, goal)
  for (const hex of getFrontHexReach(battle, stack)) {
    const distance = getHexDistance(hex, goal)
    if (distance < nearestDistance && isSafe(hex)) {
      nearest = hex
      nearestDistance = distance
    }
  }
  return nearest ? [nearest] : null
}

// A berserk stack attacks the nearest stack; a war machine with no shot goes nowhere.
function planNearestAttackOrMove(battle, stack, rolls) {
  const approach = findNearestApproach(battle, stack)
  if (!approach) {
    return null
  }

  const { targetId, fromHex, way } = approach
  if (approach.distance <= getMovementRange(stack)) {
    const attack = planStackAttack(battle, stack, { targetId, fromHex, ...rolls })
    if (attack) {
      return { attack: { targetId, ...attack } }
    }
  }

  // A walking stack whose way crosses the moat stops in it.
  const path = stack.flying
    ? planFlightToward(battle, stack, way.at(-1))
    : getWayThisTurn(battle, stack, way)
  return path?.length > 0 ? { path } : null
}
