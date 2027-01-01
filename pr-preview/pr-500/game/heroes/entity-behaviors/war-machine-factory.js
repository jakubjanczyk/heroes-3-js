import {
  INTERACTION_OUTCOME_KIND_WAR_MACHINE_FACTORY_VISITED,
  MOVEMENT_INTERACTION_KIND_WAR_MACHINE_FACTORY_VISIT
} from '../interaction-kinds.js'

export const warMachineFactoryBehavior = Object.freeze({
  kind: 'WAR_MACHINE_FACTORY',
  footprintOffsets: (entity, definitions) =>
    definitions?.warMachineFactories?.[entity.type]?.footprint ?? [],
  arrivalInteraction: Object.freeze({
    movementInteractionKind: MOVEMENT_INTERACTION_KIND_WAR_MACHINE_FACTORY_VISIT,
    outcomeKind: INTERACTION_OUTCOME_KIND_WAR_MACHINE_FACTORY_VISITED,
    requiresSteppingIntoTarget: true,
    resolveArrivalOutcome({ entity, tile, heroId }) {
      return {
        kind: INTERACTION_OUTCOME_KIND_WAR_MACHINE_FACTORY_VISITED,
        entityId: entity.id,
        entityType: entity.type,
        heroId,
        tile
      }
    }
  })
})
