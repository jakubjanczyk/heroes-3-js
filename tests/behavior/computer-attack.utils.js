// What a test of a computer hero's attack needs: creatures whose AI value, by which the computer
// decides, is told apart from how they fight, and the turn that sets the attack off.

import { clickEndTurn } from './adventure-panels.utils.js'
import { waitMs } from './app.utils.js'
import { clickBattleButton, waitForBattleResults } from './battle.utils.js'
import { aCreatureDefinition } from './builders.js'

const COMPUTER_TURN_MS = 2000

const aCreature = ({ name, aiValue, power = 0, damage = 1, health = 1, speed = 5 }) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withAttack(power)
    .withDefense(power)
    .withDamage({ min: damage, max: damage })
    .withHealth(health)
    .withSpeed(speed)
    .withAiValue(aiValue)
    .build()

export const RIGGED_CREATURES = {
  KNIGHT: aCreature({ name: 'Knight', aiValue: 100, power: 20, damage: 50, health: 100 }),
  WEAKLING: aCreature({ name: 'Weakling', aiValue: 100 }),
  PUNCHBAG: aCreature({ name: 'Punchbag', aiValue: 1, health: 1000 }),
  PAPER_TIGER: aCreature({
    name: 'Paper Tiger',
    aiValue: 1,
    power: 50,
    damage: 1000,
    health: 1000
  }),
  GLASS_TIGER: aCreature({
    name: 'Glass Tiger',
    aiValue: 1,
    power: 50,
    damage: 1000,
    health: 100
  }),
  STINGER: aCreature({ name: 'Stinger', aiValue: 100, damage: 50, speed: 20 })
}

export async function endTurn(user) {
  await clickEndTurn(user)
  await waitMs(COMPUTER_TURN_MS)
}

export async function playWithAutoCombat(user) {
  await clickBattleButton(user, 'Auto combat')
  await waitForBattleResults()
}
