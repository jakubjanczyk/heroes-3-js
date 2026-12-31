import {
  INTERACTION_OUTCOME_KIND_UNIVERSITY_VISITED,
  MOVEMENT_INTERACTION_KIND_UNIVERSITY_VISIT
} from '../interaction-kinds.js'

export const universityBehavior = Object.freeze({
  kind: 'UNIVERSITY',
  footprintOffsets: (entity, definitions) =>
    definitions?.universities?.[entity.type]?.footprint ?? [],
  arrivalInteraction: Object.freeze({
    movementInteractionKind: MOVEMENT_INTERACTION_KIND_UNIVERSITY_VISIT,
    outcomeKind: INTERACTION_OUTCOME_KIND_UNIVERSITY_VISITED,
    requiresSteppingIntoTarget: true,
    resolveArrivalOutcome({ entity, tile }) {
      return {
        kind: INTERACTION_OUTCOME_KIND_UNIVERSITY_VISITED,
        entityId: entity.id,
        entityType: entity.type,
        tile
      }
    }
  })
})
