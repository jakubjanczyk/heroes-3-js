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

const STAT_ICONS = {
  Attack: '<path d="M4 20 L16 8 M14 4 H20 V10 M6 14 L10 18" />',
  Defense: '<path d="M12 3 L19 6 V12 C19 16 16 19 12 21 C8 19 5 16 5 12 V6 Z" />',
  Shots: '<path d="M4 20 L20 4 M14 4 H20 V10 M4 16 L8 20" />',
  Damage: '<path d="M12 3 L14 10 L21 12 L14 14 L12 21 L10 14 L3 12 L10 10 Z" />',
  Health: '<path d="M12 20 L4 12 C1 8 6 3 12 8 C18 3 23 8 20 12 Z" />',
  'Health Left': '<path d="M12 20 L4 12 C1 8 6 3 12 8 V20" />',
  Speed: '<path d="M4 8 H14 M2 12 H16 M4 16 H14 M16 6 L22 12 L16 18" />'
}

function statIcon(document, label) {
  const icon = element(document, 'span', 'creature-window__stat-icon')
  icon.setAttribute('aria-hidden', 'true')
  icon.innerHTML = `<svg viewBox="0 0 24 24">${STAT_ICONS[label] ?? ''}</svg>`
  return icon
}

function renderStats(document, stats) {
  const list = element(document, 'ul', 'creature-window__stats')
  list.setAttribute('aria-label', 'Stats')
  for (const { label, value } of stats) {
    const row = element(document, 'li', 'creature-window__stat')
    row.append(
      statIcon(document, label),
      element(document, 'span', 'creature-window__stat-label', label),
      ' ',
      element(document, 'span', 'creature-window__stat-value', value)
    )
    list.append(row)
  }
  return list
}

function renderMoraleAndLuck(document, { morale, luck, spells }) {
  const row = element(document, 'div', 'creature-window__morale-luck')
  const moraleFrame = element(document, 'div', 'creature-window__morale')
  const luckFrame = element(document, 'div', 'creature-window__luck')
  showMoraleOrLuck(moraleFrame, document, 'morale', morale)
  showMoraleOrLuck(luckFrame, document, 'luck', luck)
  row.append(moraleFrame, luckFrame, renderSpells(document, spells))
  return row
}

// The boxes after morale and luck, empty outside battle.
const SPELL_BOXES = 6

function renderSpells(document, spells = []) {
  const list = element(document, 'ul', 'creature-window__spells')
  list.setAttribute('aria-label', 'Spells')
  for (const { name, roundsLeft } of spells.slice(0, SPELL_BOXES)) {
    const box = element(document, 'li', 'creature-window__spell')
    box.append(element(document, 'span', 'creature-window__spell-name', name))
    if (roundsLeft !== null) {
      box.append(
        ' ',
        element(document, 'span', 'creature-window__spell-rounds', String(roundsLeft))
      )
    }
    list.append(box)
  }
  for (let empty = spells.length; empty < SPELL_BOXES; empty += 1) {
    const box = element(document, 'div', 'creature-window__spell creature-window__spell--empty')
    box.setAttribute('aria-hidden', 'true')
    list.append(box)
  }
  return list
}

function appendCreatureDetails(document, window, view) {
  const picture = element(document, 'div', 'army-slot creature-window__picture')
  picture.append(renderArmyStack(document, { name: view.name }, 'standing'))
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
