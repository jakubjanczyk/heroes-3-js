import {
  INTERACTION_OUTCOME_KIND_REFUGEE_CAMP_VISITED,
  MOVEMENT_INTERACTION_KIND_REFUGEE_CAMP_VISIT
} from '../interaction-kinds.js'

export const refugeeCampBehavior = Object.freeze({
  kind: 'REFUGEE_CAMP',
  footprintOffsets: (entity, definitions) =>
    definitions?.refugeeCamps?.[entity.type]?.footprint ?? [],
  arrivalInteraction: Object.freeze({
    movementInteractionKind: MOVEMENT_INTERACTION_KIND_REFUGEE_CAMP_VISIT,
    outcomeKind: INTERACTION_OUTCOME_KIND_REFUGEE_CAMP_VISITED,
    requiresSteppingIntoTarget: true,
    resolveArrivalOutcome({ entity, tile, heroId }) {
      return {
        kind: INTERACTION_OUTCOME_KIND_REFUGEE_CAMP_VISITED,
        entityId: entity.id,
        entityType: entity.type,
        heroId,
        tile
      }
    }
  })
})
