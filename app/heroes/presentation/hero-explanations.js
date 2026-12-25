import { describeExperience } from '../../../game/heroes/hero-experience.js'
import { specialtyOf } from '../../../game/heroes/hero-specialty.js'
import { getHeroLuck, getHeroMorale } from '../../../game/heroes/morale-and-luck.js'
import { describePrimarySkill, PRIMARY_SKILLS } from '../../../game/heroes/primary-skills.js'
import { describeSecondarySkill } from '../../../game/heroes/secondary-skills.js'
import { describeSpellPoints, getHeroSpellPoints } from '../../../game/heroes/spell-points.js'
import { renderDescriptionPopup } from './artifacts.js'
import { renderMoraleOrLuckPopup } from './morale-and-luck.js'
import { renderPrimarySkillPopupPicture } from './primary-skill-icons.js'
import { renderSpecialtyPopupPicture } from './specialty-picture.js'

const DEFAULT_HERO_NAME = 'Hero'

const DESCRIPTIONS = Object.freeze({
  primarySkill: ({ skill }) => describePrimarySkill(skill),
  specialty: (_part, hero, definitions) => {
    const specialty = specialtyOf(hero, definitions)
    return { title: specialty?.name, description: specialty?.description ?? '' }
  },
  experience: (_part, hero) => describeExperience(hero?.experience ?? 0),
  spellPoints: (_part, hero, definitions) =>
    describeSpellPoints({
      name: hero?.name ?? DEFAULT_HERO_NAME,
      ...getHeroSpellPoints({ entity: hero, definitions })
    }),
  secondarySkill: ({ skillIndex }, hero, definitions) =>
    describeSecondarySkill(hero.secondarySkills[Number(skillIndex)], definitions),
  morale: (_part, hero, definitions) => getHeroMorale({ entity: hero, definitions }),
  luck: (_part, hero, definitions) => getHeroLuck({ entity: hero, definitions })
})

const POPUP_PICTURES = Object.freeze({
  primarySkill: (document, { skill }) => {
    const { name } = PRIMARY_SKILLS.find(({ key }) => key === skill)
    return renderPrimarySkillPopupPicture(document, skill, name)
  },
  specialty: (document, _part, hero, definitions) =>
    renderSpecialtyPopupPicture(document, hero, definitions)
})

export function explainedPartAt(target) {
  return target?.closest?.('[data-explains]') ?? null
}

export function describeHeroPart({ dataset }, hero, definitions) {
  return DESCRIPTIONS[dataset.explains](dataset, hero, definitions)
}

export function renderHeroPartPopup(document, part, hero, definitions) {
  const description = describeHeroPart(part, hero, definitions)
  if (description.modifiers) {
    return renderMoraleOrLuckPopup(document, description)
  }
  const picture = POPUP_PICTURES[part.dataset.explains]?.(document, part.dataset, hero, definitions)
  return renderDescriptionPopup(document, { ...description, picture })
}
