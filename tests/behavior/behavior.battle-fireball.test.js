// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { waitMs } from './app.utils.js'
import {
  attackBattleHexFrom,
  clickBattleButton,
  moveActiveStackTo,
  readBattleEffects,
  readBattleStacks,
  readCombatMessages,
  shootAt,
  startBattle
} from './battle.utils.js'
import { aCaster, aFight, stack } from './battle-lasting-spells.fixtures.js'
import { aCreatureDefinition } from './builders.js'

const BLASTER = aCreatureDefinition()
  .withName('Blaster')
  .withNamePlural('Blasters')
  .withAttack(3)
  .withDamage({ min: 20, max: 20 })
  .withSpeed(20)
  .withAbilities(['ranged', 'flying'])
  .withShots(10)
  .withAreaShot({ name: 'Fireball' })
  .build()

const aPlodder = (overrides = {}) => ({
  ...aCreatureDefinition()
    .withName('Plodder')
    .withNamePlural('Plodders')
    .withSpeed(1)
    .withAiValue(100)
    .build(),
  ...overrides
})

const HITTER = aCreatureDefinition()
  .withName('Hitter')
  .withNamePlural('Hitters')
  .withSpeed(21)
  .withAiValue(10000)
  .withAbilities(['flying'])
  .build()

const WAITER = aCreatureDefinition()
  .withName('Waiter')
  .withNamePlural('Waiters')
  .withSpeed(10)
  .build()

const aBlastingFight = ({ army = BLASTERS_AND_A_WAITER, plodder = aPlodder(), count = 70 } = {}) =>
  aFight({
    hero: aCaster({ army, spells: [] }),
    monster: 'PLODDER',
    count,
    stacks: 7,
    creatures: { BLASTER, PLODDER: plodder, HITTER, WAITER }
  })

const BLASTERS_AND_A_WAITER = [stack('BLASTER', 3), stack('WAITER', 1)]
const HITTERS_BLASTERS_AND_A_WAITER = [stack('HITTER', 10), stack('BLASTER', 3), stack('WAITER', 1)]

const TARGET = { row: 6, column: 15 }
const ABOVE_THE_TARGET = { row: 5, column: 15 }
const BELOW_THE_TARGET = { row: 7, column: 15 }
const NEXT_TO_THE_TARGET = { row: 6, column: 14 }

// Ten hexes from the Plodders who stepped up to column 14, but for the ones on row 7, eleven away.
const TEN_HEXES_FROM_THE_STEPPED_UP_TARGET = { row: 5, column: 4 }
const STEPPED_UP_TARGET = { row: 6, column: 14 }
const ABOVE_THE_STEPPED_UP_TARGET = { row: 5, column: 14 }
const BELOW_THE_STEPPED_UP_TARGET = { row: 7, column: 14 }

const STEPPED_UP_WIDE_FRONT = { row: 6, column: 13 }
const STEPPED_UP_BACK_HALF = { row: 6, column: 14 }
const NEXT_TO_THE_STEPPED_UP_FRONT = { row: 6, column: 12 }

const NEXT_TO_THE_PLODDERS = { row: 5, column: 13 }
const PLODDERS_NEXT_TO_THE_BLASTERS = { row: 5, column: 14 }
const NEXT_TO_THE_ATTACKED_PLODDERS = { row: 4, column: 15 }

const HALVED_FIREBALL_KILLS_THREE_OF_TEN = 7
const FULL_FIREBALL_KILLS_SIX_OF_TEN = 4
const HALVED_FIREBALL_KILLS_TWO_OF_TEN_HITTERS = 8
const HALVED_MELEE_HIT_ON_THE_STRUCK_BACK_PLODDERS = 4

const FIREBALL_ON_TWO_PLODDER_STACKS = 'The Blasters do 60 damage. 6 creatures perish.'

const blastersFirstShot = () =>
  readCombatMessages().find((message) => message.startsWith('The Blasters do'))

const stackOn = ({ row, column }) =>
  readBattleStacks().find((found) => found.row === row && found.column === column)?.stack

async function shootTheTarget(user, target = TARGET) {
  await shootAt(user, target.row, target.column)
  await waitMs(1000)
}

async function flyTheHittersNextToTheTarget(user) {
  await moveActiveStackTo(user, NEXT_TO_THE_TARGET.row, NEXT_TO_THE_TARGET.column)
  await waitMs(1000)
}

async function letThePloddersStepUp(user) {
  await clickBattleButton(user, 'Defend')
  await waitMs(300)
  await clickBattleButton(user, 'Defend')
  await waitMs(300)
  await clickBattleButton(user, 'Defend')
  await waitMs(3000)
}

async function moveTheBlastersTo(user, { row, column }) {
  await moveActiveStackTo(user, row, column)
  await waitMs(1000)
  await clickBattleButton(user, 'Defend')
  await waitMs(3000)
}

describe('battle fireball behavior', () => {
  test('given the Blasters shoot the Plodders with Plodders on the hexes around them then every stack loses creatures', async () => {
    const { user } = await startBattle(aBlastingFight())

    await shootTheTarget(user)

    expect(stackOn(TARGET)).toBe(`Plodders ${HALVED_FIREBALL_KILLS_THREE_OF_TEN}`)
    expect(stackOn(ABOVE_THE_TARGET)).toBe(`Plodders ${HALVED_FIREBALL_KILLS_THREE_OF_TEN}`)
    expect(stackOn(BELOW_THE_TARGET)).toBe(`Plodders ${HALVED_FIREBALL_KILLS_THREE_OF_TEN}`)
  })

  test('given the Blasters shoot then one fireball bursts centred on the target', async () => {
    const { user } = await startBattle(aBlastingFight())

    await shootAt(user, TARGET.row, TARGET.column)
    await waitMs(200)

    expect(readBattleEffects()).toEqual([{ effect: 'Fireball', ...TARGET }])
  })

  test("given a stack of the Blasters' own side stands next to the target then it loses creatures too", async () => {
    const { user } = await startBattle(aBlastingFight({ army: HITTERS_BLASTERS_AND_A_WAITER }))
    await flyTheHittersNextToTheTarget(user)

    await shootTheTarget(user)

    expect(stackOn(NEXT_TO_THE_TARGET)).toBe(`Hitters ${HALVED_FIREBALL_KILLS_TWO_OF_TEN_HITTERS}`)
  })

  test('given the shot kills the whole target then the stacks around are killed too', async () => {
    const { user } = await startBattle(aBlastingFight({ count: 14 }))

    await shootTheTarget(user)

    expect(stackOn(ABOVE_THE_TARGET)).toBe('Dead Plodders')
    expect(stackOn(BELOW_THE_TARGET)).toBe('Dead Plodders')
  })

  test.each([
    ['immune to Fire spells', { spellSchoolImmunity: ['FIRE'] }],
    ['resistant to all magic', { magicResistance: 100 }],
    ['taking half the damage of spells', { spellDamageReduction: 50 }]
  ])('given the Plodders are %s then the stacks around lose as many creatures as any', async (_, overrides) => {
    const { user } = await startBattle(aBlastingFight({ plodder: aPlodder(overrides) }))

    await shootTheTarget(user)

    expect(stackOn(ABOVE_THE_TARGET)).toBe(`Plodders ${HALVED_FIREBALL_KILLS_THREE_OF_TEN}`)
  })

  test('given a stack around stands more than ten hexes from the Blasters while the target is closer then only that stack loses half as many', async () => {
    const { user } = await startBattle(aBlastingFight())
    await moveTheBlastersTo(user, TEN_HEXES_FROM_THE_STEPPED_UP_TARGET)

    await shootTheTarget(user, STEPPED_UP_TARGET)

    expect(stackOn(ABOVE_THE_STEPPED_UP_TARGET)).toBe(`Plodders ${FULL_FIREBALL_KILLS_SIX_OF_TEN}`)
    expect(stackOn(BELOW_THE_STEPPED_UP_TARGET)).toBe(
      `Plodders ${HALVED_FIREBALL_KILLS_THREE_OF_TEN}`
    )
  })

  // The Plodders on row 5 step up next to the Blasters and attack them, and 3 die to the strike
  // back, which leaves the top one wounded; the Blasters' melee hit, at half damage, kills 3 more.
  test('given an enemy stands next to the Blasters then their attack hits only the target', async () => {
    const { user } = await startBattle(aBlastingFight())
    await moveTheBlastersTo(user, NEXT_TO_THE_PLODDERS)

    await attackBattleHexFrom(
      user,
      PLODDERS_NEXT_TO_THE_BLASTERS.row,
      PLODDERS_NEXT_TO_THE_BLASTERS.column,
      'left'
    )
    await waitMs(1000)

    expect(stackOn(PLODDERS_NEXT_TO_THE_BLASTERS)).toBe(
      `Plodders ${HALVED_MELEE_HIT_ON_THE_STRUCK_BACK_PLODDERS}`
    )
    expect(stackOn(NEXT_TO_THE_ATTACKED_PLODDERS)).toBe('Plodders 10')
  })

  test('given the Blasters shoot a two-hex stack on its back half then a stack next to only its front half is not hit', async () => {
    const { user } = await startBattle(
      aBlastingFight({
        army: HITTERS_BLASTERS_AND_A_WAITER,
        plodder: aPlodder({ abilities: ['doubleWide'] })
      })
    )
    await letThePloddersStepUp(user)
    await moveActiveStackTo(
      user,
      NEXT_TO_THE_STEPPED_UP_FRONT.row,
      NEXT_TO_THE_STEPPED_UP_FRONT.column
    )
    await waitMs(1000)

    await shootTheTarget(user, STEPPED_UP_BACK_HALF)

    expect(stackOn(STEPPED_UP_WIDE_FRONT)).toBe(`Plodders ${HALVED_FIREBALL_KILLS_THREE_OF_TEN}`)
    expect(stackOn(NEXT_TO_THE_STEPPED_UP_FRONT)).toBe('Hitters 10')
  })

  test("given the nearest target's fireball would hurt their own stack more than the enemy when Auto combat plays the Blasters then they shoot another target", async () => {
    const { user } = await startBattle(aBlastingFight({ army: HITTERS_BLASTERS_AND_A_WAITER }), {
      battleStepDelayMs: 30
    })
    await flyTheHittersNextToTheTarget(user)

    await clickBattleButton(user, 'Auto combat')
    await waitMs(300)

    expect(blastersFirstShot()).toBe(FIREBALL_ON_TWO_PLODDER_STACKS)
  })
})
