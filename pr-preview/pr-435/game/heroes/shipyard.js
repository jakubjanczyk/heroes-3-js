import { sameTile } from '../../engine/tile-utils.js'

export const BOAT_COST = Object.freeze({ WOOD_PILE: 10, GOLD_PILE: 1000 })

export const CANNOT_BUILD_ANOTHER_BOAT = 'Cannot build another boat'
export const ABANDONED_SHIPYARD =
  'This an abandoned shipyard.  Unfortunately the Ways are blocked, and it is not possible to build ships here.'

const TOWN_BOAT_OFFSETS = [
  { x: -1, y: 2 },
  { x: 1, y: 2 }
]

export function townBoatTile(town, map) {
  return (
    TOWN_BOAT_OFFSETS.map((offset) => ({
      x: town.tile.x + offset.x,
      y: town.tile.y + offset.y
    })).find((tile) => map?.getTerrainType(tile)?.isWater) ?? null
  )
}

// Any boat blocks the shipyard, even another player's or one with a hero aboard.
export function isBoatAt(state, tile) {
  return Object.values(state.boats).some((boat) => sameTile(boat.tile, tile))
}

// Boats once built stay among the added entities, so the id of a lost one isn't used again.
export function nextBoatId(state, shipyardId) {
  const prefix = `${shipyardId}-boat-`
  const builtBefore = state.mapObjects.addedEntities.filter(({ id }) => id.startsWith(prefix))
  return `${prefix}${builtBefore.length + 1}`
}
