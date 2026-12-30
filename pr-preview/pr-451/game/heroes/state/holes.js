import { sameTile } from '../../../engine/tile-utils.js'

export const holesSlice = {
  key: 'holes',
  initial: () => [],
  on: {
    'fact.hole.dug': (holes, { tile }) => [...holes, tile]
  }
}

export function holeTiles(state) {
  return state.holes
}

export function isHoleAt(state, tile) {
  return state.holes.some((hole) => sameTile(hole, tile))
}
