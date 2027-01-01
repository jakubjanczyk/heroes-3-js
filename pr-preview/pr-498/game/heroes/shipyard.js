import { sameTile } from '../../engine/tile-utils.js'
import { isBoat } from '../domain/entity-queries.js'
import { heroIdAt } from '../state/queries.js'
import { isShipyard } from './entity-kinds.js'
import { shipyardOwner } from './state/map-objects.js'
import { builtIn, townOwner } from './state/towns.js'

export const BOAT_COST = Object.freeze({ WOOD_PILE: 10, GOLD_PILE: 1000 })

export const CANNOT_BUILD_ANOTHER_BOAT = 'Cannot build another boat'
export const ABANDONED_SHIPYARD =
  'This an abandoned shipyard.  Unfortunately the Ways are blocked, and it is not possible to build ships here.'

export function abandonedShipyardFoundBy(heroName) {
  return `${heroName} encounters an abandoned shipyard.  Unfortunately the Ways are blocked, and it is not possible to build ships here.`
}

const TOWN_BOAT_OFFSETS = [
  { x: -1, y: 2 },
  { x: 1, y: 2 }
]
const MAP_SHIPYARD_BOAT_OFFSETS = [
  { x: -2, y: 0 },
  { x: 2, y: 0 },
  { x: -2, y: 1 },
  { x: 2, y: 1 },
  { x: -1, y: 1 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
  { x: -2, y: -1 },
  { x: 2, y: -1 },
  { x: -1, y: -1 },
  { x: 1, y: -1 },
  { x: 0, y: -1 }
]

// The first water tile not taken, in the game's order, by a town or a Shipyard on the map.
export function boatTileOf(builder, map, isTaken = () => false) {
  const offsets = isShipyard(builder) ? MAP_SHIPYARD_BOAT_OFFSETS : TOWN_BOAT_OFFSETS
  return (
    offsets
      .map((offset) => ({ x: builder.tile.x + offset.x, y: builder.tile.y + offset.y }))
      .find((tile) => map?.getTerrainType(tile)?.isWater && !isTaken(tile)) ?? null
  )
}

// Any boat blocks the shipyard, even another player's or one with a hero aboard.
export function isBoatAt(state, tile) {
  return Object.values(state.boats).some((boat) => sameTile(boat.tile, tile))
}

export function canUseShipyard(state, player, entityId) {
  return (
    shipyardOwner(state, entityId) === player ||
    (townOwner(state, entityId) === player && builtIn(state, entityId).has('SHIPYARD'))
  )
}

// Objects on the water are passed over; a boat or a hero is not, and blocks the shipyard.
export function currentBoatTileOf(builder, { state, map, objectAt }) {
  return boatTileOf(builder, map, (tile) => {
    const object = objectAt(tile)
    return Boolean(object) && !isBoat(object) && heroIdAt(state, tile) === null
  })
}
