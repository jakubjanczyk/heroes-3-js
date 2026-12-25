import { worthOf } from './battle-worth.js'
import { getHeroPrimarySkills } from './primary-skills.js'
import { hasSpellBook, knownSpells } from './spell-book.js'
import { getHeroSpellPoints } from './spell-points.js'

const RETREAT_STRENGTH_BELOW = 5000
const RETREAT_SHARE_OF_ENEMY_BELOW = 0.1
const MAGIC_PER_SKILL_POINT = 0.05

const skillOf = (hero, definitions, key) =>
  getHeroPrimarySkills({ entity: hero, definitions }).find((skill) => skill.key === key).value

const hasBattleSpell = (hero, definitions) =>
  knownSpells(hero, definitions).some((id) => definitions?.spells?.[id]?.kind !== 'adventure')

function magicOf(hero, definitions) {
  if (!hasSpellBook(hero) || !hasBattleSpell(hero, definitions)) {
    return 1
  }
  const { value, max } = getHeroSpellPoints({ entity: hero, definitions })
  const share = max > 0 ? value / max : 0
  const boost = (key) => 1 + MAGIC_PER_SKILL_POINT * skillOf(hero, definitions, key) * share
  return Math.sqrt(boost('knowledge') * boost('power'))
}

export function sideStrength(battle, side, { hero, definitions }) {
  const armyWorth = battle.stacks
    .filter((stack) => stack.side === side && stack.count > 0)
    .reduce((total, stack) => total + worthOf(battle, stack), 0)
  return hero ? armyWorth * magicOf(hero, definitions) : armyWorth
}

export function shouldRetreat(battle, { side, hero, enemyHero, definitions }) {
  const enemySide = side === 'attacker' ? 'defender' : 'attacker'
  const own = sideStrength(battle, side, { hero, definitions })
  const enemy = sideStrength(battle, enemySide, { hero: enemyHero, definitions })
  return own < RETREAT_STRENGTH_BELOW && own < enemy * RETREAT_SHARE_OF_ENEMY_BELOW
}
