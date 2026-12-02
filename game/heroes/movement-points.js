import { secondarySkillLevel } from './secondary-skills.js'

const LOGISTICS_PERCENT = Object.freeze({ BASIC: 10, ADVANCED: 20, EXPERT: 30 })

const LAND_MOVEMENT_POINTS_BY_SPEED = Object.freeze([
  1300, 1360, 1430, 1500, 1560, 1630, 1700, 1760, 1830, 1900, 1960, 2000
])

const ARMY_WITHOUT_SPEED_POINTS = 1500

function slowestSpeed(army = [], monsters = {}) {
  const speeds = army
    .filter(Boolean)
    .map(({ creature }) => monsters[creature]?.speed)
    .filter(Number.isFinite)
  return speeds.length > 0 ? Math.min(...speeds) : null
}

export function armyBaseMovementPoints(army, monsters) {
  const speed = slowestSpeed(army, monsters)
  if (speed === null) {
    return ARMY_WITHOUT_SPEED_POINTS
  }
  const index = Math.max(0, Math.min(speed, LAND_MOVEMENT_POINTS_BY_SPEED.length - 1))
  return LAND_MOVEMENT_POINTS_BY_SPEED[index]
}

export function fullMovementPoints({ army, secondarySkills }, monsters) {
  const base = armyBaseMovementPoints(army, monsters)
  const percent = LOGISTICS_PERCENT[secondarySkillLevel({ secondarySkills }, 'LOGISTICS')] ?? 0
  return base + Math.floor((base * percent) / 100)
}

export function heroFullMovementPoints(state, heroId, definitions) {
  return fullMovementPoints(state.heroDetails?.[heroId] ?? {}, definitions?.monsters)
}
