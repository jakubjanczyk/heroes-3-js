import { getStackHexes } from './battle.js'
import { isCoveredCorpse } from './battle-sacrifice.js'
import { isBerserk } from './battle-stats.js'
import { isOnBattlefield } from './battlefield.js'

const canTurnIntoDemons = (corpse) =>
  corpse.count === 0 &&
  !corpse.raisedAs &&
  !corpse.sacrificed &&
  !corpse.cloneOf &&
  !corpse.warMachine &&
  !corpse.nonLiving &&
  !corpse.undead

// As much health of Demons as the summoners can raise and the dead stack had, and never more
// Demons than it had creatures.
export function countDemonsFrom(battle, summoners, corpse) {
  const { creature, healthPerCreature } = summoners.summonsDemons
  const demonHealth = battle.definitions?.monsters?.[creature]?.health ?? 0
  if (demonHealth <= 0) {
    return 0
  }
  const health = Math.min(corpse.initialCount * corpse.health, summoners.count * healthPerCreature)
  return Math.min(Math.floor(health / demonHealth), corpse.initialCount)
}

const canSummon = (stack) =>
  Boolean(stack?.summonsDemons) && stack.summonsLeft > 0 && stack.count > 0 && !isBerserk(stack)

export const getSummonCorpses = (battle, summoners) =>
  !battle.magicBlocked && canSummon(summoners)
    ? battle.stacks.filter(
        (corpse) =>
          corpse.side === summoners.side &&
          canTurnIntoDemons(corpse) &&
          !isCoveredCorpse(battle.stacks, corpse) &&
          countDemonsFrom(battle, summoners, corpse) > 0
      )
    : []

// The Demons rise on the back half of a double-wide corpse, unless it lies off the battlefield.
function demonsHexOn(corpse) {
  const back = getStackHexes(corpse).at(-1)
  return isOnBattlefield(back) ? back : corpse.hex
}

export function planSummon(battle, summoners, corpseId) {
  const corpse = getSummonCorpses(battle, summoners).find(({ id }) => id === corpseId)
  return corpse
    ? { corpseId, count: countDemonsFrom(battle, summoners, corpse), hex: demonsHexOn(corpse) }
    : null
}

// The computer summons from the corpse giving the most Demons.
export function planSummonMost(battle, summoners) {
  const best = getSummonCorpses(battle, summoners).reduce(
    (most, corpse) =>
      !most || countDemonsFrom(battle, summoners, corpse) > countDemonsFrom(battle, summoners, most)
        ? corpse
        : most,
    null
  )
  return best ? planSummon(battle, summoners, best.id) : null
}
