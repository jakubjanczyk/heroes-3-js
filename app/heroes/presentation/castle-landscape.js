import { foreground, sites, wallSize } from './castle-sites.js'

// The ends of each span lie inside both versions of the towers.
// Left, top, width and height in town coordinates.
const walls = [
  ['GRIFFIN_TOWER', 'BARRACKS', 194, 122, 102, 62],
  ['BARRACKS', 'GUARDHOUSE', 307, 154, 98, 50],
  ['GUARDHOUSE', 'ARCHERS_TOWER', 414, 165, 96, 50]
]

function connectTowers(landscape, active) {
  landscape.replaceChildren()
  const built = active.map(baseSite)
  for (const [west, east, left, top, width, height] of walls) {
    if (!built.includes(west) || !built.includes(east)) continue
    const wall = landscape.ownerDocument.createElement('span')
    wall.dataset.castleArt = 'WALL'
    wall.style.left = `${left}px`
    wall.style.top = `${top}px`
    wall.style.transform = `scale(${width / wallSize[0]},${height / wallSize[1]})`
    if (west === 'GRIFFIN_TOWER') wall.className = 'castle-rampart'
    landscape.append(wall)
  }
}

function shade(x, y, width, height, opacity = 0.78) {
  return [x, y, width, height, opacity].join(' ')
}

function baseSite(id) {
  return id.replace(/^UPG_/, '').replace(/^(CITY_HALL|CAPITOL)$/, 'TOWN_HALL')
}

// Follow the exposed rock and treetops in the valley's 1000 × 468 coordinates.
// Only the town buttons sit behind the hillside. The portraits stay whole.
const hillside = {
  GRIFFIN_TOWER: [
    115, 99, 120, 94, 127, 92, 130, 91, 135, 94, 138, 99, 141, 103, 142, 106, 145, 110, 147, 107,
    151, 106, 154, 110, 156, 114, 157, 121, 160, 124, 163, 130, 166, 136, 168, 144, 166, 148, 169,
    154, 170, 159, 190, 159, 192, 154, 196, 151, 198, 144, 201, 145, 205, 143, 208, 140, 212, 136,
    216, 138, 219, 141, 223, 145
  ],
  FORT: [
    745, 219, 751, 213, 755, 200, 759, 190, 762, 194, 765, 185, 769, 181, 772, 189, 774, 204, 777,
    212, 780, 210, 784, 214, 785, 219, 788, 217, 791, 220, 793, 217, 797, 222, 800, 220, 803, 220,
    806, 219, 813, 222, 818, 223, 846, 223, 850, 220, 854, 221, 858, 217, 861, 219, 865, 216, 868,
    214, 871, 215, 875, 211, 879, 213, 883, 209, 887, 213, 891, 198, 894, 185, 900, 181, 902, 194,
    906, 197, 909, 210, 914, 213, 917, 211, 922, 214
  ]
}

function hillsideClip(site) {
  const edge = hillside[site === 'CITADEL' ? 'FORT' : baseSite(site)]
  if (!edge) return ''
  const [x, bottom, width, height] = sites[site]
  const points = ['0 0']
  for (let i = 0; i < edge.length; i += 2) {
    points.push(`${edge[i] - x + width / 2}px ${edge[i + 1] - bottom + height}px`)
  }
  return `polygon(${points.join(',')},100% 0)`
}

function groundShadow(site) {
  const [x, y, w] = sites[site]
  switch (baseSite(site)) {
    case 'GRIFFIN_BASTION':
      return [shade(x + 2, y, w * 1.4, 8, 0.94)]
    case 'GRIFFIN_TOWER':
      return [shade(179, 156, 94, 29, 0.56), shade(150, 122, 59, 29, 0.38)]
    case 'FORT':
    case 'CITADEL':
      return [
        shade(832, 224, 145, 22, 0.6),
        shade(784, 213, 48, 27, 0.35),
        shade(877, 216, 62, 27, 0.35)
      ]
    case 'GUARDHOUSE':
    case 'ARCHERS_TOWER':
    case 'BARRACKS':
    case 'CASTLE':
      return [shade(x, y - 2, w * 1.25, 16, 0.64)]
    case 'BROTHERHOOD_OF_THE_SWORD':
    case 'PORTAL_OF_GLORY':
      return []
    case 'TRAINING_GROUNDS':
      return [shade(x - 66, y - 8, 177, 19), shade(x + 78, y - 34, 178, 15)]
    case 'LIGHTHOUSE':
      return [shade(x + 2, y - 0.5, w * 1.14, 6)]
    case 'SHIPYARD':
      return [shade(x, y - 3, 54, 10, 0.35)]
    case 'MARKETPLACE':
      return [-0.32, 0, 0.32]
        .map((dx) => shade(x + w * dx + 5, y - w * (dx === 0 ? 0.14 : 0.108), w * 0.42, 18))
        .concat(shade(x + 5, y - 4, w * 0.42, 17))
    default:
      return [shade(x + 6, y - 3, w * 1.22, Math.max(12, w * 0.115), 0.63)]
  }
}

export function castleGround(buildings, visible) {
  const active = visible.map(({ buildingId }) => castleSite(buildingId))
  connectTowers(buildings.parentElement.querySelector('.castle-landscape'), active)
  for (const [kind, [left, top, , , depth]] of Object.entries(foreground)) {
    const layer = buildings.ownerDocument.createElement('span')
    layer.dataset.castleArt = kind
    layer.style.cssText = `left:${left}px;top:${top}px;z-index:${depth};pointer-events:none`
    buildings.append(layer)
  }
  buildings.style.setProperty('--castle-shadows', active.flatMap(groundShadow).join(','))
  buildings.style.setProperty(
    '--castle-street',
    active
      .map(baseSite)
      .filter((site) =>
        ['TAVERN', 'TOWN_HALL', 'BLACKSMITH', 'FORT', 'CITADEL', 'GRIFFIN_TOWER'].includes(site)
      )
      .join(' ') || 'none'
  )
}

export function castleSite(buildingId) {
  return Object.hasOwn(sites, buildingId) && buildingId
}

export function castleBuilding(document, buildingId) {
  const art = castleSite(buildingId)
  const [center, ground, width] = sites[art]
  const button = document.createElement('button')
  button.type = 'button'
  button.dataset.castleArt = art
  button.style.clipPath = hillsideClip(art)
  button.style.zIndex = String(art === 'BROTHERHOOD_OF_THE_SWORD' ? sites.TAVERN[1] - 1 : ground)
  button.style.left = `${center}px`
  button.style.top = `${ground}px`
  button.style.setProperty('--site-width', `${width}px`)
  return button
}

export function castlePicture(document, name) {
  const scene = document.createElement('div')
  scene.className = 'castle-scene'
  const landscape = document.createElement('div')
  landscape.className = 'castle-landscape'
  landscape.setAttribute('role', 'img')
  landscape.setAttribute('aria-label', name)
  const buildings = document.createElement('div')
  buildings.className = 'town-screen__buildings'
  scene.append(landscape, buildings)
  return scene
}
