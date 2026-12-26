import { castleSite } from './castle-landscape.js'
import { townArt } from './town-art.js'

function castlePortrait(document, site) {
  const part = (id) => {
    const piece = document.createElement('span')
    piece.dataset.castleArt = id
    return piece
  }
  const building = part(site)
  if (site === 'BROTHERHOOD_OF_THE_SWORD') {
    // Use the hall's stone base under the banner and finish the roof with the Tavern gable.
    const inn = document.createElement('span')
    inn.className = 'castle-inn'
    inn.append(part('VILLAGE_HALL'), building, part('TAVERN'))
    return inn
  }
  if (site.endsWith('GRIFFIN_TOWER')) {
    const peak = document.createElement('span')
    peak.className = 'castle-peak'
    peak.append(building, part('GRIFFIN_CRAG'))
    return peak
  }
  return building
}

export function showBuildingArt(frame, townType, buildingId) {
  const document = frame.ownerDocument
  const site = townType === 'CASTLE' && castleSite(buildingId)
  if (site) {
    frame.replaceChildren(castlePortrait(document, site))
    return
  }

  const draw = townArt(townType).buildings[buildingId]
  if (!draw) return
  const picture = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  picture.innerHTML = draw()
  frame.replaceChildren(picture)
  // The town drawings have different origins and can only be measured once mounted.
  if (picture.getBBox) {
    document.defaultView.requestAnimationFrame(() => {
      if (!picture.isConnected) return
      const { x, y, width, height } = picture.getBBox()
      picture.setAttribute('viewBox', `${x - 1} ${y - 1} ${width + 2} ${height + 2}`)
    })
  }
}

export function buildingThumbnail(document, townType, buildingId) {
  const frame = document.createElement('div')
  frame.className = 'town-hall__picture building-thumbnail'
  frame.setAttribute('aria-hidden', 'true')
  showBuildingArt(frame, townType, buildingId)
  return frame
}
