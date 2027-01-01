import { tileKey } from '../../engine/tile-utils.js'
import { isBoat } from '../domain/entity-queries.js'
import { NO_REMOVED_ENTITIES } from '../domain/removed-entities.js'
import { getOccupantAt } from '../domain/tile-occupant.js'
import { emptyBoatIdAt } from '../state/queries.js'

export function createMapEntities(getState) {
  let staticOccupancy = null
  let scenarioEntities = []
  let entities = []
  let entitiesById = new Map()
  let indexedAdded = null
  let addedByTile = new Map()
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

  function indexAdded() {
    const added = getState().mapObjects.addedEntities
    if (added === indexedAdded) {
      return
    }
    indexedAdded = added
    entities = [...scenarioEntities, ...added]
    entitiesById = new Map(entities.map((entity) => [entity.id, entity]))
    // A boat sails away from the tile it was added on, so emptyBoatAt finds it instead.
    addedByTile = new Map(
      added.filter((entity) => !isBoat(entity)).map((entity) => [tileKey(entity.tile), entity])
    )
  }

  function addedAt(tile) {
    indexAdded()
    if (addedByTile.size === 0) {
      return null
    }
    const entity = addedByTile.get(tileKey(tile))
    return entity && !currentRemovedIds().has(entity.id) ? entity : null
  }

  function emptyBoatAt(tile) {
    const boatId = emptyBoatIdAt(getState(), tile)
    if (!boatId) {
      return null
    }
    indexAdded()
    return { ...entitiesById.get(boatId), tile }
  }

  return {
    onWorldReady(world) {
      staticOccupancy = world.staticOccupancy
      scenarioEntities = world.scenario.entities
      indexedAdded = null
      indexedRemovedIds = null
    },
    // Removed ones too: a fight or fade-out still needs what was there.
    all() {
      indexAdded()
      return entities
    },
    byId(entityId) {
      indexAdded()
      return entitiesById.get(entityId)
    },
    removedIds: currentRemovedIds,
    createStaticOrAddedLookup() {
      indexAdded()
      const removed = currentRemovedIds()
      const hasAdded = addedByTile.size > 0
      const addedSnapshot = addedByTile
      return (tile) => {
        if (hasAdded) {
          const added = addedSnapshot.get(tileKey(tile))
          if (added && !removed.has(added.id)) {
            return added
          }
        }
        return getOccupantAt({ tile, staticOccupancy, removedIds: removed })
      }
    },
    objectAt: (tile) =>
      addedAt(tile) ??
      getOccupantAt({ tile, staticOccupancy, removedIds: currentRemovedIds() }) ??
      emptyBoatAt(tile)
  }
}
