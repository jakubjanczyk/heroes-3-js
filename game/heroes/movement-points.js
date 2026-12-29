import { isAboard } from '../state/queries.js'
import {
  specialtyCreatureBonus,
  specialtySkillPercent,
  withSkillSpecialty
} from './hero-specialty.js'
import { secondarySkillLevel } from './secondary-skills.js'

const LOGISTICS_PERCENT = Object.freeze({ BASIC: 10, ADVANCED: 20, EXPERT: 30 })
const NAVIGATION_PERCENT = Object.freeze({ BASIC: 50, ADVANCED: 100, EXPERT: 150 })

const LAND_MOVEMENT_POINTS_BY_SPEED = Object.freeze([
  1300, 1360, 1430, 1500, 1560, 1630, 1700, 1760, 1830, 1900, 1960, 2000
])

const ARMY_WITHOUT_SPEED_POINTS = 1500

const MOVEMENT_POINTS_AT_SEA = 1500

function slowestSpeed(hero, definitions) {
  const monsters = definitions?.monsters ?? {}
  const speeds = (hero.army ?? [])
    .filter(Boolean)
    .map(
      ({ creature }) =>
        monsters[creature]?.speed + specialtyCreatureBonus(hero, creature, definitions).speed
    )
    .filter(Number.isFinite)
  return speeds.length > 0 ? Math.min(...speeds) : null
}

function armyBaseMovementPoints(hero, definitions) {
  const speed = slowestSpeed(hero, definitions)
  if (speed === null) {
    return ARMY_WITHOUT_SPEED_POINTS
  }
  const index = Math.max(0, Math.min(speed, LAND_MOVEMENT_POINTS_BY_SPEED.length - 1))
  return LAND_MOVEMENT_POINTS_BY_SPEED[index]
}

export function fullMovementPoints(hero, definitions) {
  const base = armyBaseMovementPoints(hero, definitions)
  const percent = withSkillSpecialty(
    hero,
    'LOGISTICS',
    definitions,
    LOGISTICS_PERCENT[secondarySkillLevel(hero, 'LOGISTICS')] ?? 0
  )
  return base + Math.floor((base * percent) / 100)
}

export function fullMovementPointsAtSea(hero, definitions) {
  const skillPercent = NAVIGATION_PERCENT[secondarySkillLevel(hero, 'NAVIGATION')]
  if (!skillPercent) {
    return MOVEMENT_POINTS_AT_SEA
  }
  // Unlike other skills' specialties, this one adds to the skill's percent instead of raising it.
  const percent = skillPercent + specialtySkillPercent(hero, 'NAVIGATION', definitions)
  return MOVEMENT_POINTS_AT_SEA + (MOVEMENT_POINTS_AT_SEA * percent) / 100
}

export function heroFullMovementPoints(state, heroId, definitions) {
  const hero = state.heroDetails?.[heroId] ?? {}
  return isAboard(state, heroId)
    ? fullMovementPointsAtSea(hero, definitions)
    : fullMovementPoints(hero, definitions)
}

export const kingdomSeaMovementPoints = (kingdomBonuses) =>
  kingdomBonuses.reduce((sum, { seaMovementPoints = 0 }) => sum + seaMovementPoints, 0)
