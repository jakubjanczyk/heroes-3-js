import { isAboard } from '../state/queries.js'
import { specialtyCreatureBonus, withSkillSpecialty } from './hero-specialty.js'
import { secondarySkillLevel } from './secondary-skills.js'

const LOGISTICS_PERCENT = Object.freeze({ BASIC: 10, ADVANCED: 20, EXPERT: 30 })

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

export function heroFullMovementPoints(state, heroId, definitions) {
  return isAboard(state, heroId)
    ? MOVEMENT_POINTS_AT_SEA
    : fullMovementPoints(state.heroDetails?.[heroId] ?? {}, definitions)
}
