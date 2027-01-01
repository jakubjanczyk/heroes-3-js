import {
  INTERACTION_OUTCOME_KIND_LIGHTHOUSE_VISITED,
  MOVEMENT_INTERACTION_KIND_LIGHTHOUSE_VISIT
} from '../interaction-kinds.js'

export const lighthouseBehavior = Object.freeze({
  kind: 'LIGHTHOUSE',
  footprintOffsets: (entity, definitions) =>
    definitions?.lighthouses?.[entity.type]?.footprint ?? [],
  arrivalInteraction: Object.freeze({
    movementInteractionKind: MOVEMENT_INTERACTION_KIND_LIGHTHOUSE_VISIT,
    outcomeKind: INTERACTION_OUTCOME_KIND_LIGHTHOUSE_VISITED,
    requiresSteppingIntoTarget: true,
    resolveArrivalOutcome({ entity, tile }) {
      return {
        kind: INTERACTION_OUTCOME_KIND_LIGHTHOUSE_VISITED,
        entityId: entity.id,
        entityType: entity.type,
        tile
      }
    }
  })
})
