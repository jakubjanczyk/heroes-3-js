import { showHeroPortrait } from '../../ui/hero-portrait.js'
import { prepareCastle } from '../gradients/castle.js'
import { addCreatureArt } from './creature-art.js'
import { showInfoBoxView } from './info-box-view.js'
import { showMoraleOrLuck } from './morale-and-luck.js'
import { shortCreatureName } from './short-creature-name.js'

// Fills a container with the hero box from `#hero-box-template` in index.html: the portrait (the
// hero's initial when there is no drawing), the name, the four primary skills (an icon each with
// the value under it), morale and luck, the spell points and the seven army slots. Another player's
// hero comes without skills, morale, luck or spell points: the icons stay, the values are blank.
export function renderHeroBox(
  container,
  document,
  { name, skills, morale, luck, spellPoints, army }
) {
  const box = document.getElementById('hero-box-template').content.cloneNode(true)

  const portrait = box.querySelector('.hero-box__portrait')
  portrait.setAttribute('aria-label', name)
  showHeroPortrait(portrait, name)

  box.querySelector('.hero-box__name').textContent = name

  for (const { key, value } of skills ?? []) {
    box.querySelector(`[data-skill="${key}"] .primary-skills__value`).textContent = String(value)
  }

  if (morale && luck) {
    showMoraleOrLuck(box.querySelector('.hero-box__morale'), document, 'morale', morale)
    showMoraleOrLuck(box.querySelector('.hero-box__luck'), document, 'luck', luck)
  }
  showSpellPoints(box.querySelector('.hero-box__spell-points'), spellPoints)

  fillArmySlots(document, box, army)

  showInfoBoxView(container, 'hero-box', box)
}

function showSpellPoints(frame, spellPoints) {
  if (spellPoints === undefined) {
    frame.remove()
    return
  }
  frame.textContent = String(spellPoints)
}

export function fillArmySlots(document, box, army) {
  const slots = box.querySelectorAll('.army-slot')
  army.forEach((stack, index) => {
    if (stack) {
      slots[index].append(renderArmyStack(document, stack))
    }
  })
}

export function renderArmyStack(document, { name, count }, art = 'portrait') {
  const stack = document.createDocumentFragment()

  const picture = document.createElement('div')
  picture.className = 'army-slot__creature entity--monster'
  picture.setAttribute('role', 'img')
  picture.setAttribute('aria-label', name)
  picture.title = name
  picture.dataset.shortName = shortCreatureName(name)

  addCreatureArt(document, picture, name, art)
  stack.append(picture)
  if (count === undefined) {
    return stack
  }

  const countLabel = document.createElement('span')
  countLabel.className =
    typeof count === 'string' ? 'army-slot__count army-slot__count--word' : 'army-slot__count'
  countLabel.textContent = String(count)
  stack.append(countLabel)
  return stack
}

// Large army slots use Castle's valley backdrop even in a mixed garrison.
export function showArmySlot(document, slot, stack) {
  const picture = stack && renderArmyStack(document, stack)
  if (picture?.querySelector('.creature-art--portrait:not([data-faction])')) prepareCastle(document)
  slot.replaceChildren(...(picture ? [picture] : []))
}
