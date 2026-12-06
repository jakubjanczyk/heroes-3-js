// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { createMemoryEventLog, waitMs } from './app.utils.js'
import {
  attackBattleHexFrom,
  castSpellAt,
  holdRightButtonOnBattleHex,
  moveActiveStackTo,
  playOnToNextRound,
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
import { aCreatureDefinition, aSpellDefinition } from './builders.js'
import {
  readCreatureWindowSpells,
  readCreatureWindowStats,
  releaseRightButton
} from './creature-window.utils.js'

const SPELLS = {
  AGE: aSpellDefinition()
    .withName('Age')
    .withLevel(5)
    .withSpecial(true)
    .withLivingOnly(true)
    .withNotOnWarMachines(true)
    .withLasting({
      target: 'enemy',
      castMessage: 'The %s shrivel with age, and lose %d hit points.',
      castMessageOne: 'The %s shrivels with age, and loses %d hit points.',
      effects: { healthPercent: [-50, -50, -50, -50] }
    })
    .build()
}

const AGE_FOR_THREE_ROUNDS = { spell: 'AGE', chance: 20, rounds: 3, skill: 0 }
const PIKEMEN_DEFENSE = 5
const HERO_ATTACK = 2

const anAger = (damage) =>
  aCreatureDefinition()
    .withName('Ager')
    .withNamePlural('Agers')
    .withAttack(PIKEMEN_DEFENSE - HERO_ATTACK)
    .withDamage({ min: damage, max: damage })
    .withSpeed(20)
    .withHealth(1000)
    .withSpellAfterAttack(AGE_FOR_THREE_ROUNDS)
    .build()

const aTarget = (name, health, abilities = []) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withDefense(PIKEMEN_DEFENSE)
    .withHealth(health)
    .withAbilities(abilities)
    .build()

const CREATURES = {
  AGER: anAger(1),
  HARD_AGER: anAger(6),
  AGER_TAKING_140: anAger(140),
  AGER_TAKING_40: anAger(40),
  ELDER: aTarget('Elder', 25),
  GIANT_NOT_STRUCK_BACK: aTarget('Giant', 200, ['noRetaliation']),
  SLOW_AGER: { ...anAger(1), speed: 4 }
}

const anAgingFight = ({ ager = 'AGER', monster = 'PIKEMAN', count = 10, spells = [] } = {}) =>
  aFight({
    hero: aCaster({ army: [stack(ager, 1)], spells }),
    monster,
    count,
    creatures: CREATURES,
    spells: SPELLS
  })

const AGES = () => 0.199
const STAYS_YOUNG = () => 0.2
const NEVER = () => 0.99

function agesOnce() {
  let rolled = false
  return () => {
    const roll = rolled ? 0.99 : 0.199
    rolled = true
    return roll
  }
}

const startAging = (scenario, abilityRandom, { eventLog } = {}) =>
  startBattle(scenario, { eventLog, appConfig: { abilityRandom, resistanceRandom: NEVER } })

async function attackTheEnemy(user) {
  await attackBattleHexFrom(user, ENEMY_HEX.row, ENEMY_HEX.column, 'left')
  await waitMs(1000)
}

async function readEnemy(user) {
  await holdRightButtonOnBattleHex(user, ENEMY_HEX.row, ENEMY_HEX.column)
  const stats = readCreatureWindowStats()
  const spells = readCreatureWindowSpells()
  await releaseRightButton(user)
  return { stats, spells }
}

const statOf = (stats, label) => stats.find((stat) => stat.startsWith(`${label} `))

const aFightAgainstAgers = () =>
  aFight({
    hero: aCaster({ spells: ['DISPEL'] }),
    monster: 'SLOW_AGER',
    count: 5,
    creatures: CREATURES,
    spells: SPELLS
  })

const SWORDSMEN_NEXT_TO_THE_AGERS = { row: 6, column: 8 }
const SWORDSMAN_HEALTH_LOST_TO_AGE = 17

async function attackTheAgers(user) {
  await moveActiveStackTo(user, 6, 5)
  await waitMs(1000)
  await attackBattleHexFrom(user, PIKEMEN_CLOSE_BY.row, PIKEMEN_CLOSE_BY.column, 'left')
  await waitMs(1000)
}

async function readTopHealthOfSwordsmen(user) {
  await holdRightButtonOnBattleHex(
    user,
    SWORDSMEN_NEXT_TO_THE_AGERS.row,
    SWORDSMEN_NEXT_TO_THE_AGERS.column
  )
  const top = Number(statOf(readCreatureWindowStats(), 'Health Left').split(' ')[2])
  await releaseRightButton(user)
  return top
}

const PIKEMEN_AGE = 'The Pikemen shrivel with age, and lose 5 hit points.'
const isAge = (spell) => spell.startsWith('Age ')

describe('battle aging behavior', () => {
  test('given the Agers hit the Pikemen when the roll is under 20% then the log says the Pikemen shrivel with age after the damage line', async () => {
    const { user } = await startAging(anAgingFight(), agesOnce())

    await attackTheEnemy(user)

    const messages = readCombatMessages()
    const damageLine = messages.findIndex((message) => message.startsWith('The Ager does'))
    expect(messages.indexOf(PIKEMEN_AGE)).toBe(damageLine + 1)
  })

  test('given one Pikeman is hit when the roll is under 20% then the log says the Pikeman shrivels with age', async () => {
    const { user } = await startAging(anAgingFight({ count: 1 }), agesOnce())

    await attackTheEnemy(user)

    expect(readCombatMessages()).toContain('The Pikeman shrivels with age, and loses 5 hit points.')
  })

  test('given the Agers hit the Pikemen when the roll is 20% then the log has no aging line and their Health is unchanged', async () => {
    const { user } = await startAging(anAgingFight(), STAYS_YOUNG)

    await attackTheEnemy(user)

    expect(readCombatMessages()).not.toContain(PIKEMEN_AGE)
    expect(statOf((await readEnemy(user)).stats, 'Health')).toBe('Health 10')
  })

  test('given the Pikemen are aged then their creature window shows Age and Health halved', async () => {
    const { user } = await startAging(anAgingFight(), agesOnce())

    await attackTheEnemy(user)

    const { stats, spells } = await readEnemy(user)
    expect(spells.some(isAge)).toBe(true)
    expect(statOf(stats, 'Health')).toBe('Health 10 (5)')
  })

  test('given a creature with health 25 is aged then its Health is rounded up to 13', async () => {
    const { user } = await startAging(anAgingFight({ monster: 'ELDER' }), agesOnce())

    await attackTheEnemy(user)

    expect(statOf((await readEnemy(user)).stats, 'Health')).toBe('Health 25 (13)')
  })

  test.each([
    { ager: 'AGER_TAKING_140', left: '1' },
    { ager: 'AGER_TAKING_40', left: '60' }
  ])('given a Giant with health 200 is hit by $ager and aged then its top creature has $left left', async ({
    ager,
    left
  }) => {
    const { user } = await startAging(
      anAgingFight({ ager, monster: 'GIANT_NOT_STRUCK_BACK' }),
      agesOnce()
    )

    await attackTheEnemy(user)

    expect(statOf((await readEnemy(user)).stats, 'Health Left')).toBe(`Health Left ${left}`)
  })

  test('given the Pikemen were aged when they are struck back then the hit kills by their halved health', async () => {
    const { user } = await startAging(anAgingFight({ ager: 'HARD_AGER' }), agesOnce())

    await attackTheEnemy(user)
    await playOnToNextRound(user)

    expect(readCombatMessages().some((line) => line.endsWith('2 Pikemen perish.'))).toBe(true)
  })

  test.each([
    { monster: 'SKELETON', kind: 'undead', name: 'Skeletons' },
    { monster: 'GOLEM', kind: 'non-living', name: 'Golems' }
  ])('given the Agers hit a stack that is $kind when the roll is under 20% then it is not aged', async ({
    monster,
    name
  }) => {
    const { user } = await startAging(anAgingFight({ monster, count: 20 }), AGES)

    await attackTheEnemy(user)

    expect(readCombatMessages().some((line) => line.startsWith(`The ${name} shrivel`))).toBe(false)
  })

  test('given the Pikemen were aged when three rounds have passed then their Health is back and Age is gone', async () => {
    const { user } = await startAging(anAgingFight(), agesOnce())
    await attackTheEnemy(user)

    await playOnToNextRound(user)
    await playOnToNextRound(user)
    await playOnToNextRound(user)

    const { stats, spells } = await readEnemy(user)
    expect(spells.some(isAge)).toBe(false)
    expect(statOf(stats, 'Health')).toBe('Health 10')
  })

  test('given the Swordsmen were aged when the hero casts Dispel on them then Age is gone and the top creature has its lost health back', async () => {
    const { user } = await startAging(aFightAgainstAgers(), agesOnce())
    await attackTheAgers(user)
    const topBefore = await readTopHealthOfSwordsmen(user)

    await castSpellAt(user, 'Dispel', SWORDSMEN_NEXT_TO_THE_AGERS)

    await holdRightButtonOnBattleHex(
      user,
      SWORDSMEN_NEXT_TO_THE_AGERS.row,
      SWORDSMEN_NEXT_TO_THE_AGERS.column
    )
    const stats = readCreatureWindowStats()
    expect(readCreatureWindowSpells().some(isAge)).toBe(false)
    expect(statOf(stats, 'Health')).toBe('Health 35')
    expect(statOf(stats, 'Health Left')).toBe(
      `Health Left ${topBefore + SWORDSMAN_HEALTH_LOST_TO_AGE}`
    )
  })

  test('given the Pikemen are aged twice then their Health is halved only once', async () => {
    const { user } = await startAging(anAgingFight(), AGES)

    await attackTheEnemy(user)
    await playOnToNextRound(user)

    expect(statOf((await readEnemy(user)).stats, 'Health')).toBe('Health 10 (5)')
  })

  test('given the Pikemen were aged when the page reloads then they are still aged with Health halved', async () => {
    const eventLog = createMemoryEventLog()
    const scenario = anAgingFight()
    const { user } = await startAging(scenario, agesOnce(), { eventLog })
    await attackTheEnemy(user)

    const { user: reloadedUser } = await reloadBattle(scenario, { eventLog })

    const { stats, spells } = await readEnemy(reloadedUser)
    expect(spells.some(isAge)).toBe(true)
    expect(statOf(stats, 'Health')).toBe('Health 10 (5)')
  })
})
