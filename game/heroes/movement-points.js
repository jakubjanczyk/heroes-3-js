import { secondarySkillLevel } from './secondary-skills.js'

const LOGISTICS_PERCENT = Object.freeze({ BASIC: 10, ADVANCED: 20, EXPERT: 30 })

export function fullMovementPoints(baseMovementPoints, secondarySkills) {
  const percent = LOGISTICS_PERCENT[secondarySkillLevel({ secondarySkills }, 'LOGISTICS')] ?? 0
  return baseMovementPoints + Math.floor((baseMovementPoints * percent) / 100)
}

export function heroFullMovementPoints(state, heroId, baseMovementPoints) {
  return fullMovementPoints(baseMovementPoints, state.heroDetails?.[heroId]?.secondarySkills)
}
