import { heroOwner } from '../../state/queries.js'
import { borderGuardKey, playerHasKey } from '../border-guard.js'
import {
  INTERACTION_OUTCOME_KIND_BORDER_GUARD_MET,
  MOVEMENT_INTERACTION_KIND_BORDER_GUARD_MEET
} from '../interaction-kinds.js'

export const borderGuardBehavior = Object.freeze({
  kind: 'BORDER_GUARD',
  arrivalInteraction: Object.freeze({
    movementInteractionKind: MOVEMENT_INTERACTION_KIND_BORDER_GUARD_MEET,
    outcomeKind: INTERACTION_OUTCOME_KIND_BORDER_GUARD_MET,
    requiresSteppingIntoTarget: false,
    resolveArrivalOutcome({ entity, tile, state, heroId, definitions }) {
      const key = borderGuardKey(entity, definitions)
      return {
        kind: INTERACTION_OUTCOME_KIND_BORDER_GUARD_MET,
        entityId: entity.id,
        entityType: entity.type,
        tile,
        hasKey: Boolean(state) && playerHasKey(state, heroOwner(state, heroId), key, definitions)
      }
    }
  })
})
