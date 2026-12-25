import { describeExperience } from '../../../game/heroes/hero-experience.js'
import { specialtyOf } from '../../../game/heroes/hero-specialty.js'
import { getHeroLuck, getHeroMorale } from '../../../game/heroes/morale-and-luck.js'
import {
  describePrimarySkill,
  getHeroPrimarySkills,
  PRIMARY_SKILLS
} from '../../../game/heroes/primary-skills.js'
import { describeSecondarySkill } from '../../../game/heroes/secondary-skills.js'
import { describeSpellPoints, getHeroSpellPoints } from '../../../game/heroes/spell-points.js'
import { renderDescriptionPopup } from './artifacts.js'
import { modifierLines, renderMoraleOrLuckPopup } from './morale-and-luck.js'
import { renderPrimarySkillPopupPicture } from './primary-skill-icons.js'
import { renderSpecialtyPopupPicture } from './specialty-picture.js'
import { describeGains, primarySkillWithValue } from './visit-rewards.js'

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

const MESSAGE_PICTURES = Object.freeze({
  primarySkill: ({ skill }, hero, definitions) =>
    getHeroPrimarySkills({ entity: hero, definitions })
      .filter(({ key }) => key === skill)
      .map(({ key, value }) =>
        primarySkillWithValue(
          PRIMARY_SKILLS.find((primarySkill) => primarySkill.key === key),
          value
        )
      ),
  secondarySkill: ({ skillIndex }, hero, definitions) =>
    describeGains(
      [{ type: 'secondarySkill', ...hero.secondarySkills[Number(skillIndex)] }],
      definitions
    )
})

export function heroTitle({ name = DEFAULT_HERO_NAME, heroClass }, definitions) {
  const className = definitions?.heroClasses?.[heroClass]?.name
  return className ? `${name} the ${className}` : name
}

export function explainedPartAt(target) {
  return target?.closest?.('[data-explains]') ?? null
}

function describeHeroPart({ dataset }, hero, definitions) {
  return DESCRIPTIONS[dataset.explains](dataset, hero, definitions)
}

function messageLines({ description, lines = [description], modifiersHeading, modifiers }) {
  return modifiers ? [...lines, modifiersHeading, ...modifierLines(modifiers)] : lines
}

export function describeHeroPartMessage(part, hero, definitions) {
  const description = describeHeroPart(part, hero, definitions)
  const [message, ...details] = messageLines(description)
  const { explains } = part.dataset
  return {
    title: explains === 'specialty' ? null : description.title,
    message,
    details,
    rewards: MESSAGE_PICTURES[explains]?.(part.dataset, hero, definitions) ?? []
  }
}

export function renderHeroPartPopup(document, part, hero, definitions) {
  const description = describeHeroPart(part, hero, definitions)
  if (description.modifiers) {
    return renderMoraleOrLuckPopup(document, description)
  }
  const picture = POPUP_PICTURES[part.dataset.explains]?.(document, part.dataset, hero, definitions)
  return renderDescriptionPopup(document, { ...description, picture })
}
