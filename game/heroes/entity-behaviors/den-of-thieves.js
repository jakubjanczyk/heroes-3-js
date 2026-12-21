import {
  INTERACTION_OUTCOME_KIND_DEN_OF_THIEVES_VISITED,
  MOVEMENT_INTERACTION_KIND_DEN_OF_THIEVES_VISIT
} from '../interaction-kinds.js'

export const denOfThievesBehavior = Object.freeze({
  kind: 'DEN_OF_THIEVES',
  footprintOffsets: (entity, definitions) =>
    definitions?.densOfThieves?.[entity.type]?.footprint ?? [],
  arrivalInteraction: Object.freeze({
    movementInteractionKind: MOVEMENT_INTERACTION_KIND_DEN_OF_THIEVES_VISIT,
    outcomeKind: INTERACTION_OUTCOME_KIND_DEN_OF_THIEVES_VISITED,
    requiresSteppingIntoTarget: true,
    resolveArrivalOutcome({ entity, tile }) {
      return {
        kind: INTERACTION_OUTCOME_KIND_DEN_OF_THIEVES_VISITED,
        entityId: entity.id,
        entityType: entity.type,
        tile
      }
    }
  })
})
