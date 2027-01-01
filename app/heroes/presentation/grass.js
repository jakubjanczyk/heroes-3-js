function variation(x, y) {
  const seed = Math.imul(y + 1, 2654435761) ^ Math.imul(x + 1, 1597334677)
  const mixed = Math.imul(seed ^ (seed >>> 16), 2246822507)
  return (mixed ^ (mixed >>> 13)) >>> 0
}

// One patch per four-by-three block, clipped to the current terrain region.
function addWear(strip, makeElement, x, y, width) {
  for (let block = Math.floor(x / 4); block * 4 < x + width; block++) {
    const sample = variation(block, Math.floor(y / 3))
    const column = block * 4 + (sample % 4)
    if (column < x || column >= x + width || (sample >>> 2) % 3 !== y % 3) continue
    const mark = makeElement('div')
    mark.className = 'grass-wear'
    mark.style.left = `${(column - x) * 32 + ((sample >>> 5) % 9)}px`
    mark.style.top = `${(sample >>> 9) % 16}px`
    mark.style.setProperty('--wear-x', `${-24 * ((sample >>> 16) % 7)}px`)
    strip.appendChild(mark)
  }
}

// Separate regions share a strip origin for each map row.
export function drawGrass(tile, makeElement, { x, y, width, height }) {
  for (let row = y; row < y + height; row++) {
    const strip = makeElement('div')
    strip.className = `grass-strip grass-strip--${1 + (row % 4)}`
    strip.style.setProperty('--grass-x', `${(variation(0, row) % 1024) - x * 32}px`)
    addWear(strip, makeElement, x, row, width)
    tile.appendChild(strip)
  }
}
