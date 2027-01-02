import { startingArtifacts } from './artifacts.js'
import { startingSecondarySkills } from './secondary-skills.js'
import { maxSpellPoints } from './spell-points.js'
import { heroById } from './state/hero-details.js'
import { isBackFromBattle } from './tavern.js'

// Only a hero straight back from a battle keeps the spell points they had left.
export function refilledSpellPoints(offered, returning, definitions) {
  return isBackFromBattle(offered)
    ? {}
    : { spellPoints: maxSpellPoints({ entity: returning, definitions }) }
}

// A hero who was on the map before comes back as they left; a new one with what they start with.
export function heroAsHired({ state, offered, definitions }) {
  const returning = offered.heroId ? heroById(state, offered.heroId) : null
  if (!returning) {
    return {
      ...offered,
      secondarySkills: startingSecondarySkills(offered, definitions),
      artifacts: startingArtifacts(offered.warMachines, definitions)
    }
  }
  return {
    ...returning,
    army: offered.army,
    ...refilledSpellPoints(offered, returning, definitions)
  }
}
