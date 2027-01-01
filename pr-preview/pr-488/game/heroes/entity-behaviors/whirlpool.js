import {
  INTERACTION_OUTCOME_KIND_WHIRLPOOL_ENTERED,
  MOVEMENT_INTERACTION_KIND_WHIRLPOOL_ENTER
} from '../interaction-kinds.js'

export const whirlpoolBehavior = Object.freeze({
  kind: 'WHIRLPOOL',
  entranceOffsets: ({ type }, definitions) => definitions?.whirlpools?.[type]?.entrances ?? [],
  arrivalInteraction: Object.freeze({
    movementInteractionKind: MOVEMENT_INTERACTION_KIND_WHIRLPOOL_ENTER,
    outcomeKind: INTERACTION_OUTCOME_KIND_WHIRLPOOL_ENTERED,
    requiresSteppingIntoTarget: true,
    isEnteredFromAbove: true,
    resolveArrivalOutcome: ({ entity, tile }) => ({
      kind: INTERACTION_OUTCOME_KIND_WHIRLPOOL_ENTERED,
      entityId: entity.id,
      entityType: entity.type,
      tile
    })
  })
})
