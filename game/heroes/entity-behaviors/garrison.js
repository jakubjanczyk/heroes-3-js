import {
  INTERACTION_OUTCOME_KIND_GARRISON_ATTACKED,
  MOVEMENT_INTERACTION_KIND_GARRISON_ATTACK
} from '../interaction-kinds.js'
import { garrisonCreatures, isGarrisonDefended } from '../state/map-objects.js'

export const garrisonBehavior = Object.freeze({
  kind: 'GARRISON',
  footprintOffsets: (entity, definitions) => definitions?.garrisons?.[entity.type]?.footprint ?? [],
  isOpenTo: ({ entity, state }) => !isGarrisonDefended(state, entity.id),
  arrivalInteraction: Object.freeze({
    movementInteractionKind: MOVEMENT_INTERACTION_KIND_GARRISON_ATTACK,
    outcomeKind: INTERACTION_OUTCOME_KIND_GARRISON_ATTACKED,
    requiresSteppingIntoTarget: false,
    resolveArrivalOutcome: ({ entity, tile, state }) => ({
      kind: INTERACTION_OUTCOME_KIND_GARRISON_ATTACKED,
      entityId: entity.id,
      entityType: entity.type,
      tile,
      garrison: garrisonCreatures(state, entity.id)
    })
  })
})
