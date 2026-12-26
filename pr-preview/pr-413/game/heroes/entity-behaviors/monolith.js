import {
  INTERACTION_OUTCOME_KIND_MONOLITH_ENTERED,
  INTERACTION_OUTCOME_KIND_MONOLITH_EXIT_VISITED,
  MOVEMENT_INTERACTION_KIND_MONOLITH_ENTER
} from '../interaction-kinds.js'

export const monolithBehavior = Object.freeze({
  kind: 'MONOLITH',
  footprintOffsets: (entity, definitions) => definitions?.monoliths?.[entity.type]?.footprint ?? [],
  arrivalInteraction: Object.freeze({
    movementInteractionKind: MOVEMENT_INTERACTION_KIND_MONOLITH_ENTER,
    outcomeKind: INTERACTION_OUTCOME_KIND_MONOLITH_ENTERED,
    requiresSteppingIntoTarget: true,
    resolveArrivalOutcome({ entity, definitions, tile }) {
      return {
        kind: definitions.monoliths[entity.type].isEntrance
          ? INTERACTION_OUTCOME_KIND_MONOLITH_ENTERED
          : INTERACTION_OUTCOME_KIND_MONOLITH_EXIT_VISITED,
        entityId: entity.id,
        entityType: entity.type,
        tile
      }
    }
  })
})
