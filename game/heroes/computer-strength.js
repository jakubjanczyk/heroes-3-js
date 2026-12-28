import { getArmyStrength } from './monster-stacks.js'
import { getHeroPrimarySkills } from './primary-skills.js'
import { hasSpellBook, knownSpells } from './spell-book.js'
import { getHeroSpellPoints } from './spell-points.js'
import { builtIn } from './state/towns.js'
import { fortLevelOf } from './town-buildings.js'

// The hero must be stronger by more than a tenth, so a close fight is left alone.
const SAFE_ATTACK_RATIO = 1.1

// By fort level: a Fort's walls count nothing, a Citadel's 4000 and a Castle's 10000.
const WALLS_WORTH = [0, 0, 4000, 10000]

function skillsOf(hero, definitions) {
  return Object.fromEntries(
    getHeroPrimarySkills({ entity: hero, definitions }).map(({ key, value }) => [key, value])
  )
}

export function castsInBattle(hero, definitions) {
  return (
    hasSpellBook(hero) &&
    knownSpells(hero, definitions).some((id) => definitions?.spells?.[id]?.kind === 'combat')
  )
}

export function fightingStrength(hero, definitions) {
  const skills = skillsOf(hero, definitions)
  return Math.sqrt((1 + 0.05 * skills.attack) * (1 + 0.05 * skills.defense))
}

// With no spell points left a hero is as strong as one without magic.
export function magicStrength(hero, definitions, spellPoints) {
  if (!castsInBattle(hero, definitions)) {
    return 1
  }
  const { value, max } = getHeroSpellPoints({ entity: hero, definitions })
  if (max <= 0) {
    return 1
  }
  const share = (spellPoints ?? value) / max
  const skills = skillsOf(hero, definitions)
  return Math.sqrt((1 + 0.05 * skills.knowledge * share) * (1 + 0.05 * skills.power * share))
}

export function heroStrength(hero, definitions, { magicBlocked = false } = {}) {
  return (
    getArmyStrength(hero.army, definitions) *
    fightingStrength(hero, definitions) *
    (magicBlocked ? 1 : magicStrength(hero, definitions))
  )
}

export function outmatches(strength, enemyStrength) {
  return strength > enemyStrength * SAFE_ATTACK_RATIO
}

export function canBeat({ hero, enemyArmy, definitions, magicBlocked = false }) {
  return outmatches(
    heroStrength(hero, definitions, { magicBlocked }),
    getArmyStrength(enemyArmy, definitions)
  )
}

// The walls count once for whatever defends the town, and nothing when nobody does.
export function withWalls(state, townId, strength) {
  return strength > 0 ? strength + WALLS_WORTH[fortLevelOf(builtIn(state, townId))] : 0
}
