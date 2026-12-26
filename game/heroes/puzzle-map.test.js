import { describe, expect, test } from 'vitest'

import { uncoveredPieceCount } from './puzzle-map.js'

const countsFor = (obelisks) =>
  Array.from({ length: obelisks }, (_, index) => uncoveredPieceCount(index + 1, obelisks))

describe('pieces of the puzzle map uncovered', () => {
  test.each([
    [1, [48]],
    [2, [18, 48]],
    [4, [7, 18, 31, 48]],
    [8, [3, 8, 13, 19, 25, 32, 39, 48]],
    [16, [2, 4, 6, 9, 11, 14, 17, 20, 23, 26, 29, 33, 36, 40, 44, 48]]
  ])('with %i obelisks on the map', (obelisks, pieces) => {
    expect(countsFor(obelisks)).toEqual(pieces)
  })
})
