export const PUZZLE_COLUMNS = 19
export const PUZZLE_ROWS = 17
export const PIECE_COLUMNS = 8
export const PIECE_ROWS = 6

const PIECE_COUNT = PIECE_COLUMNS * PIECE_ROWS
const BORDER_WITHOUT_GRAIL = 9
const CROSS_OFFSETS = [-2, -1, 0, 1, 2]
const MIDDLE = Object.freeze({
  column: (PUZZLE_COLUMNS - 1) / 2,
  row: (PUZZLE_ROWS - 1) / 2
})
// Sharing no factor with the ring's 24, 16 or 8 pieces, a step visits them all, out of order.
const STEPS_FROM_THE_OUTER_RING = [7, 5, 3]

const ringOf = (piece) => {
  const column = piece % PIECE_COLUMNS
  const row = Math.floor(piece / PIECE_COLUMNS)
  return Math.min(column, row, PIECE_COLUMNS - 1 - column, PIECE_ROWS - 1 - row)
}

const PIECES_IN_ORDER = Object.freeze(
  STEPS_FROM_THE_OUTER_RING.flatMap((step, ring) => {
    const pieces = Array.from({ length: PIECE_COUNT }, (_, piece) => piece).filter(
      (piece) => ringOf(piece) === ring
    )
    return pieces.map((_, index) => pieces[(index * step) % pieces.length])
  })
)

// Fitted to the known counts for 2 to 47 obelisks: see docs/notes/2026-12-26-grail.md.
export function uncoveredPieceCount(visited, obelisks) {
  if (visited === 0) {
    return 0
  }
  const extra = ((PIECE_COUNT - obelisks) * visited * (visited + obelisks)) / (2 * obelisks ** 2)
  return visited + Math.floor(extra)
}

function pieceOver({ column, row }) {
  const pieceColumn = Math.floor(((column + 0.5) * PIECE_COLUMNS) / PUZZLE_COLUMNS)
  const pieceRow = Math.floor(((row + 0.5) * PIECE_ROWS) / PUZZLE_ROWS)
  return pieceRow * PIECE_COLUMNS + pieceColumn
}

const pickOne = (options, random) => options[Math.floor(random() * options.length)]

function tilesToBuryIn({ map, isFree }) {
  const tiles = []
  for (let y = BORDER_WITHOUT_GRAIL; y < map.height - BORDER_WITHOUT_GRAIL; y += 1) {
    for (let x = BORDER_WITHOUT_GRAIL; x < map.width - BORDER_WITHOUT_GRAIL; x += 1) {
      if (isFree({ x, y })) {
        tiles.push({ x, y })
      }
    }
  }
  return tiles
}

export function buryGrail({ chosenTile, map, isFree, random }) {
  const tile = chosenTile ?? pickOne(tilesToBuryIn({ map, isFree }), random)
  if (!tile) {
    return null
  }
  return {
    tile,
    crossOffset: { x: pickOne(CROSS_OFFSETS, random), y: pickOne(CROSS_OFFSETS, random) }
  }
}

function terrainsAround({ tile, cross, map }) {
  return Array.from({ length: PUZZLE_COLUMNS * PUZZLE_ROWS }, (_, index) => {
    const x = tile.x - cross.column + (index % PUZZLE_COLUMNS)
    const y = tile.y - cross.row + Math.floor(index / PUZZLE_COLUMNS)
    return map.getTerrainType({ x, y })?.name ?? null
  })
}

const uncoveredPiecesOf = ({ visited, obelisks }) =>
  PIECES_IN_ORDER.slice(0, uncoveredPieceCount(visited, obelisks))

const crossOf = ({ crossOffset }) => ({
  column: MIDDLE.column + crossOffset.x,
  row: MIDDLE.row + crossOffset.y
})

export function isCrossUncovered({ grail, visited, obelisks }) {
  return (
    grail !== null && uncoveredPiecesOf({ visited, obelisks }).includes(pieceOver(crossOf(grail)))
  )
}

export function puzzleMap({ grail, map, visited, obelisks }) {
  const uncoveredPieces = uncoveredPiecesOf({ visited, obelisks })
  if (!grail) {
    return { terrains: [], uncoveredPieces, cross: null }
  }
  const cross = crossOf(grail)
  return {
    terrains: terrainsAround({ tile: grail.tile, cross, map }),
    uncoveredPieces,
    cross: isCrossUncovered({ grail, visited, obelisks }) ? cross : null
  }
}
