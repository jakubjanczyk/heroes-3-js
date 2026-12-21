import { withSkillSpecialty } from './hero-specialty.js'
import { hasSpellBook, maxLearnableSpellLevel, skillLevelOf } from './spell-book.js'
import { listOf } from './word-lists.js'

export const EAGLE_EYE = 'EAGLE_EYE'
const CHANCES = Object.freeze([0, 0.4, 0.5, 0.6])
const HIGHEST_SPELL_LEVELS = Object.freeze([0, 2, 3, 4])

function canLearn({ spellId, hero, highestLevel, spells }) {
  const spell = spells[spellId]
  return (
    Boolean(spell) &&
    !spell.special &&
    spell.level <= highestLevel &&
    !(hero.spells ?? []).includes(spellId)
  )
}

export function spellsLearnedByEagleEye({ hero, castSpellIds, definitions, random }) {
  const spells = definitions?.spells ?? {}
  const level = skillLevelOf(hero, EAGLE_EYE)
  if (level === 0 || !hasSpellBook(hero)) {
    return []
  }
  const highestLevel = Math.min(HIGHEST_SPELL_LEVELS[level], maxLearnableSpellLevel(hero))
  return [...new Set(castSpellIds)]
    .filter((spellId) => canLearn({ spellId, hero, highestLevel, spells }))
    .filter(() => random() < withSkillSpecialty(hero, EAGLE_EYE, definitions, CHANCES[level]))
}

export const eagleEyeMessage = ({ heroName, spellNames }) =>
  `Through eagle-eyed observation, ${heroName} is able to learn ${listOf(spellNames)}.`
