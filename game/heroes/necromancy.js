import { ARMY_SLOT_COUNT } from './hero-army.js'
import { withSkillSpecialty } from './hero-specialty.js'
import { skillLevelOf } from './spell-book.js'

export const NECROMANCY = 'NECROMANCY'
export const NECROMANCY_AMPLIFIER = 'NECROMANCY_AMPLIFIER'
const SKELETON = 'SKELETON'
const SKELETON_WARRIOR = 'SKELETON_WARRIOR'
const SKELETON_HEALTH = 6
const PERCENT_PER_LEVEL = 10
const PERCENT_PER_AMPLIFIER = 10
const MAX_PERCENT = 100

export function necromancyPercent(hero, amplifiers, definitions) {
  const level = skillLevelOf(hero, NECROMANCY)
  if (level === 0) {
    return 0
  }
  const ownPercent = withSkillSpecialty(hero, NECROMANCY, definitions, level * PERCENT_PER_LEVEL)
  return Math.min(ownPercent + amplifiers * PERCENT_PER_AMPLIFIER, MAX_PERCENT)
}

const healthOf = (stack) => stack.ownHealth ?? stack.health

// A creature counts for its health over the Skeleton's, at most one Skeleton each.
function skeletonsFrom(battle, beatenSide, percent) {
  const killed = battle.stacks.filter(
    (stack) => stack.side === beatenSide && !stack.cloneOf && stack.initialCount > stack.count
  )
  if (percent === 0 || killed.length === 0) {
    return 0
  }
  const sixths = killed.reduce(
    (sum, stack) =>
      sum + (stack.initialCount - stack.count) * Math.min(healthOf(stack), SKELETON_HEALTH),
    0
  )
  return Math.max(1, Math.floor((sixths * percent) / (SKELETON_HEALTH * 100)))
}

function raisedInto(stacks, count) {
  const army = Array.from({ length: ARMY_SLOT_COUNT }, (_, index) => stacks[index] ?? null)
  const skeletons = army.findIndex((slot) => slot?.creature === SKELETON)
  if (skeletons >= 0) {
    return { slot: skeletons, creature: SKELETON, count }
  }
  const free = army.findIndex((slot) => !slot)
  if (free >= 0) {
    return { slot: free, creature: SKELETON, count }
  }
  const warriors = army.findIndex((slot) => slot?.creature === SKELETON_WARRIOR)
  const warriorCount = Math.floor((count * 2) / 3)
  return warriors >= 0 && warriorCount > 0
    ? { slot: warriors, creature: SKELETON_WARRIOR, count: warriorCount }
    : null
}

export function raiseDead({ battle, beatenSide, army, percent }) {
  const count = skeletonsFrom(battle, beatenSide, percent)
  const raised = count > 0 ? raisedInto(army, count) : null
  if (!raised) {
    return { army, raised: null }
  }
  const next = Array.from(
    { length: Math.max(army.length, raised.slot + 1) },
    (_, index) => army[index] ?? null
  )
  const slot = next[raised.slot]
  next[raised.slot] = { creature: raised.creature, count: (slot?.count ?? 0) + raised.count }
  return { army: next, raised: { creature: raised.creature, count: raised.count } }
}

export const necromancyMessage = ({ count, name, namePlural }) =>
  count === 1
    ? `Practicing the dark arts of necromancy, your hero is able to raise one of the enemy's dead to return under their service as a ${name}.`
    : `Practicing the dark arts of necromancy, your hero is able to raise ${count} of the enemy's dead to return under their service as ${namePlural}.`
