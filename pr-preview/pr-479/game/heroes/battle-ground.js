const BEACH = 'beach'
const DECK = 'deck'
const SHIP_TO_SHIP = 'ships'

const GAP_COLUMNS_BY_ROW = {
  0: [5, 6, 7, 8],
  1: [6, 7, 8],
  3: [6, 7, 8],
  4: [6, 7, 8],
  5: [6, 7, 8],
  6: [6, 7, 8],
  7: [6, 7, 8],
  9: [5, 6, 7, 8, 9],
  10: [5, 6, 7, 8, 9]
}

const GAP_BETWEEN_SHIPS = Object.entries(GAP_COLUMNS_BY_ROW).flatMap(([row, columns]) =>
  columns.map((column) => ({ row: Number(row), column }))
)

export const gapOnGround = (ground) => (ground === SHIP_TO_SHIP ? GAP_BETWEEN_SHIPS : [])

const isWater = (map, tile) => map.getTerrainType(tile)?.isWater === true

const isNextToWater = (map, { x, y }) =>
  [-1, 0, 1].some((dx) => [-1, 0, 1].some((dy) => isWater(map, { x: x + dx, y: y + dy })))

export function battleGroundOf({ map, tile, ownTerrain = null, hasWalls, bothAboard }) {
  if (ownTerrain) {
    return ownTerrain
  }
  const terrain = map.getTerrainType(tile)?.name
  if (hasWalls) {
    return terrain
  }
  if (bothAboard) {
    return SHIP_TO_SHIP
  }
  if (isWater(map, tile)) {
    return DECK
  }
  return isNextToWater(map, tile) ? BEACH : terrain
}
