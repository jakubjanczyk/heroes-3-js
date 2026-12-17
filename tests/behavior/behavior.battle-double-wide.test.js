// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { createMemoryEventLog, readGameData, setupMovementBehaviorApp } from './app.utils.js'
import {
  attackBattleHexFrom,
  isBattleHexReachable,
  moveActiveStackTo,
  readActiveStack,
  readBattleStacks,
  readCombatMessages,
  startBattle
} from './battle.utils.js'
import { aHero, aMonster, aScenario } from './builders.js'

const monsters = readGameData('monsters.json')

const stack = (creature, count) => ({ creature, count })

// Every damage roll lands on the lowest damage.
// Cavaliers, Champions, Griffins and Royal Griffins are double-wide; Angels, Pikemen and
// Skeletons are not.
// The monster stays one stack.
const aFight = ({ army, monsterType = 'PIKEMAN', monsterCount = 10 }) =>
  aScenario()
    .withSize(3)
    .withEntities(
      aHero().withArmy(army),
      aMonster().withType(monsterType).withCount(monsterCount).withStacks(1).at(1, 0)
    )
    .withDefinitions({ monsters })

const stackAt = (name, row, column) => ({ stack: name, row, column })

describe('battle double-wide creatures behavior', () => {
  test('given double-wide creatures on both sides when battle opens then both halves of each stack start inside the playable grid', async () => {
    // Griffins are slower than Cavaliers, so they have not moved yet.
    await startBattle(aFight({ army: [stack('CAVALIER', 5)], monsterType: 'GRIFFIN' }))

    expect(readBattleStacks()).toEqual(
      expect.arrayContaining([
        stackAt('Cavaliers (back half)', 6, 1),
        stackAt('Cavaliers 5', 6, 2),
        stackAt('Griffins 10', 6, 14),
        stackAt('Griffins (back half)', 6, 15)
      ])
    )
  })

  test('clicking the first column places the back half there and keeps the front in the second column', async () => {
    const { user } = await startBattle(aFight({ army: [stack('CAVALIER', 5)] }))

    await moveActiveStackTo(user, 4, 1)

    expect(readBattleStacks()).toContainEqual(stackAt('Cavaliers (back half)', 4, 1))
    expect(readBattleStacks()).toContainEqual(stackAt('Cavaliers 5', 4, 2))
  })

  test('given a double-wide stack when the player moves it then its front half goes to the hex and its back half follows', async () => {
    const { user } = await startBattle(aFight({ army: [stack('CAVALIER', 5)] }))

    await moveActiveStackTo(user, 6, 5)

    expect(readBattleStacks()).toEqual(
      expect.arrayContaining([stackAt('Cavaliers (back half)', 6, 4), stackAt('Cavaliers 5', 6, 5)])
    )
  })

  test('given a double-wide stack when the player clicks a hex only its back half fits on then it moves with its back half there', async () => {
    // The Skeletons stand on 9,1, so the Cavalier's back half would have nowhere to go on 9,2.
    const { user } = await startBattle(
      aFight({ army: [stack('CAVALIER', 1), stack('SKELETON', 1)] })
    )

    await moveActiveStackTo(user, 9, 2)

    expect(readBattleStacks()).toEqual(
      expect.arrayContaining([stackAt('Cavalier (back half)', 9, 2), stackAt('Cavalier 1', 9, 3)])
    )
  })

  test('given a free hex within reach with stacks on both sides then a double-wide stack cannot move there', async () => {
    const { user } = await startBattle(
      aFight({ army: [stack('CAVALIER', 1), stack('SKELETON', 1), stack('SKELETON', 1)] })
    )
    await moveActiveStackTo(user, 3, 3)
    await moveActiveStackTo(user, 7, 1)
    await moveActiveStackTo(user, 7, 3)

    expect(readActiveStack()).toEqual(stackAt('Cavalier 1', 3, 3))
    expect(isBattleHexReachable(7, 2)).toBe(false)
  })

  test('given a double-wide stack then other stacks cannot move onto either half of it', async () => {
    // Angels are faster than Cavaliers, so they act first in every round.
    const { user } = await startBattle(aFight({ army: [stack('ANGEL', 1), stack('CAVALIER', 1)] }))
    await moveActiveStackTo(user, 3, 2)
    await moveActiveStackTo(user, 9, 5)

    expect([isBattleHexReachable(9, 4), isBattleHexReachable(9, 5)]).toEqual([false, false])
  })

  test('given a double-wide monster when the player clicks its back half then the stack attacks it', async () => {
    const { user } = await startBattle(
      aFight({ army: [stack('ANGEL', 2)], monsterType: 'CHAMPION', monsterCount: 5 })
    )
    // The Angels stay out of reach; the Champions walk 9 hexes, their back half to row 6, column 6.
    await moveActiveStackTo(user, 6, 2)

    await attackBattleHexFrom(user, 6, 6, 'top-left')

    // 100 damage, +20% for 20 Attack against 16 Defense, against 100 health each.
    expect(readCombatMessages()[0]).toBe('The Angels do 120 damage. One Champion perishes.')
  })

  test('given the front half has no room on the side pointed at then a double-wide stack attacks with its back half there', async () => {
    // Angels are faster than Royal Griffins; on 5,9 they leave no room for the back half of
    // Royal Griffins standing on 5,10. The Pikemen walk up to row 6, column 11.
    const { user } = await startBattle(
      aFight({ army: [stack('ANGEL', 1), stack('ROYAL_GRIFFIN', 10)] })
    )
    await moveActiveStackTo(user, 2, 2)
    await moveActiveStackTo(user, 9, 5)
    await moveActiveStackTo(user, 5, 9)

    await attackBattleHexFrom(user, 6, 11, 'top-left')

    expect(readBattleStacks()).toEqual(
      expect.arrayContaining([
        stackAt('Royal Griffins (back half)', 5, 10),
        stackAt('Royal Griffins 10', 5, 11)
      ])
    )
  })

  test('given a double-wide stack moved when the page reloads then it still stands on both hexes', async () => {
    const eventLog = createMemoryEventLog()
    const scenario = aFight({ army: [stack('CAVALIER', 5)] })
    const { user } = await startBattle(scenario, { eventLog })
    await moveActiveStackTo(user, 6, 5)

    await setupMovementBehaviorApp({ loadGameOptions: scenario.build(), eventLog })

    expect(readBattleStacks()).toEqual(
      expect.arrayContaining([stackAt('Cavaliers (back half)', 6, 4), stackAt('Cavaliers 5', 6, 5)])
    )
  })
})
