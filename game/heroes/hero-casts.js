import {
  areaTargetIds,
  chainTargetIds,
  getStackHexes,
  getTurnSide,
  hasCastThisRound,
  spellTargetIds
} from './battle.js'
import { canBeSacrificed, sacrificeTargetIds } from './battle-sacrifice.js'
import { battleSpellCostChange, canCastInBattle } from './battle-spells.js'
import { getSpellDamageTaken } from './battle-stats.js'
import { isOnBattlefield, isSameHex } from './battlefield.js'
import { specialtySpellPercent, withSpellSpecialty } from './hero-specialty.js'
import {
  battleSpellTargeting,
  castsOnAllStacks,
  cloneRounds,
  hasSpellBook,
  knownSpells,
  raiseByPercent,
  sacrificeHealing,
  spellCost,
  spellDamage,
  spellHealing,
  spellLasting,
  spellSkillLevel
} from './spell-book.js'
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

function chooseAreaTargets(battle, targeting, hex) {
  if (!hex || !isOnBattlefield(hex)) {
    return null
  }
  const inArea = areaTargetIds(battle, targeting, hex)
  if (!targeting.areaNeedsTarget) {
    return { hex, targetIds: inArea }
  }
  const targetIds = spellTargetIds(battle, targeting).filter((id) => inArea.includes(id))
  return targetIds.length > 0 ? { targetIds } : null
}

function chooseSacrificeTargets(battle, targeting, { targetId, sacrificedId }) {
  const aim = { targeting, casterSide: getTurnSide(battle) }
  const sacrificed = battle.stacks.find(({ id }) => id === sacrificedId)
  return sacrificeTargetIds(battle.stacks, aim).includes(targetId) &&
    sacrificed &&
    canBeSacrificed(sacrificed, { ...aim, raisedId: targetId })
    ? { targetIds: [targetId], sacrificedId }
    : null
}

function chainOf(battle, { hero, spell, definitions, random }, { targeting, targetId, hex }) {
  const target = battle.stacks.find(({ id }) => id === targetId)
  const landedOn =
    hex && getStackHexes(target).some((own) => isSameHex(own, hex)) ? hex : target.hex
  const strikes = spell.chain.strikes[spellSkillLevel(hero, spell, definitions)]
  return chainTargetIds(battle, { targeting, targetId, hex: landedOn, strikes, random })
}

// The stacks a hero's spell hits when aimed at a stack or a hex: null when it can't be aimed
// there, `noOne` for a spell on every stack that finds none.
export function chooseHeroSpellTargets(battle, cast, { targetId, hex, sacrificedId }) {
  const { hero, spell, definitions } = cast
  const targeting = battleSpellTargeting({ hero, spell, definitions })
  if (spell.sacrifices) {
    return chooseSacrificeTargets(battle, targeting, { targetId, sacrificedId })
  }
  if (targeting.area) {
    return chooseAreaTargets(battle, targeting, hex)
  }
  const targetIds = spellTargetIds(battle, targeting)
  if (castsOnAllStacks(hero, spell, definitions)) {
    return targetIds.length === 0 ? { noOne: true } : { targetIds }
  }
  if (!targetIds.includes(targetId)) {
    return null
  }
  return spell.chain
    ? { targetIds: chainOf(battle, cast, { targeting, targetId, hex }) }
    : { targetIds: [targetId] }
}

const withSpecialty = ({ hero, spellId, definitions }, value, stack) =>
  raiseByPercent(value, specialtySpellPercent(hero, spellId, stack?.tier, definitions))

function healingsOf(battle, cast, targetIds) {
  const healing = spellHealing(cast)
  return Object.fromEntries(
    targetIds.map((id) => [
      id,
      withSpecialty(
        cast,
        healing,
        battle.stacks.find((stack) => stack.id === id)
      )
    ])
  )
}

function lastingWithSpecialty(battle, cast, targetIds) {
  const { hero, spellId, definitions } = cast
  const lasting = spellLasting(cast)
  const byTarget = targetIds.map((id) => {
    const stack = battle.stacks.find((candidate) => candidate.id === id)
    return [id, withSpellSpecialty(hero, spellId, lasting.effects, stack?.tier, definitions)]
  })
  return byTarget.every(([, effects]) => effects === lasting.effects)
    ? lasting
    : { ...lasting, effectsByTarget: Object.fromEntries(byTarget) }
}

function castDetail(battle, cast, targetIds) {
  const { hero, spell, definitions } = cast
  if (spell.clones) {
    return { rounds: cloneRounds(hero, definitions) }
  }
  if (spell.lasting) {
    return lastingWithSpecialty(battle, cast, targetIds)
  }
  if (spell.heals) {
    return { healings: healingsOf(battle, cast, targetIds) }
  }
  return {}
}

// The damage each stack hit takes, as it was when cast.
// Each jump of a chain spell halves what the stack before it took.
function damageHits(battle, cast, targetIds) {
  const { spell, spellId } = cast
  const damage = spellDamage(cast)
  const factor = spell.chain?.factor ?? 1
  return targetIds.map((stackId, place) => {
    const stack = battle.stacks.find(({ id }) => id === stackId)
    const lessened = getSpellDamageTaken(
      stack,
      withSpecialty(cast, damage, stack),
      spell.schools ?? [],
      spellId
    )
    return { stackId, damage: Math.floor(lessened * factor ** place) }
  })
}

// What a hero's cast on the chosen stacks saves: the damage, healing or lasting effects as cast.
export function heroCastDetail(battle, cast, { hex, targetIds, sacrificedId }) {
  const { hero, spell, definitions } = cast
  if (spell.sacrifices) {
    const sacrificed = battle.stacks.find(({ id }) => id === sacrificedId)
    const healing = sacrificeHealing({ hero, spell, definitions, sacrificed })
    return { targetId: targetIds[0], sacrificedId, healing }
  }
  if (spell.damage) {
    const hits = damageHits(battle, cast, targetIds)
    if (hex || castsOnAllStacks(hero, spell, definitions)) {
      return hex ? { hex, hits } : { hits }
    }
    return { targetId: targetIds[0], hits }
  }
  const detail = castDetail(battle, cast, targetIds)
  return targetIds.length === 1 && !castsOnAllStacks(hero, spell, definitions)
    ? { targetId: targetIds[0], ...detail }
    : { targetIds, ...detail }
}
