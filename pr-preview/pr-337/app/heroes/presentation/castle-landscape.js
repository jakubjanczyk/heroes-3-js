// Horizontal centre, ground line and width in the 1000 by 468 landscape.
const sites = {
  VILLAGE_HALL: [240, 446, 163],
  TOWN_HALL: [258, 450, 236],
  FORT: [814, 186, 167],
  CITADEL: [814, 186, 192],
  CASTLE: [814, 186, 222],
  TAVERN: [68, 440, 130],
  BROTHERHOOD_OF_THE_SWORD: [78, 319, 87],
  BLACKSMITH: [474, 430, 182],
  MARKETPLACE: [744, 450, 293],
  RESOURCE_SILO: [936, 432, 76],
  MAGE_GUILD_1: [956, 178, 57],
  SHIPYARD: [598, 226, 98],
  LIGHTHOUSE: [681, 224, 34],
  STABLES: [580, 306, 215],
  GRIFFIN_BASTION: [120, 185, 91],
  GUARDHOUSE: [359, 208, 139],
  ARCHERS_TOWER: [449, 213, 78],
  GRIFFIN_TOWER: [121, 143, 148],
  BARRACKS: [263, 211, 108],
  MONASTERY: [847, 294, 176],
  TRAINING_GROUNDS: [288, 306, 254],
  PORTAL_OF_GLORY: [525, 94, 86]
}

const hulls = {
  LIGHTHOUSE:
    '10% 27%,26% 20%,26% 10%,50% 0%,74% 10%,74% 20%,90% 27%,79% 40%,83% 75%,98% 98%,2% 98%,17% 75%,21% 40%',
  TAVERN: '4% 53%,17% 26%,16% 1%,29% 1%,30% 16%,89% 2%,85% 22%,99% 54%,98% 99%,4% 99%',
  TOWN_HALL:
    '1% 39%,10% 12%,35% 14%,35% 0%,44% 0%,44% 13%,61% 3%,67% 14%,82% 14%,99% 44%,96% 95%,77% 95%,76% 99%,48% 99%,47% 95%,18% 95%,2% 88%',
  BLACKSMITH: '2% 48%,18% 15%,20% 1%,34% 1%,34% 12%,66% 6%,90% 41%,98% 83%,98% 99%,4% 99%',
  CASTLE:
    '1% 63%,6% 55%,9% 20%,32% 21%,34% 39%,37% 2%,68% 0%,69% 37%,72% 20%,94% 19%,92% 52%,99% 60%,94% 95%,2% 98%',
  MONASTERY: '1% 65%,16% 44%,31% 42%,41% 5%,53% 37%,82% 35%,97% 54%,95% 91%,2% 96%',
  STABLES: '1% 42%,14% 11%,73% 3%,97% 40%,96% 91%,5% 97%',
  MARKETPLACE:
    '1% 73%,5% 11%,28% 12%,36% 65%,37% 7%,61% 7%,66% 55%,73% 10%,95% 10%,99% 65%,55% 99%,38% 99%'
}

function shade(x, y, width, height, opacity = 0.78) {
  return `radial-gradient(ellipse ${width / 2}px ${height / 2}px at ${x}px ${y}px, rgb(32 20 7 / ${opacity}) 12%, rgb(40 23 8 / ${opacity * 0.62}) 44%, transparent 72%)`
}

function groundShadow(site) {
  const [x, y, w] = sites[site]
  switch (site) {
    case 'GRIFFIN_TOWER':
    case 'PORTAL_OF_GLORY':
      return []
    case 'TRAINING_GROUNDS':
      return [shade(x - 46, y - 22, 102, 13), shade(x + 27, y - 23, 75, 12)]
    case 'LIGHTHOUSE':
      return [shade(x + 2, y - 0.5, w * 1.14, 6)]
    case 'SHIPYARD':
      return [shade(x - 14, y - 6, 104, 10, 0.35)]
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
  buildings.style.backgroundImage = active.flatMap(groundShadow).join(',')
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
  if (hulls[art]) button.style.setProperty('--site-outline', `polygon(${hulls[art]})`)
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
