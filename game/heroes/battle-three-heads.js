import { areEnemies } from './battle-stats.js'
import { getHexNeighbours, getOccupiedHexes, isSameHex } from './battlefield.js'

const touches = (hex, other) =>
  getHexNeighbours(hex, { withEdges: true }).some((neighbour) => isSameHex(neighbour, other))

const isOnAny = (stack, hexes) =>
  getOccupiedHexes(stack).some((own) => hexes.some((hex) => isSameHex(own, hex)))

// The struck hex is the struck stack's back half when both its halves touch the striker. The heads
// beside it bite on the hexes that touch both it and the striker.
function hexesBeside(striker, struck) {
  const strikerHexes = getOccupiedHexes(striker)
  const touchesStriker = (hex) => strikerHexes.some((own) => touches(own, hex))
  const struckHex = getOccupiedHexes(struck).filter(touchesStriker).at(-1)
  if (!struckHex) {
    return []
  }
  return getHexNeighbours(struckHex, { withEdges: true }).filter(
    (hex) => touchesStriker(hex) && !strikerHexes.some((own) => isSameHex(own, hex))
  )
}

export function findStacksBeside(stacks, striker, struck) {
  const beside = hexesBeside(striker, struck)
  return stacks.filter(
    (stack) =>
      stack.count > 0 &&
      stack.id !== striker.id &&
      stack.id !== struck.id &&
      areEnemies(stack, striker) &&
      isOnAny(stack, beside)
  )
}

export function findStacksAdjacent(stacks, striker, struck) {
  const strikerHexes = getOccupiedHexes(striker)
  const around = strikerHexes.flatMap((hex) => getHexNeighbours(hex))
  return stacks.filter(
    (stack) =>
      stack.count > 0 &&
      stack.id !== striker.id &&
      stack.id !== struck.id &&
      areEnemies(stack, striker) &&
      isOnAny(stack, around)
  )
}
