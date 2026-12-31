import { prepareCastle, prepareCastleCards } from '../gradients/castle.js'
import { cardTiles, foreground, sites } from './castle-sites.js'

// The ends of each span lie inside both versions of the towers.
// Left, top, width and height in town coordinates.
const walls = [
  ['GRIFFIN_TOWER', 'BARRACKS', 194, 122, 102, 62],
  ['BARRACKS', 'GUARDHOUSE', 307, 146, 100, 54],
  ['GUARDHOUSE', 'ARCHERS_TOWER', 414, 158, 103, 54]
]

function connectTowers(landscape, active) {
  landscape.replaceChildren()
  const built = active.map(baseSite)
  for (const [west, east, left, top, width, height] of walls) {
    if (!built.includes(west) || !built.includes(east)) continue
    const wall = terrainLayer(landscape.ownerDocument, 'WALL', left, top, width, height)
    wall.style.clipPath = hillsideClip(ridge, left, top, width, height)
    landscape.append(wall)
  }
}

function terrainLayer(document, kind, left, top, width, height) {
  const layer = document.createElement('span')
  layer.dataset.castleArt = kind
  layer.style.left = `${left}px`
  layer.style.top = `${top}px`
  layer.style.setProperty('--site-width', `${width}px`)
  layer.style.setProperty('--site-height', `${height}px`)
  return layer
}

function baseSite(id) {
  return id.replace(/^UPG_/, '')
}

// Follow the exposed rock and treetops in the valley's 1000 × 468 coordinates.
const ridge = [
  194.0, 135.0, 210.0, 136.0, 214.5, 139.5, 219.5, 147.0, 225.0, 159.0, 228.5, 160.0, 231.5, 162.5,
  234.5, 160.5, 238.5, 162.0, 242.5, 165.5, 246.0, 168.5, 250.0, 168.0, 253.0, 166.5, 255.0, 165.5,
  257.5, 168.5, 260.5, 174.0, 262.0, 176.0, 265.5, 175.5, 268.5, 172.5, 272.0, 179.0, 275.5, 179.5,
  279.0, 177.0, 281.5, 176.5, 285.0, 180.0, 287.5, 183.5, 289.0, 185.0, 292.0, 186.0, 293.5, 185.0,
  295.5, 187.5, 297.0, 190.0, 299.0, 189.0, 301.0, 188.0, 306.5, 188.0, 310.0, 188.0, 314.0, 189.0,
  318.0, 189.0, 321.0, 190.0, 325.0, 187.5, 329.5, 187.0, 332.5, 190.5, 335.0, 193.5, 338.0, 192.0,
  341.5, 190.5, 344.5, 187.5, 347.5, 188.0, 351.0, 185.0, 354.0, 183.5, 356.5, 182.0, 358.5, 183.0,
  360.5, 187.5, 363.5, 189.5, 367.0, 189.0, 371.0, 191.0, 375.0, 190.5, 378.0, 193.5, 380.5, 195.5,
  384.0, 195.5, 386.5, 198.5, 390.0, 197.0, 394.0, 199.0, 397.5, 198.5, 400.5, 201.5, 404.5, 202.0,
  407.5, 204.5, 410.5, 204.0, 413.0, 207.0, 417.5, 206.5, 421.0, 207.0, 425.5, 206.0, 431.5, 200.5,
  434.5, 198.5, 439.0, 196.5, 442.0, 195.5, 446.0, 193.0, 449.0, 191.0, 451.5, 193.0, 455.5, 194.5,
  459.5, 197.5, 462.0, 200.0, 466.5, 196.0, 470.5, 194.5, 473.5, 197.0, 477.5, 200.5, 481.0, 202.5,
  485.0, 201.0, 488.0, 202.5, 493.5, 206.5, 498.5, 206.0, 501.0, 208.0, 506.0, 209.0, 509.5, 210.5,
  513.5, 210.5, 517.5, 204.0, 520.0, 197.5, 521.5, 193.5, 524.0, 190.0, 526.0, 192.5, 529.5, 200.5,
  531.5, 204.0, 540.0, 207.5
]
const hillside = {
  BARRACKS: ridge,
  GUARDHOUSE: ridge,
  ARCHERS_TOWER: ridge,
  GRIFFIN_TOWER: [
    113, 99, 120, 94, 127, 92, 130, 91, 135, 94, 138, 99, 141, 103, 142, 106, 145, 110, 147, 107,
    151, 106, 154, 110, 156, 114, 157, 121, 160, 124, 163, 130, 166, 136, 168, 144, 166, 148, 169,
    154, 171, 153, 174, 155, 177, 154, 180, 156, 182, 155, 186, 157, 188, 155, 191, 156, 192, 153,
    194, 154, 196, 151, 198, 144, 201, 145, 205, 143, 208, 140, 212, 136, 216, 138, 219, 141, 223,
    145
  ],
  FORT: [
    745, 219, 751, 213, 755, 200, 759, 190, 762, 194, 765, 185, 769, 181, 772, 189, 774, 204, 777,
    212, 780, 210, 784, 214, 785, 219, 788, 217, 791, 220, 793, 217, 797, 222, 800, 220, 803, 220,
    806, 219, 813, 222, 818, 223, 846, 223, 850, 220, 854, 221, 858, 217, 861, 219, 865, 216, 868,
    214, 871, 215, 875, 211, 879, 213, 883, 209, 887, 213, 891, 198, 894, 185, 900, 181, 902, 194,
    906, 197, 909, 210, 914, 213, 917, 211, 922, 214
  ]
}

function hillsideClip(edge, left, top, width, height) {
  if (!edge) return ''
  const points = ['0 0']
  const right = left + width
  for (let i = 2; i < edge.length; i += 2) {
    const [x1, y1, x2, y2] = edge.slice(i - 2, i + 2)
    if (x2 < left || x1 > right) continue
    // Interpolate at both boundaries so neighbouring pieces share an exact edge.
    for (const x of [Math.max(x1, left), Math.min(right, x2)]) {
      const y = y1 + ((y2 - y1) * (x - x1)) / (x2 - x1)
      const point = `${((x - left) * 100) / width}% ${((y - top) * 100) / height}%`
      if (points.at(-1) !== point) points.push(point)
    }
  }
  return `polygon(${points.join(',')},100% 0)`
}

export function castleGround(buildings, visible) {
  const active = visible.map(({ buildingId }) => buildingId)
  connectTowers(buildings.parentElement.querySelector('.castle-landscape'), active)
  addForeground(buildings)
}

function addForeground(buildings) {
  for (const [kind, [left, top, width, height, depth]] of Object.entries(foreground)) {
    const layer = terrainLayer(buildings.ownerDocument, kind, left, top, width, height)
    layer.style.zIndex = String(depth)
    buildings.append(layer)
  }
}

export function castleSite(buildingId) {
  return Object.hasOwn(sites, buildingId) && buildingId
}

export function castleBuilding(document, buildingId, x, y) {
  const button = document.createElement('button')
  button.type = 'button'
  const art = castleSite(buildingId)
  if (!art) {
    // Match the other towns' 40-unit placeholder on the 1000-wide Castle landscape.
    button.style.left = `${x * 1.25}px`
    button.style.top = `${y * 1.25}px`
    return button
  }
  return placeBuilding(button, art)
}

function placeBuilding(element, art) {
  const [center, ground, width, height] = sites[art]
  const left = Math.round(center - width / 2)
  const top = ground - height
  const edge = hillside[art === 'CITADEL' ? 'FORT' : baseSite(art)]
  element.dataset.castleArt = art
  element.style.clipPath = hillsideClip(edge, left, top, width, height)
  element.style.zIndex = String(art === 'BROTHERHOOD_OF_THE_SWORD' ? sites.TAVERN[1] - 1 : ground)
  element.style.left = `${left}px`
  element.style.top = `${top}px`
  element.style.setProperty('--site-width', `${width}px`)
  return element
}

export function castlePortrait(document, site) {
  prepareCastle(document)
  prepareCastleCards(document)
  const view = document.createElement('span')
  view.className = 'castle-backdrop'
  const layer = (id) => placeBuilding(document.createElement('span'), id)
  view.append(layer(site))
  const [center, ground, width, height] = sites[site]
  const [streetLeft, streetTop] = foreground.STREET
  if (center + width / 2 > streetLeft && ground >= streetTop) addForeground(view)
  // The Brotherhood banner shares the Tavern's roof in the town.
  const inn = site === 'BROTHERHOOD_OF_THE_SWORD'
  if (inn) view.append(layer('VILLAGE_HALL'), layer('TAVERN'))
  const [focus, base, span] = inn ? sites.TAVERN : sites[site]
  framePlot(view, focus, base, span, base - ground + height)
  return view
}

function framePlot(view, center, ground, width, height) {
  view.style.setProperty('--plot-center', `${center}px`)
  view.style.setProperty('--plot-ground', `${ground}px`)
  view.style.setProperty('--plot-width', `${width}px`)
  view.style.setProperty('--plot-height', `${height}px`)

  // Allow for a wide Fort strip and a nearly square information panel.
  // Both share the same 50% horizontal and 90% vertical anchor.
  const cropWidth = Math.min(1000, Math.max(width * 1.2, height * 6.25))
  const cropHeight = Math.min(468, Math.max(width * 1.5, height * 1.3))
  const left = Math.max(0, Math.min(center - cropWidth / 2, 1000 - cropWidth))
  const top = Math.max(0, Math.min(ground - cropHeight * 0.9, 468 - cropHeight))
  view.style.setProperty('--crop-width', `${cropWidth}px`)
  view.style.setProperty('--crop-height', `${cropHeight}px`)
  for (const { id, x, y, w, h } of cardTiles) {
    if (x + w <= left || x >= left + cropWidth || y + h <= top || y >= top + cropHeight) continue
    const tile = view.ownerDocument.createElement('span')
    tile.dataset.castleTile = id
    view.append(tile)
  }
}

export function townLandscapePicture(document, type, name) {
  const scene = document.createElement('div')
  scene.className = 'castle-scene'
  const landscape = document.createElement('div')
  landscape.className = type === 'RAMPART' ? 'rampart-landscape' : 'castle-landscape'
  if (type === 'RAMPART') landscape.dataset.rampartArt = 'LAND'
  landscape.setAttribute('role', 'img')
  landscape.setAttribute('aria-label', name)
  const buildings = document.createElement('div')
  buildings.className = 'town-screen__buildings'
  scene.append(landscape, buildings)
  return scene
}
