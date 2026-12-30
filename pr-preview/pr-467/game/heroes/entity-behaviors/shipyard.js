import {
  INTERACTION_OUTCOME_KIND_SHIPYARD_VISITED,
  MOVEMENT_INTERACTION_KIND_SHIPYARD_VISIT
} from '../interaction-kinds.js'

export const shipyardBehavior = Object.freeze({
  kind: 'SHIPYARD',
  footprintOffsets: (entity, definitions) => definitions?.shipyards?.[entity.type]?.footprint ?? [],
  arrivalInteraction: Object.freeze({
    movementInteractionKind: MOVEMENT_INTERACTION_KIND_SHIPYARD_VISIT,
    outcomeKind: INTERACTION_OUTCOME_KIND_SHIPYARD_VISITED,
    requiresSteppingIntoTarget: true,
    resolveArrivalOutcome({ entity, tile }) {
      return {
        kind: INTERACTION_OUTCOME_KIND_SHIPYARD_VISITED,
        entityId: entity.id,
        entityType: entity.type,
        tile
      }
    }
  })
})
