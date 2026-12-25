import { happensFor } from '../event-tiles.js'
import {
  INTERACTION_OUTCOME_KIND_BONUS_OBJECT_VISITED,
  MOVEMENT_INTERACTION_KIND_EVENT_SET_OFF
} from '../interaction-kinds.js'

export const eventBehavior = Object.freeze({
  kind: 'EVENT',
  // Keeps it out of what stands on the map, so nothing gives it away.
  occupiesOwnTile: false,
  stopsWalk: ({ entity, state, heroId }) => happensFor(state, entity, heroId),
  arrivalInteraction: Object.freeze({
    movementInteractionKind: MOVEMENT_INTERACTION_KIND_EVENT_SET_OFF,
    outcomeKind: INTERACTION_OUTCOME_KIND_BONUS_OBJECT_VISITED,
    resolveArrivalOutcome: ({ entity, tile }) => ({
      kind: INTERACTION_OUTCOME_KIND_BONUS_OBJECT_VISITED,
      entityId: entity.id,
      entityType: entity.type,
      tile
    })
  })
})
