import { showHeroPortrait } from '../../ui/hero-portrait.js'
import { showMoraleOrLuck } from './morale-and-luck.js'

function element(document, tag, className, text) {
  const node = document.createElement(tag)
  node.className = className
  if (text !== undefined) {
    node.textContent = text
  }
  return node
}

function renderSkills(document, skills) {
  const list = element(document, 'ul', 'battle-hero-window__box battle-hero-window__skills')
  list.setAttribute('aria-label', 'Primary skills')
  for (const { label, value } of skills) {
    const item = element(document, 'li', 'battle-hero-window__row')
    item.append(
      element(document, 'span', 'battle-hero-window__label', label),
      element(document, 'span', 'battle-hero-window__value', String(value))
    )
    list.append(item)
  }
  return list
}

function renderMoraleAndLuck(document, { morale, luck }) {
  const box = element(document, 'div', 'battle-hero-window__box')
  for (const [kind, value, label] of [
    ['morale', morale, 'Morale:'],
    ['luck', luck, 'Luck:']
  ]) {
    const row = element(document, 'div', 'battle-hero-window__row')
    const frame = element(document, 'span', 'battle-hero-window__icon')
    showMoraleOrLuck(frame, document, kind, value)
    row.append(element(document, 'span', 'battle-hero-window__label', label), frame)
    box.append(row)
  }
  return box
}

function renderSpellPoints(document, spellPoints) {
  const box = element(document, 'div', 'battle-hero-window__box battle-hero-window__spell-points')
  box.setAttribute('role', 'group')
  box.setAttribute('aria-label', 'Spell Points')
  box.append(
    element(document, 'span', 'battle-hero-window__label', 'Spell Points'),
    element(document, 'span', 'battle-hero-window__value', spellPoints)
  )
  return box
}

export function renderBattleHeroWindow(document, view) {
  const popup = element(document, 'div', 'info-popup battle-hero-window message-box')
  popup.setAttribute('role', 'tooltip')
  popup.setAttribute('aria-label', `${view.name} info`)
  const portrait = element(document, 'div', 'battle-hero-window__portrait')
  showHeroPortrait(portrait, view.name)
  portrait.setAttribute('aria-hidden', 'true')
  popup.append(
    portrait,
    renderSkills(document, view.skills),
    renderMoraleAndLuck(document, view),
    renderSpellPoints(document, view.spellPoints)
  )
  return popup
}
