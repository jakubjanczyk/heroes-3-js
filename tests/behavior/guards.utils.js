import { flushMicrotasks, waitMs } from './app.utils.js'
import { clickBattleHex, closeBattleResults, readBattleStacks, retreat } from './battle.utils.js'

export const NINE_MONKS = [{ creature: 'MONK', count: 9 }]
export const MARKSMEN = [{ creature: 'MARKSMAN', count: 20 }]

// With the lowest rolls the Marksmen, faster than the Monks, shoot first and kill one Monk
// (30 health) in two turns' shooting. The hero retreats on their next turn.
export const SURVIVING_MONKS = 'Monks 8'

export async function killAMonkAndRetreat(user) {
  await clickBattleHex(user, 6, 15)
  await waitMs()
  await retreat(user)
  await closeBattleResults(user)
  await flushMicrotasks()
}

export function readGuardStacks() {
  return readBattleStacks()
    .filter(({ column }) => column >= 14)
    .map(({ stack }) => stack)
}
