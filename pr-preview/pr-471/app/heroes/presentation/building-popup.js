import { buildingThumbnail } from './building-picture.js'
import { addCreatureArt } from './creature-art.js'

function element(document, tag, className, text) {
  const node = document.createElement(tag)
  node.className = className
  if (text !== undefined) {
    node.textContent = text
  }
  return node
}

function popupFor(document, name, className) {
  const popup = element(document, 'div', `info-popup message-box ${className}`)
  popup.setAttribute('role', 'tooltip')
  popup.setAttribute('aria-label', name)
  return popup
}

function renderBuildingInfo(document, { name, description }, thumbnail) {
  const popup = popupFor(document, name, 'building-popup')
  const text = element(document, 'p', 'info-popup__line', description)
  text.setAttribute('aria-label', 'Description')
  popup.append(element(document, 'h3', 'info-popup__title', name), thumbnail, text)
  return popup
}

export function renderDwellingBox(document, { name, dwelling }, thumbnail = '') {
  const popup = popupFor(document, name, 'dwelling-box')
  const available = element(document, 'p', 'info-popup__line', `Available: ${dwelling.available}`)
  available.setAttribute('aria-label', 'Available')
  const cost = element(document, 'ul', 'dwelling-box__cost')
  cost.setAttribute('aria-label', 'Cost Per Troop')
  cost.append(
    ...dwelling.cost.map(({ amount, resource }) =>
      element(document, 'li', 'dwelling-box__cost-item', `${amount} ${resource}`)
    )
  )
  const pictures = element(document, 'div', 'dwelling-box__pictures')
  const picture = element(document, 'div', 'dwelling-box__creature entity--monster')
  pictures.append(thumbnail, picture)
  popup.append(
    element(document, 'h3', 'info-popup__title', dwelling.creaturePlural),
    pictures,
    available,
    element(document, 'p', 'info-popup__line', 'Cost Per Troop'),
    cost
  )
  addCreatureArt(document, picture, dwelling.creaturePlural, 'folded')
  picture.setAttribute('aria-hidden', 'true')
  return popup
}

// A dwelling shows its creature box, any other building its name and description.
export function renderBuildingPopup(document, building, townType) {
  const thumbnail = buildingThumbnail(document, townType, building.buildingId)
  return building.dwelling
    ? renderDwellingBox(document, building, thumbnail)
    : renderBuildingInfo(document, building, thumbnail)
}
