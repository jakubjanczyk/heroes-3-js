import { addGriffin } from './griffin.js'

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

function renderBuildingInfo(document, { name, description }) {
  const popup = popupFor(document, name, 'building-popup')
  const text = element(document, 'p', 'info-popup__line', description)
  text.setAttribute('aria-label', 'Description')
  popup.append(element(document, 'h3', 'info-popup__title', name), text)
  return popup
}

function renderDwellingBox(document, { name, dwelling }) {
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
  popup.append(
    element(document, 'h3', 'info-popup__title', dwelling.creaturePlural),
    element(document, 'div', 'dwelling-box__creature entity--monster'),
    available,
    element(document, 'p', 'info-popup__line', 'Cost Per Troop'),
    cost
  )
  const picture = popup.querySelector('.dwelling-box__creature')
  addGriffin(document, picture, dwelling.creaturePlural, 'standing')
  picture.setAttribute('aria-hidden', 'true')
  return popup
}

// A dwelling shows its creature box, any other building its name and description.
export function renderBuildingPopup(document, building) {
  return building.dwelling
    ? renderDwellingBox(document, building)
    : renderBuildingInfo(document, building)
}
