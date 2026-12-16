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
  POISON: aSpellDefinition()
    .withName('Poison')
    .withLevel(1)
    .withSpecial(true)
    .withLivingOnly(true)
    .withNotOnWarMachines(true)
    .withLasting({
      target: 'enemy',
      castMessage: 'The %s writhe in pain as the poison courses through their veins.',
      castMessageOne: 'The %s writhes in pain as the poison courses through its veins.',
      curedOnly: true,
      growsEachRound: { healthPercent: -10, until: -30 },
      effects: { healthPercent: [-10, -10, -10, -10] }
    })
    .build(),
  AGE: aSpellDefinition()
    .withName('Age')
    .withLevel(5)
    .withSpecial(true)
    .withLivingOnly(true)
    .withLasting({ target: 'enemy', effects: { healthPercent: [-50, -50, -50, -50] } })
    .build()
}

const POISON_FOR_THREE_ROUNDS = { spell: 'POISON', chance: 30, rounds: 3, skill: 0 }
const AGE_FOR_THREE_ROUNDS = { spell: 'AGE', chance: 100, rounds: 3, skill: 0 }
const PIKEMEN_DEFENSE = 5
const HERO_ATTACK = 2

const aPoisoner = (damage, spellAfterAttack = POISON_FOR_THREE_ROUNDS) =>
  aCreatureDefinition()
    .withName('Poisoner')
    .withNamePlural('Poisoners')
    .withAttack(PIKEMEN_DEFENSE - HERO_ATTACK)
    .withDamage({ min: damage, max: damage })
    .withSpeed(20)
    .withHealth(1000)
    .withSpellAfterAttack(spellAfterAttack)
    .build()

const CREATURES = {
  POISONER: aPoisoner(1),
  POISONER_TAKING_19: aPoisoner(19),
  KILLING_POISONER: aPoisoner(1000),
  AGER: aPoisoner(1, AGE_FOR_THREE_ROUNDS),
  BIG: aCreatureDefinition()
    .withName('Big')
    .withNamePlural('Bigs')
    .withDefense(PIKEMEN_DEFENSE)
    .withHealth(100)
    .withSpeed(1)
    .withAbilities(['noRetaliation'])
    .build(),
  SLOW_POISONER: { ...aPoisoner(1), speed: 4 }
}

const STAND_BY = stack('SWORDSMAN', 1)

const aPoisonFight = ({ poisoner = 'POISONER', monster = 'PIKEMAN', count = 10, army } = {}) =>
  aFight({
    hero: aCaster({ army: army ?? [stack(poisoner, 1), STAND_BY], spells: [] }),
    monster,
    count,
    creatures: CREATURES,
    spells: SPELLS
  })

const POISONS = 0.299
const SPARES = 0.3

function aRoll(poisons = true) {
  const roll = { poisons }
  roll.random = () => (roll.poisons ? POISONS : SPARES)
  return roll
}

const startPoisoning = (scenario, roll, { eventLog } = {}) =>
  startBattle(scenario, {
    eventLog,
    appConfig: { abilityRandom: roll.random, resistanceRandom: () => 0.99 }
  })

async function attackTheEnemy(user, roll) {
  await attackBattleHexFrom(user, ENEMY_HEX.row, ENEMY_HEX.column, 'left')
  await waitMs(1000)
  roll.poisons = false
}

async function readStackAt(user, hex) {
  await holdRightButtonOnBattleHex(user, hex.row, hex.column)
  const stats = readCreatureWindowStats()
  const spells = readCreatureWindowSpells()
  await releaseRightButton(user)
  return { stats, spells }
}

const readEnemy = (user) => readStackAt(user, ENEMY_HEX)

const statOf = (stats, label) => stats.find((stat) => stat.startsWith(`${label} `))
const isPoison = (spell) => spell.startsWith('Poison ')

const endTheRound = playOnToNextRound

async function playRounds(user, rounds) {
  for (let round = 0; round < rounds; round += 1) {
    await playOnToNextRound(user)
    await playOnToNextRound(user)
  }
}

const PIKEMEN_POISONED = 'The Pikemen writhe in pain as the poison courses through their veins.'

const aFightAgainstPoisoners = () =>
  aFight({
    hero: aCaster({ spells: ['CURE', 'DISPEL', 'ANTI_MAGIC'], knowledge: 10 }),
    monster: 'SLOW_POISONER',
    count: 5,
    creatures: CREATURES,
    spells: SPELLS
  })

const SWORDSMEN_NEXT_TO_THE_POISONERS = { row: 6, column: 8 }
const SWORDSMEN_POISONED_INTO_THE_NEXT_ROUND = 'Health 35 (28)'

async function attackThePoisoners(user, roll) {
  await moveActiveStackTo(user, 6, 5)
  await waitMs(1000)
  await attackBattleHexFrom(user, PIKEMEN_CLOSE_BY.row, PIKEMEN_CLOSE_BY.column, 'left')
  await waitMs(1000)
  roll.poisons = false
}

const readSwordsmen = (user) => readStackAt(user, SWORDSMEN_NEXT_TO_THE_POISONERS)

describe('battle poison behavior', () => {
  test('given the Poisoners hit the Pikemen when the roll is under 30% then the log says the Pikemen writhe in pain after the damage line', async () => {
    const roll = aRoll()
    const { user } = await startPoisoning(aPoisonFight(), roll)

    await attackTheEnemy(user, roll)

    const messages = readCombatMessages()
    const damageLine = messages.findIndex((message) => message.startsWith('The Poisoner does'))
    expect(messages.indexOf(PIKEMEN_POISONED)).toBe(damageLine + 1)
  })

  test('given one Pikeman is hit when the roll is under 30% then the log says the Pikeman writhes in pain', async () => {
    const roll = aRoll()
    const { user } = await startPoisoning(aPoisonFight({ count: 1 }), roll)

    await attackTheEnemy(user, roll)

    expect(readCombatMessages()).toContain(
      'The Pikeman writhes in pain as the poison courses through its veins.'
    )
  })

  test('given the roll is 30% then the log has no poison line and the Health is unchanged', async () => {
    const roll = aRoll(false)
    const { user } = await startPoisoning(aPoisonFight(), roll)

    await attackTheEnemy(user, roll)

    expect(readCombatMessages()).not.toContain(PIKEMEN_POISONED)
    expect(statOf((await readEnemy(user)).stats, 'Health')).toBe('Health 10')
  })

  test('given the Pikemen are poisoned then their creature window shows Poison and Health lowered by a tenth', async () => {
    const roll = aRoll()
    const { user } = await startPoisoning(aPoisonFight({ monster: 'BIG' }), roll)

    await attackTheEnemy(user, roll)

    const { stats, spells } = await readEnemy(user)
    expect(spells.some(isPoison)).toBe(true)
    expect(statOf(stats, 'Health')).toBe('Health 100 (90)')
    expect(statOf(stats, 'Health Left')).toBe('Health Left 89')
  })

  test('given the Bigs were poisoned when the next two rounds start then their Health drops by a tenth more each time', async () => {
    const roll = aRoll()
    const { user } = await startPoisoning(aPoisonFight({ monster: 'BIG' }), roll)
    await attackTheEnemy(user, roll)

    await endTheRound(user)
    const secondRound = statOf((await readEnemy(user)).stats, 'Health')
    await playRounds(user, 1)
    const thirdRound = statOf((await readEnemy(user)).stats, 'Health')

    expect(secondRound).toBe('Health 100 (80)')
    expect(thirdRound).toBe('Health 100 (70)')
  })

  test('given the Bigs were poisoned when the fourth round starts then Poison is gone and the lost health stays lost', async () => {
    const roll = aRoll()
    const { user } = await startPoisoning(aPoisonFight({ monster: 'BIG' }), roll)
    await attackTheEnemy(user, roll)

    await endTheRound(user)
    await playRounds(user, 2)

    const { stats, spells } = await readEnemy(user)
    expect(spells.some(isPoison)).toBe(false)
    expect(statOf(stats, 'Health')).toBe('Health 100 (70)')
  })

  test('given the Pikemen were poisoned when they are struck back then the hit kills by their lowered health', async () => {
    const roll = aRoll()
    const { user } = await startPoisoning(aPoisonFight({ poisoner: 'POISONER_TAKING_19' }), roll)

    await attackTheEnemy(user, roll)
    await playOnToNextRound(user)

    expect(readCombatMessages().some((line) => line.endsWith('3 Pikemen perish.'))).toBe(true)
  })

  test('given the Swordsmen attack the Poisoners and are struck back when the roll is under 30% then the Swordsmen are poisoned', async () => {
    const roll = aRoll()
    const { user } = await startPoisoning(aFightAgainstPoisoners(), roll)

    await attackThePoisoners(user, roll)

    const { stats, spells } = await readSwordsmen(user)
    expect(spells.some(isPoison)).toBe(true)
    expect(statOf(stats, 'Health')).toBe(SWORDSMEN_POISONED_INTO_THE_NEXT_ROUND)
  })

  test.each([
    { monster: 'SKELETON', kind: 'undead', name: 'Skeletons' },
    { monster: 'GOLEM', kind: 'non-living', name: 'Golems' }
  ])('given the Poisoners hit a stack that is $kind when the roll is under 30% then it is not poisoned', async ({
    monster,
    name
  }) => {
    const roll = aRoll()
    const { user } = await startPoisoning(aPoisonFight({ monster, count: 20 }), roll)

    await attackTheEnemy(user, roll)

    expect(readCombatMessages().some((line) => line.startsWith(`The ${name} writhe`))).toBe(false)
  })

  test("given the Poisoners' hit kills the whole stack then there is no poison line", async () => {
    const roll = aRoll()
    const { user } = await startPoisoning(
      aPoisonFight({ poisoner: 'KILLING_POISONER', count: 1 }),
      roll
    )

    await attackTheEnemy(user, roll)

    expect(readCombatMessages().some((line) => line.includes('writhes in pain'))).toBe(false)
  })

  test('given the Swordsmen are poisoned when the hero casts Cure on them then Poison is gone and their health is back', async () => {
    const roll = aRoll()
    const { user } = await startPoisoning(aFightAgainstPoisoners(), roll)
    await attackThePoisoners(user, roll)

    await castSpellAt(user, 'Cure', SWORDSMEN_NEXT_TO_THE_POISONERS)

    const { stats, spells } = await readSwordsmen(user)
    expect(spells.some(isPoison)).toBe(false)
    expect(statOf(stats, 'Health')).toBe('Health 35')
  })

  test.each([
    'Dispel',
    'Anti-Magic'
  ])('given the Swordsmen are poisoned when the hero casts %s on them then Poison stays', async (spell) => {
    const roll = aRoll()
    const { user } = await startPoisoning(aFightAgainstPoisoners(), roll)
    await attackThePoisoners(user, roll)

    await castSpellAt(user, spell, SWORDSMEN_NEXT_TO_THE_POISONERS)

    const { stats, spells } = await readSwordsmen(user)
    expect(spells.some(isPoison)).toBe(true)
    expect(statOf(stats, 'Health')).toBe(SWORDSMEN_POISONED_INTO_THE_NEXT_ROUND)
  })

  test('given the Bigs are poisoned again while poisoned then they lose no more at once and the rounds start over', async () => {
    const roll = aRoll()
    const { user } = await startPoisoning(aPoisonFight({ monster: 'BIG' }), roll)
    await attackTheEnemy(user, roll)
    await endTheRound(user)
    roll.poisons = true

    await attackTheEnemy(user, roll)
    const poisonedAgain = statOf((await readEnemy(user)).stats, 'Health')
    await playRounds(user, 2)

    const { stats, spells } = await readEnemy(user)
    expect(poisonedAgain).toBe('Health 100 (80)')
    expect(spells.some(isPoison)).toBe(true)
    expect(statOf(stats, 'Health')).toBe('Health 100 (70)')
  })

  test('given the Bigs are poisoned again after the first poison ended then their Health goes down further but never below half', async () => {
    const roll = aRoll()
    const { user } = await startPoisoning(aPoisonFight({ monster: 'BIG' }), roll)
    await attackTheEnemy(user, roll)
    await endTheRound(user)
    await playRounds(user, 2)
    roll.poisons = true

    await attackTheEnemy(user, roll)
    const poisonedAgain = statOf((await readEnemy(user)).stats, 'Health')
    await endTheRound(user)
    await playRounds(user, 1)

    expect(poisonedAgain).toBe('Health 100 (60)')
    expect(statOf((await readEnemy(user)).stats, 'Health')).toBe('Health 100 (50)')
  })

  test('given the Bigs are aged and then poisoned then the poison takes a tenth of the halved health', async () => {
    const { user } = await startPoisoning(
      aPoisonFight({ monster: 'BIG', army: [stack('AGER', 1), stack('POISONER', 1), STAND_BY] }),
      aRoll()
    )

    await attackTheEnemy(user, aRoll())
    await attackBattleHexFrom(user, ENEMY_HEX.row, ENEMY_HEX.column, 'top-left')
    await waitMs(1000)

    expect(statOf((await readEnemy(user)).stats, 'Health')).toBe('Health 100 (45)')
  })

  test('given the Bigs were poisoned when the page reloads then they still have Poison and the lowered Health', async () => {
    const eventLog = createMemoryEventLog()
    const scenario = aPoisonFight({ monster: 'BIG' })
    const roll = aRoll()
    const { user } = await startPoisoning(scenario, roll, { eventLog })
    await attackTheEnemy(user, roll)

    const { user: reloadedUser } = await reloadBattle(scenario, { eventLog })

    const { stats, spells } = await readEnemy(reloadedUser)
    expect(spells.some(isPoison)).toBe(true)
    expect(statOf(stats, 'Health')).toBe('Health 100 (90)')
  })
})
