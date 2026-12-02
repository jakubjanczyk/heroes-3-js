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

function appendCreatureDetails(document, window, view) {
  const picture = element(document, 'div', 'army-slot creature-window__picture')
  picture.append(renderArmyStack(document, { name: view.name }))
  const count = element(document, 'span', 'creature-window__count', String(view.count))
  count.setAttribute('aria-label', 'Number in the stack')

  window.append(
    element(document, 'h2', 'info-popup__title', view.name),
    picture,
    count,
    renderStats(document, view.stats),
    renderMoraleAndLuck(document, view)
  )
  if (view.abilityText) {
    const abilities = element(document, 'p', 'creature-window__abilities', view.abilityText)
    abilities.setAttribute('aria-label', 'Abilities')
    window.append(abilities)
  }
}

export function renderCreatureWindow(document, view) {
  const popup = element(document, 'div', 'info-popup creature-window message-box')
  popup.setAttribute('role', 'tooltip')
  popup.setAttribute('aria-label', 'Creature info')
  appendCreatureDetails(document, popup, view)
  return popup
}

const CHECK_ICON =
  '<svg class="town-hall__check" viewBox="0 0 24 16" aria-hidden="true"><path d="M5 8.5 L9.5 13 L19 3" /></svg>'
const DISMISS_ICON =
  '<svg class="creature-window__dismiss-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7 H19 M10 7 V4 H14 V7 M7 7 L8 20 H16 L17 7 M10.5 10 V17 M13.5 10 V17" /></svg>'

function button(document, { label, icon, shortcuts, onClick }) {
  const node = element(document, 'button', 'building-window__button')
  node.type = 'button'
  node.setAttribute('aria-label', label)
  node.title = shortcuts ? `${label} (Enter)` : label
  if (shortcuts) {
    node.setAttribute('aria-keyshortcuts', shortcuts)
  }
  node.innerHTML = icon
  node.addEventListener('click', onClick)
  return node
}

function upgradeButton(document, { name, onUpgrade }) {
  const node = button(document, { label: 'Upgrade', icon: '', onClick: onUpgrade })
  node.classList.add('creature-window__upgrade')
  node.append(renderArmyStack(document, { name }))
  return node
}

// Opened by a click on the framed stack: the same window, with Dismiss (when `onDismiss` is
// given), Upgrade (when `upgrade` is: the upgraded creature's name and `onUpgrade`) and OK, until
// it is closed.
export function openCreatureDialog({ document, container, view, onDismiss, upgrade, onClose }) {
  const backdrop = element(document, 'div', 'creature-window-backdrop')
  const dialog = element(
    document,
    'section',
    'info-popup creature-window creature-window--dialog message-box'
  )
  dialog.setAttribute('role', 'dialog')
  dialog.setAttribute('aria-modal', 'true')
  dialog.setAttribute('aria-label', 'Creature info')
  dialog.tabIndex = -1
  appendCreatureDetails(document, dialog, view)

  const close = () => {
    backdrop.remove()
    onClose?.()
  }
  const buttons = element(document, 'div', 'creature-window__buttons')
  if (onDismiss) {
    buttons.append(button(document, { label: 'Dismiss', icon: DISMISS_ICON, onClick: onDismiss }))
  }
  if (upgrade) {
    buttons.append(upgradeButton(document, upgrade))
  }
  buttons.append(
    button(document, { label: 'OK', icon: CHECK_ICON, shortcuts: 'Enter Escape', onClick: close })
  )
  dialog.append(buttons)
  backdrop.append(dialog)
  backdrop.addEventListener('click', (event) => event.stopPropagation())
  backdrop.addEventListener('pointerdown', (event) => event.stopPropagation())
  container.append(backdrop)
  dialog.focus()
  return { close: () => backdrop.remove(), isOpen: () => backdrop.isConnected }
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
