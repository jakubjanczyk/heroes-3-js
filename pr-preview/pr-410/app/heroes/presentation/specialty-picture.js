import { specialtyOf, specialtyResourceOf } from '../../../game/heroes/hero-specialty.js'
import { renderArmyStack } from './hero-box.js'
import { getResourceSpriteStyle } from './resource-sprites.js'
import { renderSecondarySkillIcon } from './secondary-skill-icon.js'

function specialtyCreatureName(hero, definitions) {
  const creature = specialtyOf(hero, definitions)?.creature
  return creature ? (definitions?.monsters?.[creature]?.name ?? null) : null
}

function specialtySkillName(hero, definitions) {
  const skill = specialtyOf(hero, definitions)?.secondarySkill
  return skill ? (definitions?.secondarySkills?.[skill]?.name ?? null) : null
}

function showCreature(picture, document, creatureName) {
  picture.replaceChildren()
  if (creatureName) {
    picture.append(renderArmyStack(document, { name: creatureName }))
    picture.firstChild.removeAttribute('role')
  }
}

export function showSpecialtyPicture(picture, document, hero, definitions) {
  const creatureName = specialtyCreatureName(hero, definitions)
  const skillName = creatureName ? null : specialtySkillName(hero, definitions)
  showCreature(picture, document, creatureName)
  if (skillName) {
    picture.append(renderSecondarySkillIcon(document, { name: skillName }))
  }
  picture.classList.toggle('specialty-picture--creature', Boolean(creatureName))
  picture.classList.toggle('specialty-picture--skill', Boolean(skillName))
  if (creatureName || skillName) {
    picture.hidden = false
    picture.setAttribute('aria-label', creatureName ?? skillName)
    picture.style.backgroundImage = ''
    return
  }
  const resource = specialtyResourceOf(hero, definitions)
  picture.hidden = !resource
  picture.setAttribute('aria-label', definitions?.resources?.[resource]?.name ?? resource ?? '')
  const image = resource ? getResourceSpriteStyle(resource).backgroundImage : null
  picture.style.backgroundImage = image ? `url("${image}")` : ''
}

export function renderSpecialtyPopupPicture(document, hero, definitions) {
  const creatureName = specialtyCreatureName(hero, definitions)
  if (creatureName) {
    const picture = document.createElement('div')
    picture.className = 'army-slot info-popup__creature'
    picture.append(renderArmyStack(document, { name: creatureName }))
    return picture
  }
  const skillName = specialtySkillName(hero, definitions)
  if (!skillName) {
    return undefined
  }
  const picture = renderSecondarySkillIcon(document, { name: skillName })
  picture.setAttribute('role', 'img')
  picture.setAttribute('aria-label', skillName)
  return picture
}
