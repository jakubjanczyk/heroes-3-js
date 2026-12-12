// The painted scene is 1000 by 468. Upgrades share the site of the base building.
const sites = {
  VILLAGE_HALL: [98, 287, 236, 164],
  FORT: [708, 24, 219, 170],
  TAVERN: [0, 340, 98, 118],
  BROTHERHOOD_OF_THE_SWORD: [0, 289, 98, 51],
  BLACKSMITH: [349, 319, 194, 139],
  MARKETPLACE: [613, 353, 273, 109],
  RESOURCE_SILO: [774, 306, 73, 47],
  MAGE_GUILD_1: [929, 43, 69, 149],
  SHIPYARD: [581, 170, 88, 52],
  LIGHTHOUSE: [669, 158, 39, 61],
  STABLES: [448, 233, 232, 78],
  GRIFFIN_BASTION: [26, 148, 166, 53],
  GUARDHOUSE: [361, 111, 84, 106],
  ARCHERS_TOWER: [467, 137, 84, 80],
  GRIFFIN_TOWER: [37, 3, 157, 145],
  BARRACKS: [240, 129, 100, 89],
  MONASTERY: [745, 201, 199, 100],
  TRAINING_GROUNDS: [150, 218, 257, 69],
  PORTAL_OF_GLORY: [485, 3, 86, 90]
}

const upgrades = {
  TOWN_HALL: 'VILLAGE_HALL',
  CITY_HALL: 'VILLAGE_HALL',
  CAPITOL: 'VILLAGE_HALL',
  CITADEL: 'FORT',
  CASTLE: 'FORT'
}

export function castleSite(buildingId) {
  const base =
    upgrades[buildingId] ??
    buildingId.replace(/^UPG_/, '').replace(/^MAGE_GUILD_\d$/, 'MAGE_GUILD_1')
  return sites[base]
}

export function castleBuilding(document, buildingId) {
  const [x, y, width, height] = castleSite(buildingId)
  const button = document.createElement('button')
  button.type = 'button'
  button.style.left = `${x / 10}%`
  button.style.top = `${(100 * y) / 468}%`
  button.style.width = `${width / 10}%`
  button.style.height = `${(100 * height) / 468}%`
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

export function loadCastleLandscape(document, ready) {
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = new URL('../../../assets/castle-landscape.css', import.meta.url).href
  link.onload = ready
  document.head.append(link)
  return link
}
