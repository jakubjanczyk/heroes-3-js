import { prepareRampart } from '../gradients/castle.js'
import { layout } from './rampart-sites.js'

const plots = new Map(
  layout.map(([id, center, ground, width, height], depth) => [
    id,
    { center, ground, width, height, depth }
  ])
)
const variants = {
  VILLAGE_HALL: ['VILLAGE_HALL', 0.76],
  TOWN_HALL: ['VILLAGE_HALL', 1],
  CITY_HALL: ['CAPITOL', 0.85],
  FORT: ['CASTLE', 0.68],
  CITADEL: ['CASTLE', 0.84],
  MAGE_GUILD_1: ['MAGE_GUILD_5', 0.52],
  MAGE_GUILD_2: ['MAGE_GUILD_5', 0.64],
  MAGE_GUILD_3: ['MAGE_GUILD_5', 0.76],
  MAGE_GUILD_4: ['MAGE_GUILD_5', 0.88],
  MYSTIC_POND: ['FOUNTAIN_OF_FORTUNE', 0.73],
  MINERS_GUILD: ['WOODLAND_SHRINE', 1],
  DENDROID_SAPLINGS: ['UPPER_GROVE', 1],
  DRAGON_CLIFFS: ['WATCHTOWER', 0.76],
  UPG_DRAGON_CLIFFS: ['WATCHTOWER', 1]
}

function site(id) {
  const [art, scale] = variants[id] ?? (plots.has(id) ? [id, 1] : [`UPG_${id}`, 0.82])
  const plot = plots.get(art)
  if (!plot) return null
  return {
    ...plot,
    art,
    width: Math.round(plot.width * scale),
    height: Math.round(plot.height * scale)
  }
}

function place(element, { art, center, ground, width, height, depth }) {
  element.dataset.rampartArt = art
  element.style.left = `${Math.round(center - width / 2)}px`
  element.style.top = `${ground - height}px`
  element.style.zIndex = String(depth)
  element.style.setProperty('--site-width', `${width}px`)
  element.style.setProperty('--site-height', `${height}px`)
  return element
}

export function rampartBuilding(document, id) {
  const button = document.createElement('button')
  button.type = 'button'
  return place(button, site(id))
}

export function rampartGround(layer, groups) {
  const document = layer.ownerDocument
  const scenery = (id) => place(document.createElement('span'), site(id))
  for (const id of [
    'WEST_PINES',
    'EAST_PINES',
    'SMITHS_GROVE',
    'FIR_GROVE',
    'RIVER_FIRS',
    'SOUTH_GROVE',
    'FOREST_EDGE',
    'RIVER_LANDING'
  ]) {
    layer.append(scenery(id))
  }
  for (let stage = 1; stage <= groups; stage++) {
    const houses = document.createElement('span')
    houses.setAttribute('role', 'img')
    houses.setAttribute('aria-label', 'Village houses')
    for (const [id, , , , , level] of layout) {
      if (id.startsWith('COTTAGE_') && level === stage) houses.append(scenery(id))
    }
    layer.append(houses)
  }
}

export function rampartPortrait(document, id) {
  const plot = site(id)
  if (!plot || !prepareRampart(document)) return null
  const view = document.createElement('span')
  view.className = 'castle-backdrop'
  view.style.setProperty('--plot-center', `${plot.center}px`)
  view.style.setProperty('--plot-ground', `${plot.ground}px`)
  view.style.setProperty('--plot-width', `${plot.width}px`)
  view.style.setProperty('--plot-height', `${plot.height}px`)
  view.style.setProperty('--crop-width', '1000px')
  view.style.setProperty('--crop-height', '468px')
  view.append(
    place(document.createElement('span'), site('LAND')),
    place(document.createElement('span'), plot)
  )
  return view
}
