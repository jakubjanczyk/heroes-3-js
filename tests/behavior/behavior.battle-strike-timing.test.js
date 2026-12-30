// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { waitMs } from './app.utils.js'
import {
  clickBattleHex,
  pointAtBattleHexSide,
  readBattleStacks,
  startBattle
} from './battle.utils.js'
import { aCreatureDefinition, aHero, aMonster, aScenario } from './builders.js'

const STEP_DELAY_MS = 100
const FLIGHT_TO_ENEMY_MS = 13 * STEP_DELAY_MS
const ENEMY_HEX = { row: 6, column: 15 }
const OWN_HEX = { row: 6, column: 1 }
const NEXT_TO_ENEMY = { row: 6, column: 14 }
const SHOT_DISTANCE = 14
const PROJECTILE_MS = STEP_DELAY_MS * (0.65 + SHOT_DISTANCE / 9)

const aFighter = ({ name, speed, damage, abilities = ['flying'], shots = 0 }) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withAttack(10)
    .withDefense(10)
    .withHealth(10)
    .withSpeed(speed)
    .withDamage({ min: damage, max: damage })
    .withAbilities(abilities)
    .withShots(shots)
    .withAiValue(100)
    .build()

const CREATURES = {
  FAST_STRIKER: aFighter({ name: 'Striker', speed: 20, damage: 5 }),
  SLOW_DEFENDER: aFighter({ name: 'Defender', speed: 4, damage: 2, abilities: [] }),
  LETHAL_STRIKER: aFighter({ name: 'Slayer', speed: 20, damage: 50 }),
  DOUBLE_SHOOTER: aFighter({
    name: 'Archer',
    speed: 20,
    damage: 4,
    abilities: ['ranged', 'shootsTwice'],
    shots: 12
  }),
  SWOOPER: aFighter({
    name: 'Swooper',
    speed: 20,
    damage: 5,
    abilities: ['flying', 'returnsAfterStrike', 'noRetaliation']
  })
}

const aTimingFight = ({ armyCreature, armyCount, monsterCreature, monsterCount }) =>
  aScenario()
    .withSize(3)
    .withEntities(
      aHero()
        .withPrimarySkills({ attack: 0, defense: 0, power: 1, knowledge: 1 })
        .withArmy([{ creature: armyCreature, count: armyCount }]),
      aMonster().withType(monsterCreature).withCount(monsterCount).withStacks(1).at(1, 0)
    )
    .withDefinitions({ monsters: CREATURES })

const stackOn = ({ row, column }) =>
  readBattleStacks().find((stack) => stack.row === row && stack.column === column)?.stack

async function clickAttackFromLeft(user, hex) {
  await pointAtBattleHexSide(user, hex.row, hex.column, 'left')
  await user.pointer({ keys: '[MouseLeft]' })
}

describe('battle strike count timing behavior', () => {
  test('given the player strikes an enemy that retaliates then each stack count updates as that strike lands', async () => {
    const { user } = await startBattle(
      aTimingFight({
        armyCreature: 'FAST_STRIKER',
        armyCount: 10,
        monsterCreature: 'SLOW_DEFENDER',
        monsterCount: 20
      }),
      { battleStepDelayMs: STEP_DELAY_MS }
    )

    await clickAttackFromLeft(user, ENEMY_HEX)
    await waitMs(FLIGHT_TO_ENEMY_MS + 40)

    expect(stackOn(ENEMY_HEX)).toBe('Defenders 20')
    expect(stackOn(NEXT_TO_ENEMY)).toBe('Strikers 10')

    await waitMs(10)

    expect(stackOn(ENEMY_HEX)).toBe('Defenders 15')
    expect(stackOn(NEXT_TO_ENEMY)).toBe('Strikers 10')

    await waitMs(100)

    expect(stackOn(NEXT_TO_ENEMY)).toBe('Strikers 7')
  })

  test('given an enemy strikes the player and the player retaliates then each stack count updates as that strike lands', async () => {
    await startBattle(
      aTimingFight({
        armyCreature: 'SLOW_DEFENDER',
        armyCount: 20,
        monsterCreature: 'FAST_STRIKER',
        monsterCount: 10
      }),
      { battleStepDelayMs: STEP_DELAY_MS }
    )
    const strikerStack = () =>
      readBattleStacks().find(({ stack }) => stack.startsWith('Strikers '))?.stack

    await waitMs(FLIGHT_TO_ENEMY_MS + 40)

    expect(stackOn(OWN_HEX)).toBe('Defenders 20')
    expect(strikerStack()).toBe('Strikers 10')

    await waitMs(10)

    expect(stackOn(OWN_HEX)).toBe('Defenders 15')
    expect(strikerStack()).toBe('Strikers 10')

    await waitMs(100)

    expect(strikerStack()).toBe('Strikers 7')
  })

  test('given a lethal strike then the target is shown dead as soon as the blow lands', async () => {
    const { user } = await startBattle(
      aTimingFight({
        armyCreature: 'LETHAL_STRIKER',
        armyCount: 10,
        monsterCreature: 'SLOW_DEFENDER',
        monsterCount: 5
      }),
      { battleStepDelayMs: STEP_DELAY_MS }
    )

    await clickAttackFromLeft(user, ENEMY_HEX)
    await waitMs(FLIGHT_TO_ENEMY_MS + 50)

    expect(stackOn(ENEMY_HEX)).toBe('Dead Defenders')
  })

  test('given a double shooter fires then the target count drops as each shot lands', async () => {
    const { user } = await startBattle(
      aTimingFight({
        armyCreature: 'DOUBLE_SHOOTER',
        armyCount: 10,
        monsterCreature: 'SLOW_DEFENDER',
        monsterCount: 20
      }),
      { battleStepDelayMs: STEP_DELAY_MS }
    )

    await clickBattleHex(user, ENEMY_HEX.row, ENEMY_HEX.column)
    await waitMs(Math.floor(PROJECTILE_MS))

    expect(stackOn(ENEMY_HEX)).toBe('Defenders 20')

    await waitMs(60)

    expect(stackOn(ENEMY_HEX)).toBe('Defenders 18')

    await waitMs(Math.ceil(STEP_DELAY_MS + PROJECTILE_MS))

    expect(stackOn(ENEMY_HEX)).toBe('Defenders 16')
  })

  test('given a strike-and-return stack attacks then the target count drops before the return flight', async () => {
    const { user } = await startBattle(
      aTimingFight({
        armyCreature: 'SWOOPER',
        armyCount: 10,
        monsterCreature: 'SLOW_DEFENDER',
        monsterCount: 20
      }),
      { battleStepDelayMs: STEP_DELAY_MS }
    )

    await clickAttackFromLeft(user, ENEMY_HEX)
    await waitMs(FLIGHT_TO_ENEMY_MS + 50)

    expect(stackOn(ENEMY_HEX)).toBe('Defenders 15')
    expect(stackOn(NEXT_TO_ENEMY)).toBe('Swoopers 10')
  })
})
