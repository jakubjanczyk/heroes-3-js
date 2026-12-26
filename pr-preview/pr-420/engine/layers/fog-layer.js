import { tileKey } from '../tile-utils.js'
import { clearLayerContainer, getLayerElementFactory } from './dom-layer-utils.js'
import { getMapCenteredOrigin, getTileTopLeft } from './layout.js'

function createCover({ map, tile, makeElement }) {
  const coverEl = makeElement('div')
  const topLeft = getTileTopLeft({ map, tile, origin: getMapCenteredOrigin() })
  coverEl.className = 'fog-tile'
  coverEl.style.transform = `translate(${topLeft.x}px, ${topLeft.y}px)`
  coverEl.dataset.x = String(tile.x)
  coverEl.dataset.y = String(tile.y)
  return coverEl
}

// Covers every tile `isExplored` turns down. Returns the covers by tile key, so revealing a tile
// later only removes its own.
export function renderFogLayer({ container, map, isExplored, createElement }) {
  clearLayerContainer(container)
  const covers = new Map()
  const tiles = []

  for (let y = 0; y < map.height; y += 1) {
    for (let x = 0; x < map.width; x += 1) {
      const tile = { x, y }
      if (!isExplored(tile)) {
        tiles.push(tile)
      }
    }
  }

  coverFogTiles({ covers, container, map, tiles, createElement })
  return covers
}

export function coverFogTiles({ covers, container, map, tiles, createElement }) {
  const makeElement = getLayerElementFactory(createElement)
  for (const tile of tiles) {
    const coverEl = createCover({ map, tile, makeElement })
    container.appendChild(coverEl)
    covers.set(tileKey(tile), coverEl)
  }
}

export function revealFogTiles(covers, tiles) {
  for (const tile of tiles) {
    const key = tileKey(tile)
    covers.get(key)?.remove()
    covers.delete(key)
  }
}
