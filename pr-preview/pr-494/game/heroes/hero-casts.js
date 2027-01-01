import { hasCastThisRound } from './battle.js'
import { battleSpellCostChange, canCastInBattle } from './battle-spells.js'
import { hasSpellBook, knownSpells, spellCost } from './spell-book.js'
import { getHeroSpellPoints } from './spell-points.js'

export const heroCastCost = (battle, { hero, spell, side, definitions }) =>
  spellCost(hero, spell, definitions, battleSpellCostChange(battle.stacks, side))

export function canHeroCast(battle, { hero, spell, spellId, side, definitions }) {
  return (
    !battle.magicBlocked &&
    !hasCastThisRound(battle, side) &&
    hasSpellBook(hero) &&
    knownSpells(hero, definitions).includes(spellId) &&
    canCastInBattle(spell) &&
    heroCastCost(battle, { hero, spell, side, definitions }) <=
      getHeroSpellPoints({ entity: hero, definitions }).value
  )
}
