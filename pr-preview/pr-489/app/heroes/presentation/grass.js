function variation(x, y) {
  const seed = Math.imul(y + 1, 2654435761) ^ Math.imul(x + 1, 1597334677)
  const mixed = Math.imul(seed ^ (seed >>> 16), 2246822507)
  return (mixed ^ (mixed >>> 13)) >>> 0
}

function addDetails(tile, makeElement, x, y, width, height) {
  for (let row = y; row < y + height; row++) {
    for (let column = x; column < x + width; column++) {
      const sample = variation(column, row)
      if (sample % 6 !== 0) continue
      const mark = makeElement('div')
      mark.className = 'grass-wear'
      mark.style.left = `${(column - x) * 32 + ((sample >>> 5) % 9)}px`
      mark.style.top = `${(row - y) * 32 + ((sample >>> 9) % 16)}px`
      mark.style.setProperty('--wear-x', `${-24 * ((sample >>> 16) % 12)}px`)
      tile.appendChild(mark)
    }
  }
}

// A ridge can span several terrain rectangles. Clip the same drawing to each.
function addRidges(tile, makeElement, x, y, width, height) {
  const blockWidth = 160
  const blockHeight = 128
  const startX = Math.floor((x * 32 - 72) / blockWidth)
  const startY = Math.floor((y * 32 - 36) / blockHeight)
  for (let by = startY; by * blockHeight < (y + height) * 32 + 36; by++) {
    for (let bx = startX; bx * blockWidth < (x + width) * 32 + 72; bx++) {
      const sample = variation(bx + 671, by + 9)
      if (sample % 4 === 0) continue
      const left = bx * blockWidth - x * 32 + ((sample >>> 4) % blockWidth) - 72
      const top = by * blockHeight - y * 32 + ((sample >>> 12) % blockHeight) - 36
      if (left >= width * 32 || left + 144 <= 0 || top >= height * 32 || top + 72 <= 0) continue
      const ridge = makeElement('div')
      ridge.className = `grass-ridge grass-ridge--${'abcdef'[(sample >>> 20) % 6]}`
      ridge.style.left = `${left}px`
      ridge.style.top = `${top}px`
      tile.appendChild(ridge)
    }
  }
}

export function drawGrass(tile, makeElement, { x, y, width, height }) {
  for (let row = y; row < y + height; row++) {
    const strip = makeElement('div')
    strip.className = `grass-strip grass-strip--${1 + (variation(15, row) % 4)}`
    strip.style.setProperty('--grass-x', `${(variation(0, row) % 1024) - x * 32}px`)
    tile.appendChild(strip)
  }
  addRidges(tile, makeElement, x, y, width, height)
  addDetails(tile, makeElement, x, y, width, height)
}
