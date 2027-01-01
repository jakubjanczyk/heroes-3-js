import { sameTile } from './tile-utils.js'

const DIR_X = [-1, 0, 1, -1, 1, -1, 0, 1]
const DIR_Y = [-1, -1, -1, 0, 0, 1, 1, 1]

const tileGrids = new WeakMap()

function tileGridFor(map) {
  let grid = tileGrids.get(map)
  if (grid) {
    return grid
  }

  grid = new Array(map.width * map.height)
  for (let y = 0; y < map.height; y += 1) {
    const rowOffset = y * map.width
    for (let x = 0; x < map.width; x += 1) {
      grid[rowOffset + x] = { x, y }
    }
  }
  tileGrids.set(map, grid)
  return grid
}

function tileIndex(tile, width) {
  return tile.y * width + tile.x
}

function distanceSq(x, y, toTile) {
  const dx = x - toTile.x
  const dy = y - toTile.y
  return dx * dx + dy * dy
}

function createStateHeap() {
  let capacity = 256
  let state = new Int32Array(capacity)
  let cost = new Float64Array(capacity)
  let turns = new Int32Array(capacity)
  let dist = new Int32Array(capacity)
  let order = new Int32Array(capacity)
  let size = 0

  function grow() {
    capacity *= 2
    const nextState = new Int32Array(capacity)
    const nextCost = new Float64Array(capacity)
    const nextTurns = new Int32Array(capacity)
    const nextDist = new Int32Array(capacity)
    const nextOrder = new Int32Array(capacity)
    nextState.set(state)
    nextCost.set(cost)
    nextTurns.set(turns)
    nextDist.set(dist)
    nextOrder.set(order)
    state = nextState
    cost = nextCost
    turns = nextTurns
    dist = nextDist
    order = nextOrder
  }

  function isEarlier(cA, tA, dA, oA, cB, tB, dB, oB) {
    if (cA !== cB) {
      return cA < cB
    }
    if (tA !== tB) {
      return tA < tB
    }
    if (dA !== dB) {
      return dA < dB
    }
    return oA < oB
  }

  function push(s, c, t, d, o) {
    if (size === capacity) {
      grow()
    }
    let idx = size
    size += 1
    while (idx > 0) {
      const parent = (idx - 1) >> 1
      if (!isEarlier(c, t, d, o, cost[parent], turns[parent], dist[parent], order[parent])) {
        break
      }
      state[idx] = state[parent]
      cost[idx] = cost[parent]
      turns[idx] = turns[parent]
      dist[idx] = dist[parent]
      order[idx] = order[parent]
      idx = parent
    }
    state[idx] = s
    cost[idx] = c
    turns[idx] = t
    dist[idx] = d
    order[idx] = o
  }

  function siftDown(lastS, lastC, lastT, lastD, lastO) {
    let idx = 0
    while (true) {
      const left = (idx << 1) + 1
      if (left >= size) {
        break
      }
      const right = left + 1
      let smallest = left
      if (
        right < size &&
        isEarlier(
          cost[right],
          turns[right],
          dist[right],
          order[right],
          cost[left],
          turns[left],
          dist[left],
          order[left]
        )
      ) {
        smallest = right
      }
      if (
        isEarlier(
          lastC,
          lastT,
          lastD,
          lastO,
          cost[smallest],
          turns[smallest],
          dist[smallest],
          order[smallest]
        )
      ) {
        break
      }
      state[idx] = state[smallest]
      cost[idx] = cost[smallest]
      turns[idx] = turns[smallest]
      dist[idx] = dist[smallest]
      order[idx] = order[smallest]
      idx = smallest
    }
    state[idx] = lastS
    cost[idx] = lastC
    turns[idx] = lastT
    dist[idx] = lastD
    order[idx] = lastO
  }

  const popped = { state: 0, cost: 0, turns: 0 }

  function pop() {
    if (size === 0) {
      return null
    }
    popped.state = state[0]
    popped.cost = cost[0]
    popped.turns = turns[0]
    size -= 1
    if (size > 0) {
      siftDown(state[size], cost[size], turns[size], dist[size], order[size])
    }
    return popped
  }

  return {
    push,
    pop,
    get size() {
      return size
    }
  }
}

function reconstructPathFromState(cameFrom, endState, starts, tileGrid, extraTile = null) {
  const path = extraTile ? [{ x: extraTile.x, y: extraTile.y }] : []
  let current = endState

  while (current >= 0) {
    const tile = tileGrid[current >> 3]
    path.push({ x: tile.x, y: tile.y })
    current = cameFrom[current]
  }

  const start = starts[-current - 1]
  if (start) {
    path.push({ x: start.tile.x, y: start.tile.y })
  }

  return path.reverse()
}

function isDominatedByTile(tileBestCost, tileBestTurns, tIdx, cost, turns) {
  const bestCost = tileBestCost[tIdx]
  return cost > bestCost || (cost === bestCost && turns > tileBestTurns[tIdx])
}

function isBetterState(bestCost, bestTurns, sIdx, cost, turns) {
  const knownCost = bestCost[sIdx]
  return cost < knownCost || (cost === knownCost && turns < bestTurns[sIdx])
}

function recordTileBest(tileBestCost, tileBestTurns, tIdx, cost, turns) {
  const knownCost = tileBestCost[tIdx]
  if (cost < knownCost || (cost === knownCost && turns < tileBestTurns[tIdx])) {
    tileBestCost[tIdx] = cost
    tileBestTurns[tIdx] = turns
  }
}

function tryExpandNeighbor(current, dir, nextTileIdx, ctx) {
  const fromTile = ctx.tileGrid[current.tileIdx]
  const nextTile = ctx.tileGrid[nextTileIdx]
  const nextCost = current.cost + ctx.getStepCost(fromTile, nextTile, current.cost)
  const nextTurns = current.turns + (current.dir === -1 || current.dir === dir ? 0 : 1)
  const isTarget = nextTileIdx === ctx.targetIndex
  if (
    !isTarget &&
    isDominatedByTile(ctx.tileBestCost, ctx.tileBestTurns, nextTileIdx, nextCost, nextTurns)
  ) {
    return
  }

  const nextStateIdx = (nextTileIdx << 3) | dir
  if (!isBetterState(ctx.bestCost, ctx.bestTurns, nextStateIdx, nextCost, nextTurns)) {
    return
  }
  if (
    (!isTarget && !ctx.canPass(nextTile, nextCost)) ||
    !ctx.canLeave(fromTile, nextTile, nextCost)
  ) {
    return
  }

  ctx.bestCost[nextStateIdx] = nextCost
  ctx.bestTurns[nextStateIdx] = nextTurns
  ctx.cameFrom[nextStateIdx] = current.state
  if (!isTarget) {
    recordTileBest(ctx.tileBestCost, ctx.tileBestTurns, nextTileIdx, nextCost, nextTurns)
  }
  const dist = ctx.toTile ? distanceSq(nextTile.x, nextTile.y, ctx.toTile) : 0
  ctx.heap.push(nextStateIdx, nextCost, nextTurns, dist, ctx.nextOrder)
  ctx.nextOrder += 1
}

function expandNeighbors(current, ctx) {
  const { width, height, tileGrid } = ctx
  const { x: fromX, y: fromY } = tileGrid[current.tileIdx]

  for (let dir = 0; dir < 8; dir += 1) {
    const nx = fromX + DIR_X[dir]
    const ny = fromY + DIR_Y[dir]
    if (nx < 0 || ny < 0 || nx >= width || ny >= height) {
      continue
    }
    tryExpandNeighbor(current, dir, ny * width + nx, ctx)
  }
}

function isStaleState(state, tileIdx, cost, turns, ctx) {
  return (
    isDominatedByTile(ctx.tileBestCost, ctx.tileBestTurns, tileIdx, cost, turns) ||
    cost > ctx.bestCost[state] ||
    (cost === ctx.bestCost[state] && turns > ctx.bestTurns[state])
  )
}

function createSearchContext({ starts, map, canPass, getStepCost, canLeave, toTile }) {
  const { width, height } = map
  const tileCount = width * height
  const stateCount = tileCount << 3
  const heap = createStateHeap()

  let nextOrder = 0
  for (let i = 0; i < starts.length; i += 1) {
    const { tile, cost } = starts[i]
    const dist = toTile ? distanceSq(tile.x, tile.y, toTile) : 0
    heap.push(-(i + 1), cost, 0, dist, nextOrder)
    nextOrder += 1
  }

  return {
    width,
    height,
    tileGrid: tileGridFor(map),
    canPass,
    getStepCost,
    canLeave,
    targetIndex: toTile ? tileIndex(toTile, width) : -1,
    toTile,
    tileBestCost: new Float64Array(tileCount).fill(Number.POSITIVE_INFINITY),
    tileBestTurns: new Int32Array(tileCount),
    bestCost: new Float64Array(stateCount).fill(Number.POSITIVE_INFINITY),
    bestTurns: new Int32Array(stateCount),
    cameFrom: new Int32Array(stateCount).fill(-1),
    heap,
    nextOrder
  }
}

function runSearch({ starts, map, canPass, getStepCost, canLeave, maxCost, toTile = null }) {
  const ctx = createSearchContext({ starts, map, canPass, getStepCost, canLeave, toTile })
  const current = { state: 0, tileIdx: 0, dir: -1, cost: 0, turns: 0 }

  while (ctx.heap.size > 0) {
    const popped = ctx.heap.pop()
    const isStart = popped.state < 0
    const tileIdx = isStart
      ? tileIndex(starts[-popped.state - 1].tile, ctx.width)
      : popped.state >> 3

    if (tileIdx === ctx.targetIndex) {
      return { ...ctx, reachedState: popped.state }
    }
    if (!isStart && isStaleState(popped.state, tileIdx, popped.cost, popped.turns, ctx)) {
      continue
    }
    if (popped.cost <= maxCost) {
      current.state = popped.state
      current.tileIdx = tileIdx
      current.dir = isStart ? -1 : popped.state & 7
      current.cost = popped.cost
      current.turns = popped.turns
      expandNeighbors(current, ctx)
    }
  }

  return { ...ctx, reachedState: null }
}

function findOptimalDirAtTile(bestCost, bestTurns, uIdx, tCost, tTurns, preferredDir) {
  const base = uIdx << 3
  const preferred = base | preferredDir
  if (bestCost[preferred] === tCost && bestTurns[preferred] === tTurns) {
    return { state: preferred, addedTurns: 0 }
  }
  for (let dir = 0; dir < 8; dir += 1) {
    const state = base | dir
    if (bestCost[state] === tCost && bestTurns[state] === tTurns) {
      return { state, addedTurns: 1 }
    }
  }
  return null
}

function buildStartIndexByTile(starts, width, tileCount) {
  const byTile = new Int32Array(tileCount).fill(-1)
  for (let i = 0; i < starts.length; i += 1) {
    const idx = tileIndex(starts[i].tile, width)
    const prev = byTile[idx]
    if (prev === -1 || starts[i].cost < starts[prev].cost) {
      byTile[idx] = i
    }
  }
  return byTile
}

function isBetterCandidate(cost, turns, best) {
  return cost < best.cost || (cost === best.cost && turns < best.turns)
}

function considerStartNeighbor(sIdx, uTile, toTile, tree, canLeaveTarget, best) {
  const startCost = tree.starts[sIdx].cost
  if (startCost > tree.maxCost) {
    return
  }
  const nextCost = startCost + tree.getStepCost(uTile, toTile, startCost)
  if (isBetterCandidate(nextCost, 0, best) && canLeaveTarget(uTile, toTile, nextCost)) {
    best.kind = 'step'
    best.state = -(sIdx + 1)
    best.cost = nextCost
    best.turns = 0
  }
}

function considerTreeNeighbor(uIdx, stepDir, uTile, toTile, tree, canLeaveTarget, best) {
  const tCost = tree.tileBestCost[uIdx]
  if (!Number.isFinite(tCost) || tCost > tree.maxCost) {
    return
  }
  const tTurns = tree.tileBestTurns[uIdx]
  const nextCost = tCost + tree.getStepCost(uTile, toTile, tCost)
  if (nextCost > best.cost || (nextCost === best.cost && tTurns >= best.turns)) {
    return
  }

  const match = findOptimalDirAtTile(tree.bestCost, tree.bestTurns, uIdx, tCost, tTurns, stepDir)
  if (!match) {
    return
  }
  const nextTurns = tTurns + match.addedTurns
  if (isBetterCandidate(nextCost, nextTurns, best) && canLeaveTarget(uTile, toTile, nextCost)) {
    best.kind = 'step'
    best.state = match.state
    best.cost = nextCost
    best.turns = nextTurns
  }
}

function findBestArrival(toTile, tree, canLeaveTarget) {
  const { width, height, starts, startIndexByTile, tileGrid } = tree
  const toIdx = tileIndex(toTile, width)
  const best = {
    kind: null,
    state: null,
    cost: Number.POSITIVE_INFINITY,
    turns: Number.POSITIVE_INFINITY
  }

  const ownStartIdx = startIndexByTile[toIdx]
  if (ownStartIdx >= 0) {
    best.kind = 'start'
    best.state = -(ownStartIdx + 1)
    best.cost = starts[ownStartIdx].cost
    best.turns = 0
    if (best.cost === 0) {
      return best
    }
  }

  for (let stepDir = 0; stepDir < 8; stepDir += 1) {
    const ux = toTile.x - DIR_X[stepDir]
    const uy = toTile.y - DIR_Y[stepDir]
    if (ux < 0 || uy < 0 || ux >= width || uy >= height) {
      continue
    }
    const uIdx = uy * width + ux
    const uTile = tileGrid[uIdx]
    const sIdx = startIndexByTile[uIdx]
    if (sIdx >= 0) {
      considerStartNeighbor(sIdx, uTile, toTile, tree, canLeaveTarget, best)
    }
    considerTreeNeighbor(uIdx, stepDir, uTile, toTile, tree, canLeaveTarget, best)
  }

  return best.kind ? best : null
}

export function buildRouteTree({
  fromTile,
  starts = [{ tile: fromTile, cost: 0 }],
  map,
  isBlocked = () => false,
  canPass = (tile) => map.isPassable(tile) && !isBlocked(tile),
  getStepCost = () => 1,
  canLeave = () => true,
  maxCost = Number.POSITIVE_INFINITY
}) {
  const startsOnMap = starts.filter(({ tile }) => map.inBounds(tile))
  const startIndexByTile = buildStartIndexByTile(startsOnMap, map.width, map.width * map.height)
  if (startsOnMap.length === 0) {
    return { pathTo: () => null }
  }

  const result = runSearch({
    starts: startsOnMap,
    map,
    canPass,
    getStepCost,
    canLeave,
    maxCost
  })
  const tree = {
    width: map.width,
    height: map.height,
    starts: startsOnMap,
    startIndexByTile,
    maxCost,
    getStepCost,
    ...result
  }

  return {
    pathTo(toTile, { canEndOn = map.isPassable, canLeave: canLeaveTarget = canLeave } = {}) {
      if (!map.inBounds(toTile)) {
        return null
      }
      const toIdx = tileIndex(toTile, map.width)
      const isStart = startIndexByTile[toIdx] >= 0
      if (!isStart && !canEndOn(toTile)) {
        return null
      }
      const arrival = findBestArrival(toTile, tree, canLeaveTarget)
      if (!arrival) {
        return null
      }
      if (arrival.kind === 'start') {
        return [{ x: toTile.x, y: toTile.y }]
      }
      return reconstructPathFromState(
        tree.cameFrom,
        arrival.state,
        startsOnMap,
        tree.tileGrid,
        toTile
      )
    }
  }
}

export function findPath({
  fromTile,
  toTile,
  map,
  canEndOn = map.isPassable,
  isBlocked = () => false,
  canPass = (tile) => map.isPassable(tile) && !isBlocked(tile),
  getStepCost = () => 1,
  canLeave = () => true
}) {
  if (!map.inBounds(fromTile) || !map.inBounds(toTile)) {
    return null
  }

  if (sameTile(fromTile, toTile)) {
    return [fromTile]
  }

  if (!canEndOn(toTile)) {
    return null
  }

  const starts = [{ tile: fromTile, cost: 0 }]
  const result = runSearch({
    starts,
    map,
    canPass,
    getStepCost,
    canLeave,
    maxCost: Number.POSITIVE_INFINITY,
    toTile
  })
  if (result.reachedState === null) {
    return null
  }
  return reconstructPathFromState(result.cameFrom, result.reachedState, starts, result.tileGrid)
}

export function findPaths({
  fromTile,
  starts = [{ tile: fromTile, cost: 0 }],
  toTiles,
  map,
  canEndOn = map.isPassable,
  isBlocked = () => false,
  canPass = (tile) => map.isPassable(tile) && !isBlocked(tile),
  getStepCost = () => 1,
  canLeave = () => true,
  maxCost = Number.POSITIVE_INFINITY
}) {
  const tree = buildRouteTree({
    fromTile,
    starts,
    map,
    isBlocked,
    canPass,
    getStepCost,
    canLeave,
    maxCost
  })
  return toTiles.map((toTile) => tree.pathTo(toTile, { canEndOn, canLeave }))
}
