import { dwellingCreature, isFreeDwelling } from '../map-dwellings.js'
import { dwellingAvailable } from './map-objects.js'
import { refugeesAt } from './refugee-camps.js'

function dwellingCreaturesForHire(state, entityId, definitions) {
  const type = state.dwellings[entityId]?.type
  const creature = dwellingCreature(type, definitions)?.creature
  return creature
    ? {
        creature,
        available: dwellingAvailable(state, entityId),
        isFree: isFreeDwelling(type, definitions)
      }
    : null
}

export function creaturesForHireAt(state, entityId, definitions) {
  const refugees = refugeesAt(state, entityId)
  return refugees
    ? { ...refugees, isFree: false }
    : dwellingCreaturesForHire(state, entityId, definitions)
}
