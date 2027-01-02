import { getHeroArmy } from '../../../game/heroes/hero-army.js'
import { shortExperience } from '../../../game/heroes/hero-experience.js'
import { specialtyOf } from '../../../game/heroes/hero-specialty.js'
import { getHeroLuck, getHeroMorale } from '../../../game/heroes/morale-and-luck.js'
import { getHeroPrimarySkills } from '../../../game/heroes/primary-skills.js'
import { describeSecondarySkill } from '../../../game/heroes/secondary-skills.js'
import { getHeroSpellPoints } from '../../../game/heroes/spell-points.js'
import { fillArmySlots } from './hero-box.js'
import { heroTitle } from './hero-explanations.js'
import { showHeroPortrait } from './hero-portrait.js'
import { fillArtifactLists, showArtifactList } from './kingdom-overview-artifacts.js'
import { showMoraleOrLuck } from './morale-and-luck.js'
import { renderSecondarySkillIcon, secondarySkillStatusText } from './secondary-skill-icon.js'
import { showSpecialtyPicture } from './specialty-picture.js'

export const DEFAULT_HERO_NAME = 'Hero'

function renderLabelledIcon(document, name) {
  const icon = renderSecondarySkillIcon(document, { name })
  icon.setAttribute('role', 'img')
  icon.setAttribute('aria-label', name)
  return icon
}

function renderValue(document, text) {
  const value = document.createElement('span')
  value.className = 'kingdom-overview__value'
  value.textContent = text
  return value
}

function showSpecialty(document, row, hero, definitions) {
  const name = specialtyOf(hero, definitions)?.name
  if (!name) {
    return
  }
  const box = row.querySelector('.kingdom-overview__specialty')
  box.dataset.explains = 'specialty'
  box.dataset.status = 'View Special Ability Info'
  const picture = box.querySelector('.specialty-picture')
  showSpecialtyPicture(picture, document, hero, definitions)
  if (picture.hidden) {
    picture.replaceWith(renderLabelledIcon(document, name))
  }
}

function showSecondarySkills(document, row, hero, definitions) {
  const places = row.querySelectorAll('.kingdom-overview__secondary-skills > li')
  for (const [index, skill] of (hero.secondarySkills ?? []).entries()) {
    const described = describeSecondarySkill(skill, definitions)
    const { name, levelName } = described
    const place = places[index]
    place.dataset.explains = 'secondarySkill'
    place.dataset.skillIndex = String(index)
    place.dataset.status = secondarySkillStatusText(described)
    place.append(renderLabelledIcon(document, name), renderValue(document, levelName))
  }
}

function showPrimarySkills(row, hero, definitions) {
  for (const { key, value } of getHeroPrimarySkills({ entity: hero, definitions })) {
    row.querySelector(`[data-skill="${key}"] .kingdom-overview__value`).textContent = String(value)
  }
}

function showMoraleAndLuck(document, row, hero, definitions) {
  const morale = getHeroMorale({ entity: hero, definitions })
  const luck = getHeroLuck({ entity: hero, definitions })
  showMoraleOrLuck(row.querySelector('.kingdom-overview__morale'), document, 'morale', morale)
  showMoraleOrLuck(row.querySelector('.kingdom-overview__luck'), document, 'luck', luck)
}

export function renderHeroRow(document, { hero, definitions, shownArtifacts }) {
  const name = hero.name ?? DEFAULT_HERO_NAME
  const row = document
    .getElementById('kingdom-overview-hero-template')
    .content.firstElementChild.cloneNode(true)
  const portrait = row.querySelector('.kingdom-overview__portrait')
  row.dataset.heroId = hero.id
  portrait.setAttribute('aria-label', name)
  portrait.dataset.status = heroTitle(hero, definitions)
  showHeroPortrait(portrait, name, document)
  row.querySelector('.kingdom-overview__name').textContent = name
  const { value, max } = getHeroSpellPoints({ entity: hero, definitions })
  row.querySelector('.kingdom-overview__spell-points').textContent = `${value}/${max}`
  row.querySelector('.kingdom-overview__experience').textContent = shortExperience(
    hero.experience ?? 0
  )
  showPrimarySkills(row, hero, definitions)
  showMoraleAndLuck(document, row, hero, definitions)
  showSpecialty(document, row, hero, definitions)
  showSecondarySkills(document, row, hero, definitions)
  fillArmySlots(document, row, getHeroArmy({ entity: hero, definitions }))
  fillArtifactLists(document, row, hero, definitions)
  showArtifactList(row, shownArtifacts)
  return row
}
