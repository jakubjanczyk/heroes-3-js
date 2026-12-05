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
import { aCaster, aFight, aFightWithAHero, stack } from './battle-lasting-spells.fixtures.js'
import { aCreatureDefinition, aHero, aWarMachineDefinition } from './builders.js'

const CLOUDER = aCreatureDefinition()
  .withName('Clouder')
  .withNamePlural('Clouders')
  .withAttack(3)
  .withDamage({ min: 20, max: 20 })
  .withSpeed(20)
  .withAbilities(['ranged', 'flying'])
  .withShots(10)
  .withAreaShot({ name: 'Death Cloud', livingOnly: true })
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

const aHitter = (abilities = []) =>
  aCreatureDefinition()
    .withName('Hitter')
    .withNamePlural('Hitters')
    .withSpeed(21)
    .withAiValue(10000)
    .withAbilities(['flying', ...abilities])
    .build()

const WAITER = aCreatureDefinition()
  .withName('Waiter')
  .withNamePlural('Waiters')
  .withSpeed(10)
  .build()

const CLOUDERS_AND_A_WAITER = [stack('CLOUDER', 3), stack('WAITER', 1)]
const HITTERS_CLOUDERS_AND_A_WAITER = [stack('HITTER', 10), stack('CLOUDER', 3), stack('WAITER', 1)]

const aCloudingFight = ({
  army = CLOUDERS_AND_A_WAITER,
  plodder = aPlodder(),
  hitter = aHitter()
} = {}) =>
  aFight({
    hero: aCaster({ army, spells: [] }),
    monster: 'PLODDER',
    count: 70,
    stacks: 7,
    creatures: { CLOUDER, PLODDER: plodder, HITTER: hitter, WAITER }
  })

const STURDY_AMMO_CART = aCreatureDefinition()
  .withName('Ammo Cart')
  .withNamePlural('Ammo Carts')
  .withHealth(1000)
  .withSpeed(0)
  .withAbilities(['warMachine'])
  .build()

const AMMO_CART = aWarMachineDefinition()
  .withName('Ammo Cart')
  .withSlot('AMMO_CART')
  .withCreature('STURDY_AMMO_CART')
  .build()

const SEVEN_PLODDER_STACKS = Array.from({ length: 7 }, () => stack('PLODDER', 10))

const aFightWithAnAmmoCart = () =>
  aFightWithAHero({
    hero: aCaster({ army: CLOUDERS_AND_A_WAITER, spells: [] }),
    enemy: aHero()
      .withId('hero-2')
      .withName('Valeska')
      .ownedBy('blue')
      .withPrimarySkills({ attack: 0, defense: 0, power: 1, knowledge: 1 })
      .withArmy(SEVEN_PLODDER_STACKS)
      .withArtifacts(['AMMO_CART']),
    creatures: { CLOUDER, PLODDER: aPlodder(), WAITER, STURDY_AMMO_CART },
    artifacts: { AMMO_CART }
  })

const TARGET = { row: 6, column: 15 }
const NEXT_TO_THE_AMMO_CART = { row: 3, column: 15 }
const CLOUD_ON_PLODDERS_AND_THE_AMMO_CART = 'The Clouders do 60 damage. 3 creatures perish.'
const ABOVE_THE_TARGET = { row: 5, column: 15 }
const BELOW_THE_TARGET = { row: 7, column: 15 }
const NEXT_TO_THE_TARGET = { row: 6, column: 14 }

const NEXT_TO_THE_PLODDERS = { row: 5, column: 13 }
const PLODDERS_NEXT_TO_THE_CLOUDERS = { row: 5, column: 14 }
const NEXT_TO_THE_ATTACKED_PLODDERS = { row: 4, column: 15 }

const HALVED_CLOUD_KILLS_THREE_OF_TEN = 7
const HALVED_CLOUD_KILLS_TWO_OF_TEN_HITTERS = 8
const HALVED_MELEE_HIT_ON_THE_STRUCK_BACK_PLODDERS = 4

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

async function moveTheCloudersTo(user, { row, column }) {
  await moveActiveStackTo(user, row, column)
  await waitMs(1000)
  await clickBattleButton(user, 'Defend')
  await waitMs(3000)
}

describe('battle death cloud behavior', () => {
  test('given the Clouders shoot the Plodders with Plodders on the hexes around them then every stack loses creatures', async () => {
    const { user } = await startBattle(aCloudingFight())

    await shootTheTarget(user)

    expect(stackOn(TARGET)).toBe(`Plodders ${HALVED_CLOUD_KILLS_THREE_OF_TEN}`)
    expect(stackOn(ABOVE_THE_TARGET)).toBe(`Plodders ${HALVED_CLOUD_KILLS_THREE_OF_TEN}`)
    expect(stackOn(BELOW_THE_TARGET)).toBe(`Plodders ${HALVED_CLOUD_KILLS_THREE_OF_TEN}`)
  })

  test('given the Clouders shoot then one death cloud bursts centred on the target', async () => {
    const { user } = await startBattle(aCloudingFight())

    await shootAt(user, TARGET.row, TARGET.column)
    await waitMs(200)

    expect(readBattleEffects()).toEqual([{ effect: 'Death Cloud', ...TARGET }])
  })

  test.each([
    ['undead', 'undead'],
    ['non-living', 'nonLiving']
  ])('given %s Hitters stand next to the target then they lose no creatures', async (_, ability) => {
    const { user } = await startBattle(
      aCloudingFight({ army: HITTERS_CLOUDERS_AND_A_WAITER, hitter: aHitter([ability]) })
    )
    await flyTheHittersNextToTheTarget(user)

    await shootTheTarget(user)

    expect(stackOn(NEXT_TO_THE_TARGET)).toBe('Hitters 10')
  })

  test('given the Clouders shoot undead Plodders then the target loses creatures', async () => {
    const { user } = await startBattle(
      aCloudingFight({ plodder: aPlodder({ abilities: ['undead'] }) })
    )

    await shootTheTarget(user)

    expect(stackOn(TARGET)).toBe(`Plodders ${HALVED_CLOUD_KILLS_THREE_OF_TEN}`)
  })

  test('given the Clouders shoot undead Plodders then the living Hitters next to them lose creatures', async () => {
    const { user } = await startBattle(
      aCloudingFight({
        army: HITTERS_CLOUDERS_AND_A_WAITER,
        plodder: aPlodder({ abilities: ['undead'] })
      })
    )
    await flyTheHittersNextToTheTarget(user)

    await shootTheTarget(user)

    expect(stackOn(NEXT_TO_THE_TARGET)).toBe(`Hitters ${HALVED_CLOUD_KILLS_TWO_OF_TEN_HITTERS}`)
  })

  test("given a living stack of the Clouders' own side stands next to the target then it loses creatures too", async () => {
    const { user } = await startBattle(aCloudingFight({ army: HITTERS_CLOUDERS_AND_A_WAITER }))
    await flyTheHittersNextToTheTarget(user)

    await shootTheTarget(user)

    expect(stackOn(NEXT_TO_THE_TARGET)).toBe(`Hitters ${HALVED_CLOUD_KILLS_TWO_OF_TEN_HITTERS}`)
  })

  test('given a war machine stands next to the target then it loses health too', async () => {
    const { user } = await startBattle(aFightWithAnAmmoCart())

    await shootTheTarget(user, NEXT_TO_THE_AMMO_CART)

    expect(readCombatMessages()).toContain(CLOUD_ON_PLODDERS_AND_THE_AMMO_CART)
  })

  // The Plodders on row 5 step up next to the Clouders and attack them, and 3 die to the strike
  // back, which leaves the top one wounded; the Clouders' melee hit, at half damage, kills 3 more.
  test('given an enemy stands next to the Clouders then their attack hits only the target', async () => {
    const { user } = await startBattle(aCloudingFight())
    await moveTheCloudersTo(user, NEXT_TO_THE_PLODDERS)

    await attackBattleHexFrom(
      user,
      PLODDERS_NEXT_TO_THE_CLOUDERS.row,
      PLODDERS_NEXT_TO_THE_CLOUDERS.column,
      'left'
    )
    await waitMs(1000)

    expect(stackOn(PLODDERS_NEXT_TO_THE_CLOUDERS)).toBe(
      `Plodders ${HALVED_MELEE_HIT_ON_THE_STRUCK_BACK_PLODDERS}`
    )
    expect(stackOn(NEXT_TO_THE_ATTACKED_PLODDERS)).toBe('Plodders 10')
  })

  test('given the cloud hits the stacks around the target then the log adds up the damage and counts the creatures', async () => {
    const { user } = await startBattle(aCloudingFight())

    await shootTheTarget(user)

    expect(readCombatMessages()).toContain('The Clouders do 90 damage. 9 creatures perish.')
  })
})
