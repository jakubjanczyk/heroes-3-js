// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { createMemoryEventLog, waitMs } from './app.utils.js'
import {
  attackBattleHexFrom,
  moveActiveStackTo,
  readBattleStacks,
  readCombatMessages,
  reloadBattle,
  startBattle
} from './battle.utils.js'
import { aCaster, aFight, ENEMY_HEX, OWN_HEX, stack } from './battle-lasting-spells.fixtures.js'
import { aCreatureDefinition, aSpellDefinition } from './builders.js'

const aFlier = ({ name, abilities = ['flying', 'returnsAfterStrike'], health = 100 }) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withSpeed(20)
    .withHealth(health)
    .withAbilities(abilities)

const CREATURES = {
  SWOOPER: aFlier({ name: 'Swooper' }).build(),
  UNANSWERED_SWOOPER: aFlier({
    name: 'Unanswered Swooper',
    abilities: ['flying', 'returnsAfterStrike', 'noRetaliation']
  }).build(),
  FRAIL_SWOOPER: aFlier({ name: 'Frail Swooper', health: 1 }).build(),
  STRONG_SWOOPER: aFlier({ name: 'Strong Swooper' }).withDamage({ min: 50, max: 50 }).build(),
  FLIER: aFlier({ name: 'Flier', abilities: ['flying'] }).build(),
  BLINDER: aCreatureDefinition()
    .withName('Blinder')
    .withNamePlural('Blinders')
    .withHealth(100)
    .withSpellAfterAttack({ spell: 'BLIND', chance: 20, rounds: 3, skill: 1 })
    .build(),
  GAZER: aCreatureDefinition()
    .withName('Gazer')
    .withNamePlural('Gazers')
    .withHealth(100)
    .withSpellAfterAttack({ spell: 'STONE_GAZE', chance: 20, rounds: 3, skill: 0 })
    .build()
}

const SPELLS = {
  STONE_GAZE: aSpellDefinition()
    .withName('Stone Gaze')
    .withLevel(3)
    .withSpecial(true)
    .withLasting({
      target: 'enemy',
      castMessage: 'The %s have been turned to stone!',
      effects: { petrified: [1, 1, 1, 1] }
    })
    .build()
}

const NEXT_TO_THE_ENEMY = { row: 6, column: 14 }

const aSwoopingFight = ({
  creature = 'SWOOPER',
  count = 5,
  monster = 'PIKEMAN',
  enemies = 50
} = {}) =>
  aFight({
    hero: aCaster({ army: [stack(creature, count)] }),
    monster,
    count: enemies,
    creatures: CREATURES,
    spells: SPELLS
  })

const stackNamed = (name) => readBattleStacks().find(({ stack }) => stack.startsWith(`${name} `))
const hexOf = (name) => {
  const found = stackNamed(name)
  return found && { row: found.row, column: found.column }
}

async function strikeTheEnemy(user) {
  await attackBattleHexFrom(user, ENEMY_HEX.row, ENEMY_HEX.column, 'left')
  await waitMs(1000)
}

const blindsOnlyTheFirstTime = () => {
  let rolls = 0
  return () => (rolls++ === 0 ? 0.1 : 0.99)
}

const pikemenHits = () =>
  readCombatMessages().filter((message) => message.startsWith('The Pikemen do'))

describe('battle strike and return behavior', () => {
  test('given Swoopers attack the Pikemen across the field then they end back on the hex they started from', async () => {
    const { user } = await startBattle(aSwoopingFight())

    await attackBattleHexFrom(user, ENEMY_HEX.row, ENEMY_HEX.column, 'left')

    expect(hexOf('Swoopers')).toEqual(OWN_HEX)
  })

  test('given Swoopers attack the Pikemen then they return after the Pikemen strike back', async () => {
    const { user } = await startBattle(aSwoopingFight())

    await attackBattleHexFrom(user, ENEMY_HEX.row, ENEMY_HEX.column, 'left')

    expect(pikemenHits()).toHaveLength(1)
    expect(stackNamed('Swoopers').stack).toBe('Swoopers 5')
  })

  test('given Swoopers the enemy cannot strike back at attack the Pikemen then they return with no losses', async () => {
    const { user } = await startBattle(aSwoopingFight({ creature: 'UNANSWERED_SWOOPER' }))

    await attackBattleHexFrom(user, ENEMY_HEX.row, ENEMY_HEX.column, 'left')

    expect(pikemenHits()).toHaveLength(0)
    expect(stackNamed('Unanswered Swoopers')).toEqual({
      stack: 'Unanswered Swoopers 5',
      ...OWN_HEX
    })
  })

  test("given the Swoopers' strike kills all the Pikemen then they still return", async () => {
    const { user } = await startBattle(
      aSwoopingFight({ creature: 'STRONG_SWOOPER', count: 10, enemies: 2 })
    )

    await attackBattleHexFrom(user, ENEMY_HEX.row, ENEMY_HEX.column, 'left')
    await waitMs(1000)

    expect(hexOf('Strong Swoopers')).toEqual(OWN_HEX)
  })

  test('given the Swoopers already stand next to the Pikemen when they attack then they stay on their hex', async () => {
    const { user } = await startBattle(aSwoopingFight())
    await moveActiveStackTo(user, NEXT_TO_THE_ENEMY.row, NEXT_TO_THE_ENEMY.column)
    await waitMs(2000)

    await strikeTheEnemy(user)

    expect(hexOf('Swoopers')).toEqual(NEXT_TO_THE_ENEMY)
  })

  test("given the Pikemen's strike back kills the Swoopers then no Swoopers return", async () => {
    const { user } = await startBattle(aSwoopingFight({ creature: 'FRAIL_SWOOPER', count: 1 }))

    await attackBattleHexFrom(user, ENEMY_HEX.row, ENEMY_HEX.column, 'left')

    expect(stackNamed('Frail Swoopers')).toBeUndefined()
  })

  test('given the Swoopers are blinded by the strike back then they stay next to their target', async () => {
    const { user } = await startBattle(aSwoopingFight({ monster: 'BLINDER', enemies: 5 }), {
      appConfig: { abilityRandom: blindsOnlyTheFirstTime(), resistanceRandom: () => 0.99 }
    })

    await attackBattleHexFrom(user, ENEMY_HEX.row, ENEMY_HEX.column, 'left')

    expect(hexOf('Swoopers')).toEqual(NEXT_TO_THE_ENEMY)
  })

  test('given the Swoopers are turned to stone by the strike back then they stay next to their target', async () => {
    const { user } = await startBattle(aSwoopingFight({ monster: 'GAZER', enemies: 5 }), {
      appConfig: { abilityRandom: blindsOnlyTheFirstTime(), resistanceRandom: () => 0.99 }
    })

    await attackBattleHexFrom(user, ENEMY_HEX.row, ENEMY_HEX.column, 'left')

    expect(hexOf('Swoopers')).toEqual(NEXT_TO_THE_ENEMY)
  })

  test('given the Swoopers returned when the game is reloaded then they are still on their start hex', async () => {
    const eventLog = createMemoryEventLog()
    const scenario = aSwoopingFight()
    const { user } = await startBattle(scenario, { eventLog })
    await strikeTheEnemy(user)

    await reloadBattle(scenario, { eventLog })

    expect(hexOf('Swoopers')).toEqual(OWN_HEX)
  })

  test("given the enemy's Swoopers attack the player's Swordsmen then they fly back to where they started", async () => {
    await startBattle(aFight({ monster: 'SWOOPER', count: 5, creatures: CREATURES }))

    await waitMs(3000)

    expect(readCombatMessages().some((line) => line.startsWith('The Swoopers do'))).toBe(true)
    expect(hexOf('Swoopers')).toEqual(ENEMY_HEX)
  })

  test('given Fliers without strike and return attack the Pikemen then they stay next to them', async () => {
    const { user } = await startBattle(aSwoopingFight({ creature: 'FLIER' }))

    await strikeTheEnemy(user)

    expect(hexOf('Fliers')).toEqual(NEXT_TO_THE_ENEMY)
  })
})
