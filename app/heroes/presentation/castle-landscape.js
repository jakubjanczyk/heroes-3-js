import { foreground, sites, wallSize } from './castle-sites.js'

const walls = [
  ['GRIFFIN_TOWER', 'BARRACKS', 152],
  ['BARRACKS', 'GUARDHOUSE', 163],
  ['GUARDHOUSE', 'ARCHERS_TOWER', 168]
]

function connectTowers(landscape, active) {
  landscape.replaceChildren()
  for (const [start, endSite, top] of walls) {
    const west = active.find((id) => baseSite(id) === start)
    const east = active.find((id) => baseSite(id) === endSite)
    if (!west || !east) continue
    const [x, , w] = sites[west]
    const [end, , width] = sites[east]
    // Tuck both ends under stone so the join survives fractional display scales.
    const left = Math.round(x + w / 2) - (start === 'GRIFFIN_TOWER' ? 40 : 16)
    const right = Math.round(end - width / 2) + 12
    const wall = landscape.ownerDocument.createElement('span')
    wall.dataset.castleArt = 'WALL'
    wall.style.left = `${left}px`
    wall.style.top = `${top}px`
    wall.style.transform = `scale(${(right - left) / wallSize[0]}, 0.5)`
    landscape.append(wall)
  }
}

function shade(x, y, width, height, opacity = 0.78) {
  return [x, y, width, height, opacity].join(' ')
}

function baseSite(id) {
  return id.replace(/^UPG_/, '').replace(/^(CITY_HALL|CAPITOL)$/, 'TOWN_HALL')
}

function groundShadow(site) {
  const [x, y, w] = sites[site]
  switch (baseSite(site)) {
    case 'GRIFFIN_BASTION':
      return [shade(x + 2, y, w * 1.4, 8, 0.94)]
    case 'GRIFFIN_TOWER':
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
      .filter((site) => ['TAVERN', 'TOWN_HALL', 'BLACKSMITH'].includes(site))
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
