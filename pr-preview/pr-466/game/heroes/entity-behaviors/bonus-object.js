import {
  INTERACTION_OUTCOME_KIND_BONUS_OBJECT_VISITED,
  MOVEMENT_INTERACTION_KIND_BONUS_OBJECT_VISIT
} from '../interaction-kinds.js'
import { isOpenToShore, isPickedUp, isStoodBeside } from '../state/map-objects.js'
import { visitableEntrances, visitableFootprint } from '../visitable-objects/definitions.js'

export const bonusObjectBehavior = Object.freeze({
  kind: 'BONUS_OBJECT',
  footprintOffsets: (entity, definitions) => visitableFootprint(definitions, entity),
  entranceOffsets: (entity, definitions) => visitableEntrances(definitions, entity),
  arrivalInteraction: Object.freeze({
    movementInteractionKind: MOVEMENT_INTERACTION_KIND_BONUS_OBJECT_VISIT,
    outcomeKind: INTERACTION_OUTCOME_KIND_BONUS_OBJECT_VISITED,
    requiresSteppingIntoTarget: true,
    stopsBeforeTarget: ({ entity, state }) => Boolean(state && isStoodBeside(state, entity.id)),
    isVisitedFromShore: ({ entity, state }) => Boolean(state && isOpenToShore(state, entity.id)),
    resolveArrivalOutcome({ entity, tile, state }) {
      return {
        ...(state && isPickedUp(state, entity.id) ? { removesEntity: true } : {}),
        kind: INTERACTION_OUTCOME_KIND_BONUS_OBJECT_VISITED,
        entityId: entity.id,
        entityType: entity.type,
        tile
      }
    }
  })
})
