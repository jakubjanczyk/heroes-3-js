import { levelForExperience } from './hero-experience.js'
import { heroOfTheGame } from './secondary-skills.js'
import { sumIncomes } from './town-income.js'

export function specialtyOf(hero, definitions) {
  return heroOfTheGame(definitions?.heroes, hero?.name)?.specialty ?? null
}

export function specialtyIncomeOf(heroes, definitions) {
  return sumIncomes(
    heroes.map((hero) => heroOfTheGame(definitions?.heroes, hero.name)?.dailyIncome ?? {})
  )
}

export function specialtyResourceOf(hero, definitions) {
  const income = heroOfTheGame(definitions?.heroes, hero?.name)?.dailyIncome ?? {}
  return Object.keys(income)[0] ?? null
}

export const NO_SPECIALTY_BONUS = Object.freeze({ attack: 0, defense: 0, speed: 0, damage: 0 })
const PERCENT_PER_STEP = 5

const percentOf = (value, percent) => Math.ceil((value * percent) / 100)

export const raiseDamage = ({ min, max }, bonus) => ({ min: min + bonus, max: max + bonus })

// The specialty's creature and its upgrade gain 5% of their own Attack and Defense for every n
// levels of the hero, n being the creature's level, and +1 Speed at any level, unless the specialty
// has a fixed bonus.
export function specialtyCreatureBonus(hero, creature, definitions) {
  const { creature: specialCreature, creatureBonus } = specialtyOf(hero, definitions) ?? {}
  const monsters = definitions?.monsters ?? {}
  const special = monsters[specialCreature]
  if (!special || (creature !== specialCreature && creature !== special.upgradesTo)) {
    return NO_SPECIALTY_BONUS
  }
  if (creatureBonus) {
    return { ...NO_SPECIALTY_BONUS, ...creatureBonus }
  }
  const { attack, defense, abilities = [] } = monsters[creature] ?? special
  const steps = Math.floor(levelForExperience(hero.experience ?? 0) / (special.tier ?? 1))
  const percent = steps * PERCENT_PER_STEP
  return {
    ...NO_SPECIALTY_BONUS,
    attack: percentOf(attack, percent),
    defense: percentOf(defense, percent),
    speed: abilities.includes('warMachine') ? 0 : 1
  }
}

const SKILL_PERCENT_PER_LEVEL = 5

export function specialtySkillPercent(hero, skill, definitions) {
  if (specialtyOf(hero, definitions)?.secondarySkill !== skill) {
    return 0
  }
  return SKILL_PERCENT_PER_LEVEL * levelForExperience(hero.experience ?? 0)
}

export const withSkillSpecialty = (hero, skill, definitions, effect) =>
  (effect * (100 + specialtySkillPercent(hero, skill, definitions))) / 100

export function specialtySpellPointsBackADay(hero, definitions) {
  return specialtyOf(hero, definitions)?.spellPointsBackADay ?? 0
}

const SPELL_PERCENT_PER_LEVEL = 3

// The hero's level is divided by the target's and rounded down before the percent is taken.
export function specialtySpellPercent(hero, spellId, targetTier, definitions) {
  const spell = definitions?.spells?.[spellId]
  if (spell?.specialty !== 'scaling' || specialtyOf(hero, definitions)?.spell !== spellId) {
    return 0
  }
  const level = levelForExperience(hero.experience ?? 0)
  return SPELL_PERCENT_PER_LEVEL * Math.floor(level / Math.max(1, targetTier ?? 1))
}

export function specialtySpellDamagePercent(hero, spellId, definitions) {
  return specialtyOf(hero, definitions)?.spell === spellId
    ? (definitions?.spells?.[spellId]?.specialty?.damagePercent ?? 0)
    : 0
}

const POINTS_BY_TIER = [3, 3, 2, 2, 1, 1, 0]

const tierIndex = (targetTier) => Math.min(Math.max(1, targetTier ?? 1), 7) - 1

const withPoints = (effects, points, keys = Object.keys(effects)) =>
  Object.fromEntries(
    Object.entries(effects).map(([key, value]) => [
      key,
      keys.includes(key) && value !== 0 ? value + Math.sign(value) * points : value
    ])
  )

function specialtyEffects(specialty, { hero, effects, targetTier }) {
  if (specialty === 'points') {
    return withPoints(effects, POINTS_BY_TIER[tierIndex(targetTier)])
  }
  if (specialty === 'damagePercent') {
    const level = levelForExperience(hero.experience ?? 0)
    const percent = SPELL_PERCENT_PER_LEVEL * Math.floor(level / Math.max(1, targetTier ?? 1))
    return { ...effects, damagePercent: percent }
  }
  if (specialty?.points) {
    return withPoints(effects, specialty.points[tierIndex(targetTier)] ?? 0, specialty.effects)
  }
  return specialty?.fixed ? { ...effects, ...specialty.fixed } : effects
}

export function withSpellSpecialty(hero, spellId, effects, targetTier, definitions) {
  const specialty = definitions?.spells?.[spellId]?.specialty
  if (!specialty || specialty === 'scaling' || specialtyOf(hero, definitions)?.spell !== spellId) {
    return effects
  }
  return specialtyEffects(specialty, { hero, effects, targetTier })
}
