import { castlePortrait, castleSite } from './castle-landscape.js'
import { rampartPortrait } from './rampart-landscape.js'
import { townArt } from './town-art.js'

export function showBuildingArt(frame, townType, buildingId) {
  const document = frame.ownerDocument
  const portrait = townType === 'RAMPART' && rampartPortrait(document, buildingId)
  if (portrait) {
    frame.replaceChildren(portrait)
    return
  }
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
