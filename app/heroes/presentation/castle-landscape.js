// Horizontal centre, ground line and width in the 1000 by 468 landscape.
const sites = {
  VILLAGE_HALL: [240, 446, 163],
  TOWN_HALL: [240, 446, 224],
  FORT: [814, 186, 167],
  CITADEL: [814, 186, 192],
  CASTLE: [814, 186, 222],
  TAVERN: [67, 442, 122],
  BROTHERHOOD_OF_THE_SWORD: [83, 327, 90],
  BLACKSMITH: [458, 443, 193],
  MARKETPLACE: [746, 447, 288],
  RESOURCE_SILO: [936, 432, 76],
  MAGE_GUILD_1: [956, 178, 57],
  SHIPYARD: [598, 226, 98],
  LIGHTHOUSE: [673, 215, 34],
  STABLES: [580, 306, 215],
  GRIFFIN_BASTION: [120, 185, 91],
  GUARDHOUSE: [364, 213, 116],
  ARCHERS_TOWER: [461, 210, 67],
  GRIFFIN_TOWER: [121, 143, 148],
  BARRACKS: [258, 211, 96],
  MONASTERY: [847, 294, 176],
  TRAINING_GROUNDS: [290, 309, 248],
  PORTAL_OF_GLORY: [525, 94, 86]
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

export function loadCastleLandscape(document, onLoad, onError) {
  const preload = document.getElementById('castle-preload')
  if (!preload) return null

  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = preload.href
  link.fetchPriority = 'low'
  link.onload = onLoad
  link.onerror = () => {
    link.remove()
    onError()
  }
  document.head.append(link)
  return link
}
