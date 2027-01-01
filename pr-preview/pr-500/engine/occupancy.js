import { tileKey } from './tile-utils.js'

function indexKey(tile) {
  return tile.x >= 0 && tile.y >= 0 && tile.x < 0x10000 && tile.y < 0x10000
    ? (tile.y << 16) | tile.x
    : tileKey(tile)
}

export function createOccupancyIndex(entities) {
  const byTile = new Map()
  const byEntityId = new Map()
  for (const entity of entities) {
    const key = indexKey(entity.tile)
    byTile.set(key, entity)
    byEntityId.set(entity.id, key)
  }

  return {
    getAt(tile) {
      return byTile.get(indexKey(tile)) ?? null
    },
    moveEntity(entity, toTile) {
      const previousKey = byEntityId.get(entity.id)
      if (previousKey !== undefined) {
        byTile.delete(previousKey)
      }
      const nextKey = indexKey(toTile)
      byTile.set(nextKey, entity)
      byEntityId.set(entity.id, nextKey)
    },
    removeEntity(entity) {
      const key = byEntityId.get(entity.id)
      if (key === undefined) {
        return
      }

      const entityAtTile = byTile.get(key)
      if (entityAtTile?.id === entity.id) {
        byTile.delete(key)
      }

      byEntityId.delete(entity.id)
    }
  }
}
