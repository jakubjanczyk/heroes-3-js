import { BATTLEFIELD_COLUMNS, BATTLEFIELD_ROWS, hexKey } from './battlefield.js'

// An obstacle's blocked hexes are counted on a grid with an edge column on each side, 17 hexes a
// row; an offset that lands an odd row's obstacle on an even row moves one hex left.
const ROW_LENGTH = BATTLEFIELD_COLUMNS + 2

const toIndex = ({ row, column }) => row * ROW_LENGTH + column + 1
const toHex = (index) => ({
  row: Math.floor(index / ROW_LENGTH),
  column: (index % ROW_LENGTH) - 1
})

export function getObstacleHexes({ type, hex }, definitions) {
  const definition = definitions?.battleObstacles?.[type]
  const blocked = definition?.blocked ?? []
  if (definition?.fixed) {
    return blocked.map(toHex)
  }
  return blocked.map((offset) => {
    const target = toHex(toIndex(hex) + offset)
    const shifted = hex.row % 2 === 1 && target.row % 2 === 0
    return shifted ? { ...target, column: target.column - 1 } : target
  })
}

const MIN_BLOCKED = 5
const MAX_BLOCKED = 12
const FIRST_FREE_COLUMNS = 2

const isInTheMiddle = ({ row, column }) =>
  row >= 0 &&
  row < BATTLEFIELD_ROWS &&
  column >= FIRST_FREE_COLUMNS &&
  column < BATTLEFIELD_COLUMNS - FIRST_FREE_COLUMNS

// The same tile gives the same numbers every time it is fought on.
function tileRandom({ x, y, z = 0 }) {
  let seed =
    (Math.imul(x + 1, 73856093) ^ Math.imul(y + 1, 19349663) ^ Math.imul(z + 1, 83492791)) >>> 0
  return (count) => {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0
    return (seed >>> 16) % count
  }
}

const allHexes = () =>
  Array.from({ length: BATTLEFIELD_ROWS * BATTLEFIELD_COLUMNS }, (_, index) => ({
    row: Math.floor(index / BATTLEFIELD_COLUMNS),
    column: index % BATTLEFIELD_COLUMNS
  }))

function placementsOf(type, blocked, definitions) {
  return allHexes().filter((hex) =>
    getObstacleHexes({ type, hex }, definitions).every(
      (part) => isInTheMiddle(part) && !blocked.has(hexKey(part))
    )
  )
}

const LARGE_OBSTACLE_PERCENT = 40

function rollLargeObstacle(random, largeTypes, definitions) {
  if (random(100) >= LARGE_OBSTACLE_PERCENT || largeTypes.length === 0) {
    return null
  }
  const type = largeTypes[random(largeTypes.length)]
  return { obstacle: { type }, hexes: getObstacleHexes({ type }, definitions) }
}

export function rollBattlefieldObstacles({ tile, terrain, definitions }) {
  const all = definitions?.battleObstacles ?? {}
  const onTerrain = Object.keys(all).filter((type) => all[type].terrains?.includes(terrain))
  const random = tileRandom(tile)
  const blocked = new Set()
  const obstacles = []
  let left = MIN_BLOCKED + random(MAX_BLOCKED - MIN_BLOCKED + 1)
  const large = rollLargeObstacle(
    random,
    onTerrain.filter((type) => all[type].fixed),
    definitions
  )
  if (large) {
    obstacles.push(large.obstacle)
    for (const part of large.hexes) {
      blocked.add(hexKey(part))
    }
    left -= Math.floor(large.hexes.length / 2)
  }
  let candidates = onTerrain.filter((type) => !all[type].fixed)
  while (left > 0 && candidates.length > 0) {
    const type = candidates[random(candidates.length)]
    const placements = placementsOf(type, blocked, definitions)
    if (placements.length === 0) {
      candidates = candidates.filter((other) => other !== type)
      continue
    }
    const hex = placements[random(placements.length)]
    const hexes = getObstacleHexes({ type, hex }, definitions)
    for (const part of hexes) {
      blocked.add(hexKey(part))
    }
    obstacles.push({ type, hex })
    left -= hexes.length
  }
  return obstacles
}
