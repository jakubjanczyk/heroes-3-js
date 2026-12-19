// Horizontal centre, ground line and width in the 1000 by 468 landscape.
const sites = {
  GRIFFIN_BASTION: [62, 165, 40],
  GRIFFIN_TOWER: [118.5, 183, 237],
  BARRACKS: [291.5, 200, 127],
  GUARDHOUSE: [404, 215, 108],
  ARCHERS_TOWER: [508, 234, 110],
  PORTAL_OF_GLORY: [565.5, 65, 161],
  CASTLE: [825, 239, 222],
  LIGHTHOUSE: [693.5, 257, 49],
  SHIPYARD: [636, 268, 50],
  MAGE_GUILD_1: [961.5, 273, 61],
  TAVERN: [58, 465, 116],
  TOWN_HALL: [153.5, 434, 249],
  TRAINING_GROUNDS: [393, 371, 302],
  STABLES: [556.5, 405, 151],
  BLACKSMITH: [439.5, 449, 185],
  MONASTERY: [811, 350, 146],
  RESOURCE_SILO: [657, 419, 66],
  MARKETPLACE: [730.5, 451, 395],
  VILLAGE_HALL: [163, 425, 152],
  FORT: [834, 235, 125],
  CITADEL: [834, 235, 145],
  BROTHERHOOD_OF_THE_SWORD: [584, 266, 57]
}

function shade(x, y, width, height, opacity = 0.78) {
  return [x, y, width, height, opacity].join(' ')
}

function groundShadow(site) {
  const [x, y, w] = sites[site]
  switch (site) {
    case 'GRIFFIN_TOWER':
    case 'GRIFFIN_BASTION':
    case 'GUARDHOUSE':
    case 'ARCHERS_TOWER':
    case 'BARRACKS':
    case 'CASTLE':
    case 'PORTAL_OF_GLORY':
      return []
    case 'TRAINING_GROUNDS':
      return [shade(x - 46, y - 22, 102, 13), shade(x + 27, y - 23, 75, 12)]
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
  buildings.style.setProperty('--castle-shadows', active.flatMap(groundShadow).join(','))
  buildings.style.setProperty(
    '--castle-street',
    active.filter((site) => ['TAVERN', 'TOWN_HALL', 'BLACKSMITH'].includes(site)).join(' ') ||
      'none'
  )
}

export function castleSite(buildingId) {
  const art = buildingId
    .replace(/^UPG_/, '')
    .replace(/^MAGE_GUILD_\d$/, 'MAGE_GUILD_1')
    .replace(/^(CITY_HALL|CAPITOL)$/, 'TOWN_HALL')
  return sites[art] && art
}

export function castleBuilding(document, buildingId) {
  const art = castleSite(buildingId)
  const [center, ground, width] = sites[art]
  const button = document.createElement('button')
  button.type = 'button'
  button.dataset.castleArt = art
  button.style.zIndex = String(ground)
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
