import { renderArmyStack } from './hero-box.js'
import { showMoraleOrLuck } from './morale-and-luck.js'

function element(document, tag, className, text) {
  const node = document.createElement(tag)
  node.className = className
  if (text !== undefined) {
    node.textContent = text
  }
  return node
}

function renderStats(document, stats) {
  const list = element(document, 'ul', 'creature-window__stats')
  list.setAttribute('aria-label', 'Stats')
  for (const { label, value } of stats) {
    const row = element(document, 'li', 'creature-window__stat')
    row.append(
      element(document, 'span', 'creature-window__stat-label', label),
      ' ',
      element(document, 'span', 'creature-window__stat-value', value)
    )
    list.append(row)
  }
  return list
}

function renderMoraleAndLuck(document, { morale, luck }) {
  const row = element(document, 'div', 'creature-window__morale-luck')
  const moraleFrame = element(document, 'div', 'creature-window__morale')
  const luckFrame = element(document, 'div', 'creature-window__luck')
  showMoraleOrLuck(moraleFrame, document, 'morale', morale)
  showMoraleOrLuck(luckFrame, document, 'luck', luck)
  row.append(moraleFrame, luckFrame)
  return row
}

export function renderCreatureWindow(document, view) {
  const popup = element(document, 'div', 'info-popup creature-window message-box')
  popup.setAttribute('role', 'tooltip')
  popup.setAttribute('aria-label', 'Creature info')

  const picture = element(document, 'div', 'army-slot creature-window__picture')
  picture.append(renderArmyStack(document, { name: view.name }))
  const count = element(document, 'span', 'creature-window__count', String(view.count))
  count.setAttribute('aria-label', 'Number in the stack')

  popup.append(
    element(document, 'h2', 'info-popup__title', view.name),
    picture,
    count,
    renderStats(document, view.stats),
    renderMoraleAndLuck(document, view)
  )
  if (view.abilityText) {
    const abilities = element(document, 'p', 'creature-window__abilities', view.abilityText)
    abilities.setAttribute('aria-label', 'Abilities')
    popup.append(abilities)
  }
  return popup
}

// Centred under the stack, or over it when the screen ends below; always kept on the screen.
export function showCreatureWindowUnder(container, source, popup) {
  container.append(popup)
  const sourceBox = source.getBoundingClientRect()
  const { width, height } = popup.getBoundingClientRect()
  const view = container.ownerDocument.defaultView
  const viewportWidth = view?.innerWidth ?? 0
  const viewportHeight = view?.innerHeight ?? 0
  const fitsBelow = sourceBox.bottom + height <= viewportHeight
  const top = fitsBelow ? sourceBox.bottom : Math.max(0, sourceBox.top - height)
  const left = Math.min(
    Math.max(0, sourceBox.left + sourceBox.width / 2 - width / 2),
    Math.max(0, viewportWidth - width)
  )
  popup.style.left = `${left}px`
  popup.style.top = `${top}px`
}
