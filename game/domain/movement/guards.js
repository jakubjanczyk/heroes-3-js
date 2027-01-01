const SURROUNDING_OFFSETS = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1]
]

function isWater(map, tile) {
  return map?.getTerrainType(tile)?.isWater === true
}

// The guards of each tile around them, in the order `guards` lists them, which is the order
// their battles are fought in. A guard on land does not guard water, nor the
// other way round.
const EMPTY_GUARDS = Object.freeze([])

function addGuardToIndex(guardsByIndex, guard, map) {
  const { width, height } = map
  const guardWater = isWater(map, guard.tile)
  for (const [dx, dy] of SURROUNDING_OFFSETS) {
    const x = guard.tile.x + dx
    const y = guard.tile.y + dy
    if (x < 0 || y < 0 || x >= width || y >= height) {
      continue
    }
    if (isWater(map, { x, y }) !== guardWater) {
      continue
    }

    const idx = y * width + x
    const list = guardsByIndex.get(idx)
    if (list) {
      list.push(guard)
    } else {
      guardsByIndex.set(idx, [guard])
    }
  }
}

export function indexGuardedTiles(guards, map) {
  if (!map || guards.length === 0) {
    return {
      getGuardsAt: () => EMPTY_GUARDS
    }
  }

  const { width, height } = map
  const guardsByIndex = new Map()
  for (const guard of guards) {
    addGuardToIndex(guardsByIndex, guard, map)
  }

  return {
    getGuardsAt: (tile) => {
      if (tile.x < 0 || tile.y < 0 || tile.x >= width || tile.y >= height) {
        return EMPTY_GUARDS
      }
      return guardsByIndex.get(tile.y * width + tile.x) ?? EMPTY_GUARDS
    }
  }
}
