import { MAX_SECONDARY_SKILLS, secondarySkillLevel } from './secondary-skills.js'

export const UNIVERSITY_COST = Object.freeze({ GOLD_PILE: 2000 })

function stateOf(skill, { hero, heroClass }) {
  if (secondarySkillLevel(hero, skill)) {
    return 'known'
  }
  if (heroClass?.secondarySkillWeights?.[skill] === 0) {
    return 'banned'
  }
  if ((hero?.secondarySkills ?? []).length >= MAX_SECONDARY_SKILLS) {
    return 'full'
  }
  return 'learnable'
}

export function universitySkillStates({ hero, heroClass, skills }) {
  return skills.map((skill) => ({ skill, state: stateOf(skill, { hero, heroClass }) }))
}
