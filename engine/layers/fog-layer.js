import {
  clearLayerContainer,
  compactMap,
  forEachTileRun,
  getLayerElementFactory,
  setTileSpan
} from './dom-layer-utils.js'
import { getMapCenteredOrigin, getTileTopLeft } from './layout.js'

// Store fog as rows of covered intervals. Only rows crossing the newly revealed
// tiles need to change. Keep the mask local so updates never read stale game state.
export function renderFogLayer({ container, map, isExplored, createElement }) {
  const makeElement = getLayerElementFactory(createElement)
  clearLayerContainer(container)
  const origin = getMapCenteredOrigin()
  const compact = compactMap(map)
  const rows = new Array(map.height)

  function draw(y) {
    const { covered, elements } = rows[y]
    for (const element of elements) element.remove()
    elements.length = 0
    forEachTileRun(
      map,
      (x) => covered[x],
      (start, width, hidden) => {
        if (!hidden) return
        const cover = makeElement('div')
        const topLeft = getTileTopLeft({ map, tile: { x: start, y }, origin })
        cover.className = 'fog-tile'
        cover.style.transform = `translate(${topLeft.x}px, ${topLeft.y}px)`
        setTileSpan(cover, map, start, y, width)
        container.appendChild(cover)
        if (compact) elements.push(cover)
        else elements[start] = cover
      }
    )
  }

  for (let y = 0; y < map.height; y += 1) {
    const covered = new Uint8Array(map.width)
    for (let x = 0; x < map.width; x++) {
      if (!isExplored({ x, y })) covered[x] = 1
    }
    rows[y] = { covered, elements: [] }
    draw(y)
  }

  return (tiles) => {
    const dirty = new Set()
    for (const { x, y } of tiles) {
      const row = rows[y]
      if (!row?.covered[x]) continue
      row.covered[x] = 0
      if (compact) dirty.add(y)
      else {
        row.elements[x].remove()
        row.elements[x] = null
      }
    }
    for (const y of dirty) draw(y)
  }
}
