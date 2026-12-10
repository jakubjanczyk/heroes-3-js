// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { createMemoryEventLog, readGameData, waitMs } from './app.utils.js'
import {
  attackBattleHexFrom,
  castSpellAt,
  defendUntilAttacked,
  getBattleStatusBarText,
  pointAtBattleHexSide,
  readBattleStacks,
  readCombatMessages,
  reloadBattle,
  startBattle
} from './battle.utils.js'
import { aCaster, aFight as aFightWithASpell, OWN_HEX } from './battle-lasting-spells.fixtures.js'
import { aCreatureDefinition, aHero, aMonster, aScenario } from './builders.js'

const ATTACK = 20
const DEFENSE = 20
const TEN_OF_TEN_DAMAGE = 100
const PLENTY_OF_HEALTH = 1000

const aCreature = (name) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withFaction('CASTLE')
    .withAttack(ATTACK)
    .withDefense(DEFENSE)
    .withDamage({ min: 10, max: 10 })
    .withHealth(PLENTY_OF_HEALTH)

const CREATURES = {
  BREAKER: aCreature('Breaker')
    .withSpeed(20)
    .withAbilities(['flying'])
    .withIgnoresDefensePercent(40)
    .build(),
  CRUSHER: aCreature('Crusher')
    .withSpeed(20)
    .withAbilities(['flying'])
    .withIgnoresDefensePercent(80)
    .build(),
  SLOW_BREAKER: aCreature('Slow Breaker').withSpeed(3).withIgnoresDefensePercent(40).build(),
  TARGET: aCreature('Target').withSpeed(3).build(),
  FRAIL_TARGET: aCreature('Frail Target').withSpeed(3).withHealth(10).build(),
  THIN_TARGET: aCreature('Thin Target').withSpeed(3).withDefense(13).build(),
  PATIENT_BREAKER: aCreature('Patient Breaker')
    .withSpeed(9)
    .withAbilities(['flying'])
    .withIgnoresDefensePercent(40)
    .build(),
  STEADY_TARGET: aCreature('Steady Target').withSpeed(10).build(),
  RAIDER: aCreature('Raider').withSpeed(19).withAbilities(['flying']).build()
}

const definitions = {
  monsters: { ...readGameData('monsters.json'), ...CREATURES },
  secondarySkills: readGameData('secondary-skills.json')
}

const stack = (creature, count = 10) => ({ creature, count })

const aFight = ({ army, monster, count = 10 }) =>
  aScenario()
    .withSize(3)
    .withEntities(
      aHero().withArmy(army),
      aMonster().withType(monster).withCount(count).withStacks(1).at(1, 0)
    )
    .withDefinitions(definitions)

const THE_MONSTER = { row: 6, column: 15 }

const attackTheMonster = (user, side = 'left') =>
  attackBattleHexFrom(user, THE_MONSTER.row, THE_MONSTER.column, side)

const readTargetStack = () =>
  readBattleStacks().find(({ stack }) => stack.startsWith('Frail Targets'))?.stack

describe('battle ignoring defense behavior', () => {
  test('given creatures that ignore 40% of Defense attack a stack with Defense 20 then the damage is worked out against Defense 12', async () => {
    const { user } = await startBattle(aFight({ army: [stack('BREAKER')], monster: 'TARGET' }))

    await attackTheMonster(user)

    expect(readCombatMessages()[0]).toBe('The Breakers do 140 damage.')
  })

  test('given creatures that ignore 80% of Defense attack a stack with Defense 20 then the damage is worked out against Defense 4', async () => {
    const { user } = await startBattle(aFight({ army: [stack('CRUSHER')], monster: 'TARGET' }))

    await attackTheMonster(user)

    expect(readCombatMessages()[0]).toBe('The Crushers do 180 damage.')
  })

  test('given a target with Defense 13 is attacked by creatures that ignore 40% then the damage is worked out against Defense 7', async () => {
    const { user } = await startBattle(aFight({ army: [stack('BREAKER')], monster: 'THIN_TARGET' }))

    await attackTheMonster(user)

    expect(readCombatMessages()[0]).toBe('The Breakers do 165 damage.')
  })

  test('given the target strikes back at them then the strike back meets their full Defense', async () => {
    const { user } = await startBattle(aFight({ army: [stack('BREAKER')], monster: 'TARGET' }))

    await attackTheMonster(user)

    expect(readCombatMessages()[1]).toBe(`The Targets do ${TEN_OF_TEN_DAMAGE} damage.`)
  })

  test('given they strike back at a stack that attacked them then their strike back ignores 40% of its Defense', async () => {
    const { user } = await startBattle(aFight({ army: [stack('RAIDER')], monster: 'SLOW_BREAKER' }))

    await attackTheMonster(user)

    expect(readCombatMessages()[1]).toBe('The Slow Breakers do 140 damage.')
  })

  test('given another stack attacks the same target after them then it meets the full Defense', async () => {
    const { user } = await startBattle(
      aFight({ army: [stack('BREAKER'), stack('RAIDER')], monster: 'TARGET' })
    )
    await attackTheMonster(user)
    await waitMs(1000)

    await attackTheMonster(user, 'top-left')

    expect(readCombatMessages()[2]).toBe(`The Raiders do ${TEN_OF_TEN_DAMAGE} damage.`)
  })

  test('when the player points at a stack they can attack then the status bar damage counts the reduced Defense', async () => {
    const { user } = await startBattle(aFight({ army: [stack('BREAKER')], monster: 'TARGET' }))

    await pointAtBattleHexSide(user, THE_MONSTER.row, THE_MONSTER.column, 'left')

    expect(getBattleStatusBarText()).toBe('Attack Targets (damage 140)')
  })

  test('given the attack when the page reloads then the target has as many creatures left as before', async () => {
    const eventLog = createMemoryEventLog()
    const scenario = aFight({ army: [stack('BREAKER')], monster: 'FRAIL_TARGET', count: 50 })
    const { user } = await startBattle(scenario, { eventLog })
    await attackTheMonster(user)
    const before = readTargetStack()

    await reloadBattle(scenario, { eventLog })

    expect(readTargetStack()).toBe(before)
  })

  describe('Stone Skin', () => {
    // The caster's class gives its stack +2 Defense and Stone Skin +3: Defense 25, less 40% is 15.
    const STONE_SKIN_RAISED_DEFENSE_LESS_40_PERCENT = 125

    test('given the target has Stone Skin then the 40% is taken off its raised Defense', async () => {
      const scenario = aFightWithASpell({
        hero: aCaster({ army: [stack('STEADY_TARGET')] }),
        monster: 'PATIENT_BREAKER',
        count: 10,
        creatures: CREATURES
      })
      const { user } = await startBattle(scenario)
      await castSpellAt(user, 'Stone Skin', OWN_HEX)

      await defendUntilAttacked(user, 'Patient Breakers')

      expect(readCombatMessages()).toContain(
        `The Patient Breakers do ${STONE_SKIN_RAISED_DEFENSE_LESS_40_PERCENT} damage.`
      )
    })
  })
})
