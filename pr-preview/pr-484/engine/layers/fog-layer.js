import { clearLayerContainer, forEachTileRun, getLayerElementFactory } from './dom-layer-utils.js'
import { getMapCenteredOrigin, getTileTopLeft } from './layout.js'

// Store fog as rows of covered intervals. Only rows crossing the changed
// tiles need to change. Keep the mask local so updates never read stale game state.
export function renderFogLayer({ container, map, isExplored, createElement }) {
  const makeElement = getLayerElementFactory(createElement)
  clearLayerContainer(container)
  const origin = getMapCenteredOrigin()
  const rows = new Array(map.height)

  function updateCoverElement(cover, start, width, y) {
    const prevStart = cover._fogStart
    const prevWidth = cover._fogWidth
    if (prevStart === start && prevWidth === width) {
      return
    }
    cover._fogStart = start
    cover._fogWidth = width
    if (prevStart !== start) {
      const topLeft = getTileTopLeft({ map, tile: { x: start, y }, origin })
      cover.style.transform = `translate(${topLeft.x}px, ${topLeft.y}px)`
    }
    if (width > 1) {
      if (prevWidth !== width) cover.style.inlineSize = `${map.tileWidth * width}px`
      if (!(prevWidth > 1)) {
        cover.style.blockSize = `${map.tileHeight}px`
        delete cover.dataset.x
        delete cover.dataset.y
      }
      return
    }
    if (prevWidth > 1) {
      cover.style.inlineSize = ''
      cover.style.blockSize = ''
    }
    cover.dataset.x = String(start)
    cover.dataset.y = String(y)
  }

  function draw(y) {
    const { covered, elements } = rows[y]
    const runs = []
    forEachTileRun(
      map,
      (x) => covered[x],
      (start, width, hidden) => {
        if (hidden) runs.push({ start, width })
      }
    )
    for (let i = 0; i < runs.length; i += 1) {
      let cover = elements[i]
      if (!cover) {
        cover = makeElement('div')
        cover.className = 'fog-tile'
        container.appendChild(cover)
        elements.push(cover)
      }
      updateCoverElement(cover, runs[i].start, runs[i].width, y)
    }
    while (elements.length > runs.length) {
      elements.pop().remove()
    }
  }

  for (let y = 0; y < map.height; y += 1) {
    const covered = new Uint8Array(map.width)
    for (let x = 0; x < map.width; x++) {
      if (!isExplored({ x, y })) covered[x] = 1
    }
    rows[y] = { covered, elements: [] }
    draw(y)
  }

  return ({ explored, covered }) => {
    const dirty = new Set()
    for (const { x, y } of explored) {
      rows[y].covered[x] = 0
      dirty.add(y)
    }
    for (const { x, y } of covered) {
      rows[y].covered[x] = 1
      dirty.add(y)
    }
    for (const y of dirty) draw(y)
  }
}
