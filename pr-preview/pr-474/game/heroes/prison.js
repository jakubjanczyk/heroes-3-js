import { prisonerWithKit } from './prisoners.js'
import { startingMovementPoints } from './starting-movement-points.js'
import { rollStartingKitOf } from './tavern.js'

export const PRISON_FREED =
  'In a dazzling display of daring, you break into the local jail and free the hero ' +
  'imprisoned there, who, in return, pledges loyalty to your cause.'

export const PRISON_NO_ROOM =
  'You already have eight heroes, and regretfully must leave the prisoner in this jail to ' +
  'languish in agony for untold days.'

function rolledKit(prisoner, definitions, random) {
  if (prisoner.army) {
    return {}
  }
  const { army, warMachines } = rollStartingKitOf(prisoner, definitions, random)
  return { army, ...(warMachines.length > 0 ? { warMachines } : {}) }
}

export function freedHero(prisoner, definitions, random) {
  const kit = rolledKit(prisoner, definitions, random)
  return {
    heroId: prisoner.id,
    movementPoints: startingMovementPoints(prisonerWithKit(prisoner, kit), definitions),
    ...kit
  }
}
