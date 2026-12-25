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

export function rollUniversitySkills({ skills, count, neverOffers = [], random }) {
  const pool = skills.filter((skill) => !neverOffers.includes(skill))
  const picked = new Set()
  while (picked.size < count && pool.length > 0) {
    const [skill] = pool.splice(Math.floor(random() * pool.length), 1)
    picked.add(skill)
  }
  return skills.filter((skill) => picked.has(skill))
}

export function universitySkillStates({ hero, heroClass, skills }) {
  return skills.map((skill) => ({ skill, state: stateOf(skill, { hero, heroClass }) }))
}
