import {
  INTERACTION_OUTCOME_KIND_HILL_FORT_VISITED,
  MOVEMENT_INTERACTION_KIND_HILL_FORT_VISIT
} from '../interaction-kinds.js'

export const hillFortBehavior = Object.freeze({
  kind: 'HILL_FORT',
  footprintOffsets: (entity, definitions) => definitions?.hillForts?.[entity.type]?.footprint ?? [],
  arrivalInteraction: Object.freeze({
    movementInteractionKind: MOVEMENT_INTERACTION_KIND_HILL_FORT_VISIT,
    outcomeKind: INTERACTION_OUTCOME_KIND_HILL_FORT_VISITED,
    requiresSteppingIntoTarget: true,
    resolveArrivalOutcome({ entity, tile }) {
      return {
        kind: INTERACTION_OUTCOME_KIND_HILL_FORT_VISITED,
        entityId: entity.id,
        entityType: entity.type,
        tile
      }
    }
  })
})
