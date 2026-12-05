import { tileKey } from '../engine/tile-utils.js'

export const FOOTPRINT_BLOCKER_KIND = 'FOOTPRINT_BLOCKER'

// An object with more than one entrance takes each extra tile as itself, so walking onto any
// of them visits it.
export function createEntranceAliases({ entities, map, getEntranceOffsets, definitions }) {
  const occupied = new Set((entities ?? []).map((entity) => tileKey(entity.tile)))
  const aliases = []

  for (const entity of entities ?? []) {
    for (const offset of getEntranceOffsets(entity, definitions)) {
      const tile = { x: entity.tile.x + offset.x, y: entity.tile.y + offset.y }
      if (!map.inBounds(tile) || occupied.has(tileKey(tile))) {
        continue
      }

      occupied.add(tileKey(tile))
      aliases.push({ ...entity, tile })
    }
  }

  return aliases
}

// One blocker per footprint tile, skipping tiles off the map or already taken by an entity
// or an earlier footprint.
export function createFootprintBlockers({
  entities,
  map,
  getFootprintOffsets,
  occupiesOwnTile = () => true,
  definitions
}) {
  const occupied = new Set(
    (entities ?? []).filter(occupiesOwnTile).map((entity) => tileKey(entity.tile))
  )
  const blockers = []

  for (const entity of entities ?? []) {
    for (const offset of getFootprintOffsets(entity, definitions)) {
      const tile = { x: entity.tile.x + offset.x, y: entity.tile.y + offset.y }
      const key = tileKey(tile)
      if (!map.inBounds(tile) || occupied.has(key)) {
        continue
      }

      occupied.add(key)
      blockers.push({
        id: `${entity.id}__footprint_${offset.x},${offset.y}`,
        kind: FOOTPRINT_BLOCKER_KIND,
        ownerId: entity.id,
        tile
      })
    }
  }

  return blockers
}
