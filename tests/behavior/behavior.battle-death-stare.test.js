// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { createMemoryEventLog, waitMs } from './app.utils.js'
import {
  attackBattleHexFrom,
  holdRightButtonOnBattleHex,
  moveActiveStackTo,
  readBattleEffects,
  readBattleStacks,
  readCombatMessages,
  reloadBattle,
  startBattle
} from './battle.utils.js'
import {
  aCaster,
  aFight,
  ENEMY_HEX,
  PIKEMEN_CLOSE_BY,
  stack
} from './battle-lasting-spells.fixtures.js'
import { aCreatureDefinition } from './builders.js'
import { readCreatureWindowStats, releaseRightButton } from './creature-window.utils.js'

const HERO_BONUS = 2
const VICTIM_HEALTH = 100

const aStarer = ({ name = 'Starer', speed = 20, attack = 0 } = {}) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withSpeed(speed)
    .withAttack(attack)
    .withDefense(0)
    .withHealth(1000)
    .withDamage({ min: 1, max: 1 })
    .withDeathStareChance(10)
    .build()

const aVictim = ({ name = 'Victim', abilities = [], magicResistance = 0 } = {}) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withAttack(HERO_BONUS)
    .withDefense(HERO_BONUS)
    .withDamage({ min: 1, max: 1 })
    .withHealth(VICTIM_HEALTH)
    .withSpeed(1)
    .withAbilities(['neutralMorale', 'noRetaliation', ...abilities])
    .withMagicResistance(magicResistance)
    .build()

const CREATURES = {
  STARER: aStarer(),
  // Attack 12 against the Swordsmen's 12 Defense and the hero's +2: no bonus and no reduction.
  SLOW_STARER: aStarer({ name: 'Slow Starer', speed: 4, attack: 14 }),
  VICTIM: aVictim(),
  GHOUL: aVictim({ name: 'Ghoul', abilities: ['undead'] }),
  STATUE: aVictim({ name: 'Statue', abilities: ['nonLiving'] }),
  WARD: aVictim({ name: 'Ward', magicResistance: 100 })
}

const aStareFight = ({ starers = 10, victim = 'VICTIM', victims = 50 } = {}) =>
  aFight({
    hero: aCaster({ army: [stack('STARER', starers)] }),
    monster: victim,
    count: victims,
    creatures: CREATURES
  })

const aFightAgainstStarers = () =>
  aFight({ monster: 'SLOW_STARER', count: 5, creatures: CREATURES })

const ALL_STARE = () => 0
const NONE_STARE = () => 0.1
const firstRollsStare = (successes) => {
  let rolls = 0
  return () => {
    rolls += 1
    return rolls <= successes ? 0 : 0.5
  }
}

const startWith = (scenario, abilityRandom, { eventLog } = {}) =>
  startBattle(scenario, { eventLog, appConfig: { abilityRandom, resistanceRandom: () => 0 } })

async function attackTheVictims(user) {
  await attackBattleHexFrom(user, ENEMY_HEX.row, ENEMY_HEX.column, 'left')
  await waitMs(1000)
}

const countAt = ({ row, column }) =>
  Number(
    readBattleStacks()
      .find((found) => found.row === row && found.column === column)
      .stack.split(' ')
      .at(-1)
  )

const gazeLines = () => readCombatMessages().filter((message) => message.includes('terrible gaze'))

async function readVictimsHealthLeft(user) {
  await holdRightButtonOnBattleHex(user, ENEMY_HEX.row, ENEMY_HEX.column)
  const stats = readCreatureWindowStats()
  await releaseRightButton(user)
  return stats.find((stat) => stat.startsWith('Health Left '))
}

describe('battle death stare behavior', () => {
  test('given 10 Starers whose rolls all succeed attack the Victims then one more Victim dies than the damage kills and the log says so', async () => {
    const { user } = await startWith(aStareFight(), ALL_STARE)

    await attackTheVictims(user)

    expect(countAt(ENEMY_HEX)).toBe(49)
    expect(gazeLines()).toEqual(['One Victim dies under the terrible gaze of the Starers.'])
  })

  test('given 11 Starers whose rolls all succeed then two more Victims die and the log counts them', async () => {
    const { user } = await startWith(aStareFight({ starers: 11 }), ALL_STARE)

    await attackTheVictims(user)

    expect(countAt(ENEMY_HEX)).toBe(48)
    expect(gazeLines()).toEqual(['2 Victims die under the terrible gaze of the Starers.'])
  })

  test('given 25 Starers whose rolls succeed for only 2 of them then two Victims die, below the cap of 3', async () => {
    const { user } = await startWith(aStareFight({ starers: 25 }), firstRollsStare(2))

    await attackTheVictims(user)

    expect(countAt(ENEMY_HEX)).toBe(48)
  })

  test("given the Starers' rolls all fail then only the damage kills and the log has no gaze line", async () => {
    const { user } = await startWith(aStareFight(), NONE_STARE)

    await attackTheVictims(user)

    expect(countAt(ENEMY_HEX)).toBe(50)
    expect(gazeLines()).toEqual([])
  })

  test("given the hit leaves the top Victim wounded and the stare kills one then the Victims' top creature has full health", async () => {
    const { user } = await startWith(aStareFight(), ALL_STARE)

    await attackTheVictims(user)

    expect(await readVictimsHealthLeft(user)).toBe(`Health Left ${VICTIM_HEALTH}`)
  })

  test('given the stare kills a Victim then the Victims strike back for less', async () => {
    const { user } = await startWith(aStareFight(), ALL_STARE)

    await attackTheVictims(user)

    expect(readCombatMessages()).toContain('The Victims do 49 damage.')
  })

  test('given the stare kills the last Victim the hit left then nobody strikes back', async () => {
    const { user } = await startWith(aStareFight({ victims: 1 }), ALL_STARE)

    await attackTheVictims(user)

    expect(gazeLines()).toEqual(['One Victim dies under the terrible gaze of the Starers.'])
    expect(readCombatMessages()).not.toContainEqual(expect.stringMatching(/^The Victim does /))
  })

  test('given the Swordsmen attack the Starers when the Starers strike back then the stare kills a Swordsman too', async () => {
    const { user } = await startWith(aFightAgainstStarers(), ALL_STARE)
    await moveActiveStackTo(user, 6, 5)
    await waitMs(1000)

    await attackBattleHexFrom(user, PIKEMEN_CLOSE_BY.row, PIKEMEN_CLOSE_BY.column, 'left')
    await waitMs(1000)

    expect(gazeLines()).toEqual(['One Swordsman dies under the terrible gaze of the Slow Starers.'])
  })

  test.each([
    ['undead', 'GHOUL'],
    ['non-living', 'STATUE']
  ])('given the Starers attack %s creatures then the stare kills none', async (_kind, victim) => {
    const { user } = await startWith(aStareFight({ victim }), ALL_STARE)

    await attackTheVictims(user)

    expect(countAt(ENEMY_HEX)).toBe(50)
    expect(gazeLines()).toEqual([])
  })

  test('given the target resists all spells then the stare kills all the same', async () => {
    const { user } = await startWith(aStareFight({ victim: 'WARD' }), ALL_STARE)

    await attackTheVictims(user)

    expect(countAt(ENEMY_HEX)).toBe(49)
  })

  test('given the stare kills a Victim then the death stare flash shows over the Victims', async () => {
    const { user } = await startWith(aStareFight(), ALL_STARE)

    await attackBattleHexFrom(user, ENEMY_HEX.row, ENEMY_HEX.column, 'left')

    expect(readBattleEffects()).toContainEqual({ effect: 'Death stare', ...ENEMY_HEX })
  })

  test('given the stare killed a Victim when the page reloads then the count and the log line are the same', async () => {
    const eventLog = createMemoryEventLog()
    const scenario = aStareFight()
    const { user } = await startWith(scenario, ALL_STARE, { eventLog })
    await attackTheVictims(user)

    await reloadBattle(scenario, { eventLog })

    expect(countAt(ENEMY_HEX)).toBe(49)
    expect(gazeLines()).toEqual(['One Victim dies under the terrible gaze of the Starers.'])
  })
})
