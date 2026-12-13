// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { createMemoryEventLog, waitMs } from './app.utils.js'
import {
  attackBattleHexFrom,
  clickBattleButton,
  moveActiveStackTo,
  readBattleStacks,
  readCombatMessages,
  reloadBattle,
  startBattle
} from './battle.utils.js'
import { aCaster, aFight, stack } from './battle-lasting-spells.fixtures.js'
import { aCreatureDefinition } from './builders.js'

const aBiter = ({ name = 'Biter', speed = 20, abilities = ['flying', 'doubleWide'] } = {}) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withDamage({ min: 10, max: 10 })
    .withHealth(100)
    .withSpeed(speed)
    .withAbilities([...abilities, 'noRetaliation'])
    .withAttacksAllAdjacent(true)
    .build()

const aPlodder = ({ name = 'Plodder', speed = 1 } = {}) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withSpeed(speed)
    .withAiValue(100)
    .build()

const CREATURES = {
  BITER: aBiter(),
  SLOW_BITER: aBiter({ name: 'Slow Biter', speed: 1, abilities: ['doubleWide'] }),
  PLODDER: aPlodder(),
  STEPPING_PLODDER: aPlodder({ name: 'Stepping Plodder', speed: 2 }),
  RUNNER: aCreatureDefinition()
    .withName('Runner')
    .withNamePlural('Runners')
    .withSpeed(21)
    .withAbilities(['flying'])
    .build(),
  HITTER: aCreatureDefinition()
    .withName('Hitter')
    .withNamePlural('Hitters')
    .withHealth(100)
    .withSpeed(19)
    .withAbilities(['flying'])
    .build(),
  BULK: aCreatureDefinition()
    .withName('Bulk')
    .withNamePlural('Bulks')
    .withAbilities(['doubleWide'])
    .build()
}

const aBitingFight = ({ army, monster = 'PLODDER', count = 70, stacks = 7 }) =>
  aFight({
    hero: aCaster({ army, spells: [] }),
    monster,
    count,
    stacks,
    creatures: CREATURES
  })

const BITERS_AND_A_PIKEMAN = [stack('BITER', 3), stack('PIKEMAN', 1)]

const TARGET = { row: 3, column: 15 }
const BELOW_THE_BITERS = { row: 5, column: 15 }
const TWO_HEXES_AWAY = { row: 6, column: 15 }
const BEHIND_THE_BITERS = { row: 4, column: 13 }

const STEPPED_TARGET = { row: 6, column: 13 }
const ABOVE_THE_BACK_HALF = { row: 5, column: 13 }
const BELOW_THE_BACK_HALF = { row: 7, column: 13 }

const BULKS = { row: 6, column: 15 }
const THE_ENEMY_BITERS = { row: 6, column: 15 }
const ABOVE_THE_ENEMY_BITERS = { row: 5, column: 15 }

const THREE_DIE_OF_TEN = 7
const TWO_DIE_OF_TEN_BEHIND_THE_HEROS_DEFENSE = 8
const THIRTY_WITH_THE_HEROS_ATTACK = 31
const FORTY_ON_EACH_OF_TWO_STACKS_WITH_THE_HEROS_ATTACK = 84

const stackOn = ({ row, column }) =>
  readBattleStacks().find((found) => found.row === row && found.column === column)?.stack

const plodderHits = () =>
  readCombatMessages().filter((message) => message.startsWith('The Plodders do'))

async function biteFrom(user, side, { row, column } = TARGET) {
  await attackBattleHexFrom(user, row, column, side)
  await waitMs(1000)
}

async function moveTheRunnerTo(user, { row, column }) {
  await moveActiveStackTo(user, row, column)
  await waitMs(4000)
}

async function letThePloddersStepUp(user) {
  await clickBattleButton(user, 'Defend')
  await waitMs(300)
  await clickBattleButton(user, 'Defend')
  await waitMs(3000)
}

describe('battle attacks all adjacent behavior', () => {
  test('given the Biters attack the Plodders with another enemy stack next to the Biters away from the target then both lose creatures', async () => {
    const { user } = await startBattle(aBitingFight({ army: BITERS_AND_A_PIKEMAN }))

    await biteFrom(user, 'bottom-left')

    expect(stackOn(TARGET)).toBe(`Plodders ${THREE_DIE_OF_TEN}`)
    expect(stackOn(BELOW_THE_BITERS)).toBe(`Plodders ${THREE_DIE_OF_TEN}`)
  })

  test('given an enemy stack stands two hexes away from the Biters then it loses no creatures', async () => {
    const { user } = await startBattle(aBitingFight({ army: BITERS_AND_A_PIKEMAN }))

    await biteFrom(user, 'bottom-left')

    expect(stackOn(TWO_HEXES_AWAY)).toBe('Plodders 10')
  })

  test("given a stack of the Biters' own side stands next to them then it loses no creatures", async () => {
    const { user } = await startBattle(
      aBitingFight({ army: [stack('RUNNER', 10), stack('BITER', 3), stack('PIKEMAN', 1)] })
    )
    await moveTheRunnerTo(user, BEHIND_THE_BITERS)

    await biteFrom(user, 'bottom-left')

    expect(stackOn(BEHIND_THE_BITERS)).toBe('Runners 10')
  })

  test('given a two-hex enemy stack touches the Biters with both halves then it takes the hit once', async () => {
    const { user } = await startBattle(
      aBitingFight({ army: BITERS_AND_A_PIKEMAN, monster: 'BULK', count: 10, stacks: 1 })
    )

    await biteFrom(user, 'top-right', BULKS)

    expect(readCombatMessages()).toContain(
      `The Biters do ${THIRTY_WITH_THE_HEROS_ATTACK} damage. 3 Bulks perish.`
    )
  })

  test('given a two-hex Biters stack then the enemies next to its back half lose creatures too', async () => {
    const { user } = await startBattle(
      aBitingFight({ army: BITERS_AND_A_PIKEMAN, monster: 'STEPPING_PLODDER' })
    )
    await letThePloddersStepUp(user)

    await biteFrom(user, 'right', STEPPED_TARGET)

    expect(stackOn(ABOVE_THE_BACK_HALF)).toBe(`Stepping Plodders ${THREE_DIE_OF_TEN}`)
    expect(stackOn(BELOW_THE_BACK_HALF)).toBe(`Stepping Plodders ${THREE_DIE_OF_TEN}`)
  })

  test('given the Biters attack then neither the target nor the others strike back', async () => {
    const { user } = await startBattle(aBitingFight({ army: BITERS_AND_A_PIKEMAN }))

    await biteFrom(user, 'bottom-left')

    expect(plodderHits()).toHaveLength(0)
  })

  test("given the Hitters attack the enemy's Biters and are struck back then the other stacks next to the Biters lose creatures too", async () => {
    const { user } = await startBattle(
      aBitingFight({
        army: [stack('RUNNER', 10), stack('HITTER', 5), stack('PIKEMAN', 1)],
        monster: 'SLOW_BITER',
        count: 3,
        stacks: 1
      })
    )
    await moveTheRunnerTo(user, ABOVE_THE_ENEMY_BITERS)

    await biteFrom(user, 'left', THE_ENEMY_BITERS)

    expect(stackOn(ABOVE_THE_ENEMY_BITERS)).toBe(
      `Runners ${TWO_DIE_OF_TEN_BEHIND_THE_HEROS_DEFENSE}`
    )
  })

  test("given the Biters' hit kills the whole target then the other stacks next to them still lose creatures", async () => {
    const { user } = await startBattle(
      aBitingFight({ army: [stack('BITER', 4), stack('PIKEMAN', 1)], count: 28 })
    )

    await biteFrom(user, 'bottom-left')

    expect(readCombatMessages()).toContain(
      `The Biters do ${FORTY_ON_EACH_OF_TWO_STACKS_WITH_THE_HEROS_ATTACK} damage. 8 creatures perish.`
    )
  })

  test('given the Biters hit several stacks when the page reloads then all show the same counts', async () => {
    const eventLog = createMemoryEventLog()
    const scenario = aBitingFight({ army: BITERS_AND_A_PIKEMAN })
    const { user } = await startBattle(scenario, { eventLog })
    await biteFrom(user, 'bottom-left')

    await reloadBattle(scenario, { eventLog })

    expect(stackOn(TARGET)).toBe(`Plodders ${THREE_DIE_OF_TEN}`)
    expect(stackOn(BELOW_THE_BITERS)).toBe(`Plodders ${THREE_DIE_OF_TEN}`)
  })
})
