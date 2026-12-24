import { NO_REMOVED_ENTITIES } from '../domain/removed-entities.js'
import { getOccupantAt } from '../domain/tile-occupant.js'

export function createMapEntities(getState) {
  let staticOccupancy = null
  let scenarioEntities = []
  let entitiesById = new Map()
  let indexedRemovedIds = null
  let removedIds = NO_REMOVED_ENTITIES

  function currentRemovedIds() {
    const ids = getState().mapObjects.removedEntityIds
    if (ids !== indexedRemovedIds) {
      indexedRemovedIds = ids
      removedIds = new Set(ids)
    }
    return removedIds
  }

  return {
    onWorldReady(world) {
      staticOccupancy = world.staticOccupancy
      scenarioEntities = world.scenario.entities
      entitiesById = new Map(scenarioEntities.map((entity) => [entity.id, entity]))
      indexedRemovedIds = null
    },
    // Removed ones too: a fight or fade-out still needs what was there.
    all: () => scenarioEntities,
    byId: (entityId) => entitiesById.get(entityId),
    removedIds: currentRemovedIds,
    objectAt: (tile) => getOccupantAt({ tile, staticOccupancy, removedIds: currentRemovedIds() })
  }
}
