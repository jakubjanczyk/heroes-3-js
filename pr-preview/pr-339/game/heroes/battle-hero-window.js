import { getHeroLuck, getHeroMorale } from './morale-and-luck.js'
import { getHeroPrimarySkills } from './primary-skills.js'
import { getHeroSpellPoints } from './spell-points.js'

const SKILL_LABELS = Object.freeze({
  attack: 'Att:',
  defense: 'Def:',
  power: 'Pwr:',
  knowledge: 'Know:'
})

export function describeBattleHeroWindow({ hero, definitions }) {
  if (!hero) {
    return null
  }

  const spellPoints = getHeroSpellPoints({ entity: hero, definitions })
  return {
    name: hero.name,
    skills: getHeroPrimarySkills({ entity: hero, definitions }).map(({ key, value }) => ({
      label: SKILL_LABELS[key],
      value
    })),
    morale: getHeroMorale({ entity: hero, definitions }),
    luck: getHeroLuck({ entity: hero, definitions }),
    spellPoints: `${spellPoints.value}/${spellPoints.max}`
  }
}
