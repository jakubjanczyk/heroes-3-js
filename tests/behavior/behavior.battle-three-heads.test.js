// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { createMemoryEventLog, waitMs } from './app.utils.js'
import {
  attackBattleHexFrom,
  castSpellAt,
  clickBattleButton,
  moveActiveStackTo,
  readBattleStacks,
  readCombatMessages,
  readStackCountColour,
  reloadBattle,
  startBattle,
  startBattleWithStyles
} from './battle.utils.js'
import { aCaster, aFight, stack } from './battle-lasting-spells.fixtures.js'
import { aCreatureDefinition } from './builders.js'

const aBiter = ({ name = 'Biter', attack = 3, speed = 20, flying = true } = {}) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withAttack(attack)
    .withDamage({ min: 10, max: 10 })
    .withHealth(100)
    .withSpeed(speed)
    .withAbilities(flying ? ['flying'] : ['doubleWide'])
    .withThreeHeads(true)
    .build()

const aPlodder = ({ name = 'Plodder', fireShieldPercent } = {}) => {
  const plodder = aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withAttack(4)
    .withDefense(5)
    .withSpeed(1)
    .withAiValue(100)
  return (fireShieldPercent ? plodder.withFireShieldPercent(fireShieldPercent) : plodder).build()
}

const CREATURES = {
  BITER: aBiter(),
  SLOW_BITER: aBiter({ name: 'Slow Biter', attack: 5, speed: 2, flying: false }),
  PLODDER: aPlodder(),
  SHIELDED_PLODDER: aPlodder({ name: 'Shielded Plodder', fireShieldPercent: 20 }),
  RUNNER: aCreatureDefinition()
    .withName('Runner')
    .withNamePlural('Runners')
    .withAttack(1)
    .withDefense(3)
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
  WAITER: aCreatureDefinition()
    .withName('Waiter')
    .withNamePlural('Waiters')
    .withHealth(100)
    .withSpeed(10)
    .build(),
  BULK: aCreatureDefinition()
    .withName('Bulk')
    .withNamePlural('Bulks')
    .withAbilities(['doubleWide'])
    .build()
}

const aBitingFight = ({
  army,
  monster = 'PLODDER',
  count = 70,
  stacks = 7,
  secondarySkills = [],
  spells = ['BLIND']
}) =>
  aFight({
    hero: aCaster({ army, spells, secondarySkills }),
    monster,
    count,
    stacks,
    creatures: CREATURES
  })

const BITERS_AND_A_WAITER = [stack('BITER', 3), stack('WAITER', 1)]
const A_RUNNER_BITERS_AND_A_WAITER = [stack('RUNNER', 10), stack('BITER', 3), stack('WAITER', 1)]

const TARGET = { row: 6, column: 15 }
const BESIDE_THE_TARGET_FROM_TOP_LEFT = { row: 5, column: 15 }
const THE_OTHER_HEX_BESIDE_FROM_TOP_LEFT = { row: 6, column: 14 }

// One step left, the Plodders of rows 5, 6 and 7 stand in one column, so the Biters attacking the
// middle one from its right have one on each side.
const STEPPED_TARGET = { row: 6, column: 14 }
const ABOVE_THE_STEPPED_TARGET = { row: 5, column: 14 }
const BELOW_THE_STEPPED_TARGET = { row: 7, column: 14 }

const THREE_DIE_OF_TEN = 7
const SIX_DIE_OF_TEN = 4
const WITHOUT_SPELLS = 'purple'

const stackOn = ({ row, column }) =>
  readBattleStacks().find((found) => found.row === row && found.column === column)?.stack

const plodderHits = () =>
  readCombatMessages().filter((message) => message.startsWith('The Plodders do'))

const fireShieldBurns = () =>
  readCombatMessages().filter((message) => message.startsWith('The Fire Shield does'))

async function biteTheTargetFrom(user, side, target = TARGET) {
  await attackBattleHexFrom(user, target.row, target.column, side)
  await waitMs(1000)
}

async function moveTheRunnerTo(user, { row, column }) {
  await moveActiveStackTo(user, row, column)
  await waitMs(1000)
}

async function letThePloddersStepUp(user) {
  await clickBattleButton(user, 'Defend')
  await waitMs(300)
  await clickBattleButton(user, 'Defend')
  await waitMs(3000)
}

async function biteTheSteppedTarget(user) {
  await letThePloddersStepUp(user)
  await biteTheTargetFrom(user, 'right', STEPPED_TARGET)
}

describe('battle three heads behavior', () => {
  test('given the Biters attack the Plodders with Plodders on both hexes beside the target then all three stacks lose creatures', async () => {
    const { user } = await startBattle(aBitingFight({ army: BITERS_AND_A_WAITER }))

    await biteTheSteppedTarget(user)

    expect(stackOn(STEPPED_TARGET)).toBe(`Plodders ${THREE_DIE_OF_TEN}`)
    expect(stackOn(ABOVE_THE_STEPPED_TARGET)).toBe(`Plodders ${THREE_DIE_OF_TEN}`)
    expect(stackOn(BELOW_THE_STEPPED_TARGET)).toBe(`Plodders ${THREE_DIE_OF_TEN}`)
  })

  test("given a stack of the Biters' own side stands beside the target then it loses no creatures", async () => {
    const { user } = await startBattle(aBitingFight({ army: A_RUNNER_BITERS_AND_A_WAITER }))
    await moveTheRunnerTo(user, THE_OTHER_HEX_BESIDE_FROM_TOP_LEFT)

    await biteTheTargetFrom(user, 'top-left')

    expect(stackOn(THE_OTHER_HEX_BESIDE_FROM_TOP_LEFT)).toBe('Runners 10')
    expect(stackOn(BESIDE_THE_TARGET_FROM_TOP_LEFT)).toBe(`Plodders ${THREE_DIE_OF_TEN}`)
  })

  test("given the hexes beside the target are empty then the log names the target's losses", async () => {
    const { user } = await startBattle(
      aBitingFight({ army: BITERS_AND_A_WAITER, count: 10, stacks: 1 })
    )

    await biteTheTargetFrom(user, 'left')

    expect(readCombatMessages()).toContain('The Biters do 30 damage. 3 Plodders perish.')
  })

  test('given the Biters attack a two-hex stack whose other half is beside the struck hex then it takes the hit once', async () => {
    const { user } = await startBattle(
      aBitingFight({ army: BITERS_AND_A_WAITER, monster: 'BULK', count: 10, stacks: 1 })
    )

    await biteTheTargetFrom(user, 'top-right', STEPPED_TARGET)

    expect(stackOn(STEPPED_TARGET)).toBe(`Bulks ${THREE_DIE_OF_TEN}`)
    expect(readCombatMessages()).toContain('The Biters do 30 damage. 3 Bulks perish.')
  })

  test('given a two-hex stack stands beside the target then it loses creatures', async () => {
    const { user } = await startBattle(aBitingFight({ army: BITERS_AND_A_WAITER, monster: 'BULK' }))

    await biteTheTargetFrom(user, 'left', ABOVE_THE_STEPPED_TARGET)

    expect(stackOn(STEPPED_TARGET)).toBe(`Bulks ${THREE_DIE_OF_TEN}`)
  })

  test("given the Biters' hit kills the whole target then the stacks beside still lose creatures", async () => {
    const { user } = await startBattle(
      aBitingFight({ army: [stack('BITER', 4), stack('WAITER', 1)], count: 28 })
    )

    await biteTheSteppedTarget(user)

    expect(readCombatMessages()).toContain('The Biters do 120 damage. 12 creatures perish.')
  })

  test('given the heads hit the stacks beside then the log says the whole damage once and counts the creatures that perish', async () => {
    const { user } = await startBattle(aBitingFight({ army: BITERS_AND_A_WAITER }))

    await biteTheSteppedTarget(user)

    expect(readCombatMessages()).toContain('The Biters do 90 damage. 9 creatures perish.')
  })

  test("given a lucky strike then only the target's damage is doubled", async () => {
    const { user } = await startBattle(
      aBitingFight({
        army: BITERS_AND_A_WAITER,
        secondarySkills: [{ skill: 'LUCK', level: 'BASIC' }]
      }),
      { appConfig: { luckRandom: () => 0 } }
    )

    await biteTheSteppedTarget(user)

    expect(stackOn(STEPPED_TARGET)).toBe(`Plodders ${SIX_DIE_OF_TEN}`)
    expect(stackOn(ABOVE_THE_STEPPED_TARGET)).toBe(`Plodders ${THREE_DIE_OF_TEN}`)
    expect(stackOn(BELOW_THE_STEPPED_TARGET)).toBe(`Plodders ${THREE_DIE_OF_TEN}`)
  })

  test('given the heads hit the stacks beside then they do not strike back', async () => {
    const { user } = await startBattle(aBitingFight({ army: BITERS_AND_A_WAITER }))

    await biteTheSteppedTarget(user)

    expect(plodderHits()).toHaveLength(1)
  })

  test("given the Hitters attack the enemy's Biters and are struck back then the enemy stacks beside the Hitters lose creatures", async () => {
    const { user } = await startBattle(
      aBitingFight({
        army: [stack('RUNNER', 10), stack('HITTER', 5), stack('WAITER', 1)],
        monster: 'SLOW_BITER',
        count: 3,
        stacks: 1
      })
    )
    const besideHitters = { row: 5, column: 13 }
    await moveTheRunnerTo(user, besideHitters)

    await biteTheTargetFrom(user, 'left', STEPPED_TARGET)

    expect(stackOn(besideHitters)).toBe(`Runners ${THREE_DIE_OF_TEN}`)
  })

  test('given the stacks beside have a Fire Shield then each burns the Biters', async () => {
    const { user } = await startBattle(
      aBitingFight({ army: BITERS_AND_A_WAITER, monster: 'SHIELDED_PLODDER' })
    )

    await biteTheSteppedTarget(user)

    expect(fireShieldBurns()).toEqual([
      'The Fire Shield does 6 damage.',
      'The Fire Shield does 6 damage.',
      'The Fire Shield does 6 damage.'
    ])
  })

  test('given the heads hit a blinded stack then it is no longer blind', async () => {
    const { user } = await startBattleWithStyles(aBitingFight({ army: BITERS_AND_A_WAITER }))
    await castSpellAt(user, 'Blind', BESIDE_THE_TARGET_FROM_TOP_LEFT)

    await biteTheTargetFrom(user, 'top-left')

    expect(
      readStackCountColour(
        BESIDE_THE_TARGET_FROM_TOP_LEFT.row,
        BESIDE_THE_TARGET_FROM_TOP_LEFT.column
      )
    ).toBe(WITHOUT_SPELLS)
  })

  test('given the Biters bit three stacks when the page reloads then all three show the same counts', async () => {
    const eventLog = createMemoryEventLog()
    const scenario = aBitingFight({ army: BITERS_AND_A_WAITER })
    const { user } = await startBattle(scenario, { eventLog })
    await biteTheSteppedTarget(user)

    await reloadBattle(scenario, { eventLog })

    expect(stackOn(STEPPED_TARGET)).toBe(`Plodders ${THREE_DIE_OF_TEN}`)
    expect(stackOn(ABOVE_THE_STEPPED_TARGET)).toBe(`Plodders ${THREE_DIE_OF_TEN}`)
    expect(stackOn(BELOW_THE_STEPPED_TARGET)).toBe(`Plodders ${THREE_DIE_OF_TEN}`)
  })

  test("given Auto combat when the Biters' turn comes then they attack from where the heads hit the most stacks", async () => {
    const { user } = await startBattle(aBitingFight({ army: BITERS_AND_A_WAITER, spells: [] }), {
      battleStepDelayMs: 30
    })
    await letThePloddersStepUp(user)

    await clickBattleButton(user, 'Auto combat')
    await waitMs(1000)

    expect(readCombatMessages()).toContain('The Biters do 90 damage. 9 creatures perish.')
  })
})
