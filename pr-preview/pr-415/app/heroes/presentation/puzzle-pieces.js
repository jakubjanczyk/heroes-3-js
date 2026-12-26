import {
  PIECE_COLUMNS,
  PIECE_ROWS,
  PUZZLE_COLUMNS,
  PUZZLE_ROWS
} from '../../../game/heroes/puzzle-map.js'

const UNITS_PER_TILE = 10
const PIECE_WIDTH = (PUZZLE_COLUMNS * UNITS_PER_TILE) / PIECE_COLUMNS
const PIECE_HEIGHT = (PUZZLE_ROWS * UNITS_PER_TILE) / PIECE_ROWS
const CORNER_SHIFT = 0.22
const EDGE_BEND = 0.24

// Between -1 and 1, and always the same for the same numbers, so neighbours share their edges.
function wobble(...seeds) {
  const mixed = Math.sin(
    seeds.reduce((sum, seed, index) => sum + (seed + 1) * (index * 57 + 13), 0)
  )
  return (mixed * 43758.5453 - Math.floor(mixed * 43758.5453)) * 2 - 1
}

const point = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`

function corner(column, row) {
  const isOnSide = column === 0 || column === PIECE_COLUMNS
  const isOnTopOrBottom = row === 0 || row === PIECE_ROWS
  return {
    x: (column + (isOnSide ? 0 : wobble(column, row, 1) * CORNER_SHIFT)) * PIECE_WIDTH,
    y: (row + (isOnTopOrBottom ? 0 : wobble(column, row, 2) * CORNER_SHIFT)) * PIECE_HEIGHT
  }
}

function edge(from, to, { bends, seeds }) {
  const start = corner(...from)
  const end = corner(...to)
  if (!bends) {
    return [start, end]
  }
  const across = { x: start.y - end.y, y: end.x - start.x }
  const bendAt = (share, seed) => {
    const bend = wobble(...seeds, seed) * EDGE_BEND
    return {
      x: start.x + (end.x - start.x) * share + across.x * bend,
      y: start.y + (end.y - start.y) * share + across.y * bend
    }
  }
  return [start, bendAt(0.35, 3), bendAt(0.7, 4), end]
}

const horizontalEdge = (column, row) =>
  edge([column, row], [column + 1, row], {
    bends: row > 0 && row < PIECE_ROWS,
    seeds: [column, row, 5]
  })

const verticalEdge = (column, row) =>
  edge([column, row], [column, row + 1], {
    bends: column > 0 && column < PIECE_COLUMNS,
    seeds: [column, row, 6]
  })

function piecePath(piece) {
  const column = piece % PIECE_COLUMNS
  const row = Math.floor(piece / PIECE_COLUMNS)
  const outline = [
    ...horizontalEdge(column, row),
    ...verticalEdge(column + 1, row),
    ...horizontalEdge(column, row + 1).reverse(),
    ...verticalEdge(column, row).reverse()
  ]
  return `M${outline.map(({ x, y }) => point(x, y)).join('L')}Z`
}

export const PUZZLE_PIECE_PATHS = Object.freeze(
  Array.from({ length: PIECE_COLUMNS * PIECE_ROWS }, (_, piece) => piecePath(piece))
)
