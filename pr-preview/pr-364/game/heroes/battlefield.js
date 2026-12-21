// The battlefield: 15 columns by 11 rows of hexes, the attacker on the left and the
// defender on the right. Rows and columns count from 0 here. Past each side there is an edge
// column, -1 and 15, where only the back half of a double-wide creature can stand.
export const BATTLEFIELD_COLUMNS = 15
export const BATTLEFIELD_ROWS = 11
export const EDGE_COLUMNS = [-1, BATTLEFIELD_COLUMNS]

// Where an army's stacks start, by how many stacks it has. Empty army slots take no place: three stacks stand as three.
const START_ROWS_BY_STACK_COUNT = [
  [],
  [5],
  [2, 8],
  [2, 5, 8],
  [0, 4, 6, 10],
  [0, 2, 5, 8, 10],
  [0, 2, 4, 6, 8, 10],
  [0, 2, 4, 5, 6, 8, 10]
]

const START_COLUMN_BY_SIDE = { attacker: 0, defender: BATTLEFIELD_COLUMNS - 1 }

export function getStartHexes({ side, stackCount }) {
  const column = START_COLUMN_BY_SIDE[side]
  return (START_ROWS_BY_STACK_COUNT[stackCount] ?? []).map((row) => ({ row, column }))
}

const hexesOf = (pairs) => pairs.map(([row, column]) => ({ row, column }))

// In a creature bank the hero's army stands in the middle, each army slot on its own hex, and the
// guards around it; a double-wide guard stands one column further left.
const BANK_START_HEXES = {
  attacker: hexesOf([
    [3, 5],
    [3, 9],
    [5, 4],
    [5, 7],
    [5, 10],
    [7, 5],
    [7, 9]
  ]),
  defender: hexesOf([
    [0, 14],
    [10, 14],
    [10, 1],
    [0, 1],
    [5, 14]
  ])
}

export function getBankStartHex({ side, index, doubleWide }) {
  const hex = BANK_START_HEXES[side][index]
  return doubleWide && side === 'defender' ? { ...hex, column: hex.column - 1 } : hex
}

// The war machines stand in their side's first column, on rows the armies never start on.
const WAR_MACHINE_ROWS = { AMMO_CART: 1, BALLISTA: 3, CATAPULT: 7, FIRST_AID_TENT: 9 }

export const getWarMachineHex = ({ side, slot }) => ({
  row: WAR_MACHINE_ROWS[slot],
  column: START_COLUMN_BY_SIDE[side]
})

export const isOnBattlefield = ({ row, column }) =>
  row >= 0 && row < BATTLEFIELD_ROWS && column >= 0 && column < BATTLEFIELD_COLUMNS

export const isOnBattlefieldOrEdge = ({ row, column }) =>
  row >= 0 && row < BATTLEFIELD_ROWS && column >= -1 && column <= BATTLEFIELD_COLUMNS

// A double-wide creature stands on its hex and the one behind it: the attacker's back half is on
// its left, the defender's on its right.
export function getOccupiedHexes({ hex, doubleWide, side }) {
  if (!doubleWide) {
    return [hex]
  }

  return [hex, { row: hex.row, column: hex.column + (side === 'attacker' ? -1 : 1) }]
}

export function getFrontHexFor({ hex, side }) {
  return { row: hex.row, column: hex.column + (side === 'attacker' ? 1 : -1) }
}

export const hexKey = ({ row, column }) => `${row},${column}`

export const isSameHex = (a, b) => a.row === b.row && a.column === b.column

// Even rows sit half a hex to the right, so their diagonal neighbours are shifted right too.
export function getHexNeighbours({ row, column }, { withEdges = false } = {}) {
  const diagonalShift = row % 2 === 0 ? 1 : -1
  return [
    { row, column: column - 1 },
    { row, column: column + 1 },
    ...[row - 1, row + 1].flatMap((nextRow) => [
      { row: nextRow, column },
      { row: nextRow, column: column + diagonalShift }
    ])
  ].filter(withEdges ? isOnBattlefieldOrEdge : isOnBattlefield)
}

// Null past the edge columns.
export function getHexNeighbourOnSide({ row, column }, side) {
  const leftColumn = row % 2 === 0 ? column : column - 1
  const neighbour = {
    left: { row, column: column - 1 },
    right: { row, column: column + 1 },
    'top-left': { row: row - 1, column: leftColumn },
    'top-right': { row: row - 1, column: leftColumn + 1 },
    'bottom-left': { row: row + 1, column: leftColumn },
    'bottom-right': { row: row + 1, column: leftColumn + 1 }
  }[side]
  return neighbour && isOnBattlefieldOrEdge(neighbour) ? neighbour : null
}

// In hex widths and heights, in the game's order of sides, which
// settles ties.
const SIDE_OFFSETS = [
  ['top-left', { x: -0.5, y: -0.75 }],
  ['top-right', { x: 0.5, y: -0.75 }],
  ['right', { x: 1, y: 0 }],
  ['bottom-right', { x: 0.5, y: 0.75 }],
  ['bottom-left', { x: -0.5, y: 0.75 }],
  ['left', { x: -1, y: 0 }]
]

// `point` is an offset from the hex's centre.
export function findNearestHexSide({ point, hexSize, sides }) {
  let nearest = null
  let nearestDistance = Number.POSITIVE_INFINITY
  for (const [side, offset] of SIDE_OFFSETS) {
    if (!sides.includes(side)) {
      continue
    }

    const distance =
      (offset.x * hexSize.width - point.x) ** 2 + (offset.y * hexSize.height - point.y) ** 2
    if (distance < nearestDistance) {
      nearest = side
      nearestDistance = distance
    }
  }
  return nearest
}

export function getHexDistance(from, to) {
  const toCube = ({ row, column }) => ({ q: column - (row + (row % 2)) / 2, r: row })
  const a = toCube(from)
  const b = toCube(to)
  const dq = a.q - b.q
  const dr = a.r - b.r
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2
}

// The edge columns count too: a back half standing there is in the area.
export function getAreaHexes(center, { from, to }) {
  const hexes = []
  for (let row = 0; row < BATTLEFIELD_ROWS; row += 1) {
    for (let column = -1; column <= BATTLEFIELD_COLUMNS; column += 1) {
      const distance = getHexDistance(center, { row, column })
      if (distance >= from && distance <= to) {
        hexes.push({ row, column })
      }
    }
  }
  return hexes
}

// A hex the walk `stopsAt` can be reached but not walked on from, unless the walk starts there.
function walkFrom({ from, isFree, maxSteps = Number.POSITIVE_INFINITY, stopsAt = () => false }) {
  const steps = new Map([[hexKey(from), { hex: from, steps: 0, previous: null }]])
  const queue = [from]
  while (queue.length > 0) {
    const current = queue.shift()
    const { steps: currentSteps } = steps.get(hexKey(current))
    if (currentSteps >= maxSteps || (currentSteps > 0 && stopsAt(current))) {
      continue
    }

    for (const next of getHexNeighbours(current)) {
      if (steps.has(hexKey(next)) || !isFree(next)) {
        continue
      }

      steps.set(hexKey(next), { hex: next, steps: currentSteps + 1, previous: current })
      queue.push(next)
    }
  }
  return steps
}

export function findHexPath({ from, to, isFree, maxSteps, stopsAt }) {
  const reached = walkFrom({ from, isFree, maxSteps, stopsAt })
  if (!reached.has(hexKey(to)) || isSameHex(to, from)) {
    return null
  }

  const path = []
  for (let hex = to; !isSameHex(hex, from); hex = reached.get(hexKey(hex)).previous) {
    path.unshift(hex)
  }
  return path
}

export function getReachableHexes({ from, speed, flying, isFree, stopsAt }) {
  if (flying) {
    return Array.from({ length: BATTLEFIELD_ROWS }, (_, row) =>
      Array.from({ length: BATTLEFIELD_COLUMNS }, (_, column) => ({ row, column }))
    )
      .flat()
      .filter((hex) => !isSameHex(hex, from) && isFree(hex) && getHexDistance(from, hex) <= speed)
  }

  return [...walkFrom({ from, isFree, maxSteps: speed, stopsAt }).values()]
    .filter(({ steps }) => steps > 0)
    .map(({ hex }) => hex)
}

const OPPOSITE_SIDES = {
  left: 'right',
  right: 'left',
  'top-left': 'bottom-right',
  'top-right': 'bottom-left',
  'bottom-left': 'top-right',
  'bottom-right': 'top-left'
}

// Null past the edge columns or the top and bottom rows.
export function getHexBeyond(from, through) {
  const side = Object.keys(OPPOSITE_SIDES).find((option) => {
    const neighbour = getHexNeighbourOnSide(through, option)
    return neighbour && isSameHex(neighbour, from)
  })
  return side ? getHexNeighbourOnSide(through, OPPOSITE_SIDES[side]) : null
}
