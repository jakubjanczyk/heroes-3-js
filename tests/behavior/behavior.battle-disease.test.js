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
  DISEASE: aSpellDefinition()
    .withName('Disease')
    .withLevel(2)
    .withSpecial(true)
    .withLivingOnly(true)
    .withNotOnWarMachines(true)
    .withLasting({
      target: 'enemy',
      castMessage: 'The %s suddenly become very ill!',
      castMessageOne: 'The %s suddenly becomes very ill!',
      effects: { attack: [-2, -2, -2, -2], defense: [-2, -2, -2, -2] }
    })
    .build()
}

const DISEASE_FOR_THREE_ROUNDS = { spell: 'DISEASE', chance: 20, rounds: 3, skill: 0 }

const aSpreader = ({ name = 'Spreader', speed = 20 } = {}) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withSpeed(speed)
    .withHealth(100)
    .withSpellAfterAttack(DISEASE_FOR_THREE_ROUNDS)
    .build()

const CREATURES = {
  SPREADER: aSpreader(),
  SLOW_SPREADER: aSpreader({ name: 'Slow Spreader', speed: 4 }),
  WARD: aCreatureDefinition()
    .withName('Ward')
    .withNamePlural('Wards')
    .withSpellLevelImmunity(2)
    .build()
}

const aSpreadingFight = ({ monster = 'PIKEMAN', count = 50, stacks = 1, spreaders = 5 } = {}) =>
  aFight({
    hero: aCaster({ army: [stack('SPREADER', spreaders)] }),
    monster,
    count,
    stacks,
    creatures: CREATURES,
    spells: SPELLS
  })

const aFightAgainstSpreaders = () =>
  aFight({
    hero: aCaster({ spells: ['CURE'] }),
    monster: 'SLOW_SPREADER',
    count: 5,
    creatures: CREATURES,
    spells: SPELLS
  })

const FALLS_ILL = () => 0.199

function fallsIllOnce() {
  let rolled = false
  return () => {
    const roll = rolled ? 0.99 : 0.199
    rolled = true
    return roll
  }
}
const STAYS_WELL = () => 0.2
const NEVER = () => 0.99

const startSpreading = (scenario, abilityRandom, { eventLog, random } = {}) =>
  startBattle(scenario, {
    eventLog,
    random,
    appConfig: { abilityRandom, resistanceRandom: NEVER }
  })

async function attackThePikemen(user) {
  await attackBattleHexFrom(user, ENEMY_HEX.row, ENEMY_HEX.column, 'left')
  await waitMs(1000)
}

async function attackTheSpreaders(user) {
  await moveActiveStackTo(user, 6, 5)
  await waitMs(1000)
  await attackBattleHexFrom(user, PIKEMEN_CLOSE_BY.row, PIKEMEN_CLOSE_BY.column, 'left')
  await waitMs(1000)
}

const SWORDSMEN_NEXT_TO_THE_SPREADERS = { row: 6, column: 8 }
const PIKEMEN_FALL_ILL = 'The Pikemen suddenly become very ill!'
const DISEASE_AFTER_THE_FIRST_ROUND = 'Disease 2'

async function openWindowOf(user, { row, column }) {
  await holdRightButtonOnBattleHex(user, row, column)
}

async function readPikemen(user) {
  await openWindowOf(user, ENEMY_HEX)
  const stats = readCreatureWindowStats()
  const spells = readCreatureWindowSpells()
  await releaseRightButton(user)
  return { stats, spells }
}

const statOf = (stats, label) => stats.find((stat) => stat.startsWith(`${label} `))

const pikemenHits = () =>
  readCombatMessages().filter((message) => message.startsWith('The Pikemen do'))

describe('battle disease behavior', () => {
  test('given the Spreaders hit the Pikemen when the roll is under 20% then the log says the Pikemen become very ill after the damage line', async () => {
    const { user } = await startSpreading(aSpreadingFight(), FALLS_ILL)

    await attackThePikemen(user)

    const messages = readCombatMessages()
    const damageLine = messages.findIndex((message) => message.startsWith('The Spreaders do'))
    expect(messages.indexOf(PIKEMEN_FALL_ILL)).toBe(damageLine + 1)
  })

  test('given one Pikeman is left after the hit when the roll is under 20% then the log says the Pikeman becomes very ill', async () => {
    const { user } = await startSpreading(aSpreadingFight({ count: 1 }), FALLS_ILL, {
      random: () => 0
    })

    await attackThePikemen(user)

    expect(readCombatMessages()).toContain('The Pikeman suddenly becomes very ill!')
  })

  test('given the Spreaders hit the Pikemen when the roll is 20% then the log has no disease line and the Pikemen show no Disease', async () => {
    const { user } = await startSpreading(aSpreadingFight(), STAYS_WELL)

    await attackThePikemen(user)

    expect(readCombatMessages()).not.toContain(PIKEMEN_FALL_ILL)
    expect((await readPikemen(user)).spells).toEqual([])
  })

  test('given the Pikemen fell ill then their creature window shows Disease and Attack and Defense 2 lower', async () => {
    const { user } = await startSpreading(aSpreadingFight(), fallsIllOnce())

    await attackThePikemen(user)

    const { stats, spells } = await readPikemen(user)
    expect(spells).toEqual([DISEASE_AFTER_THE_FIRST_ROUND])
    expect(statOf(stats, 'Attack')).toBe('Attack 4 (2)')
    expect(statOf(stats, 'Defense')).toBe('Defense 5 (3)')
  })

  test('given the Spreaders hit the Pikemen then the sick Pikemen strike back weaker than well ones', async () => {
    const { user: sickUser } = await startSpreading(aSpreadingFight(), FALLS_ILL, {
      random: () => 0.5
    })
    await attackThePikemen(sickUser)
    const sickStrikeBack = pikemenHits()[0]
    const { user: wellUser } = await startSpreading(aSpreadingFight(), STAYS_WELL, {
      random: () => 0.5
    })
    await attackThePikemen(wellUser)

    expect(damageOf(sickStrikeBack)).toBeLessThan(damageOf(pikemenHits()[0]))
  })

  test('given the Swordsmen attack the Spreaders and are struck back when the roll is under 20% then the Swordsmen fall ill', async () => {
    const { user } = await startSpreading(aFightAgainstSpreaders(), FALLS_ILL)

    await attackTheSpreaders(user)

    expect(readCombatMessages()).toContain('The Swordsmen suddenly become very ill!')
  })

  test.each([
    { monster: 'SKELETON', kind: 'undead', name: 'Skeletons' },
    { monster: 'GOLEM', kind: 'non-living', name: 'Golems' },
    { monster: 'WARD', kind: 'immune to level 2 spells', name: 'Wards' }
  ])('given the Spreaders hit a stack that is $kind when the roll is under 20% then it does not fall ill', async ({
    monster,
    name
  }) => {
    const { user } = await startSpreading(aSpreadingFight({ monster, count: 20 }), FALLS_ILL)

    await attackThePikemen(user)

    expect(readCombatMessages()).not.toContain(`The ${name} suddenly become very ill!`)
  })

  test("given the Spreaders' hit kills the whole stack then the log has no disease line", async () => {
    const { user } = await startSpreading(
      aSpreadingFight({ count: 2, stacks: 2, spreaders: 20 }),
      FALLS_ILL
    )

    await attackBattleHexFrom(user, 3, 15, 'left')
    await waitMs(1000)

    expect(readCombatMessages()).not.toContain(PIKEMEN_FALL_ILL)
  })

  test('given the Pikemen fell ill when three rounds have passed then their Attack and Defense are back and Disease is gone', async () => {
    const { user } = await startSpreading(aSpreadingFight(), fallsIllOnce())
    await attackThePikemen(user)

    await playOnToNextRound(user)
    await playOnToNextRound(user)
    await playOnToNextRound(user)

    const { stats, spells } = await readPikemen(user)
    expect(spells).toEqual([])
    expect(statOf(stats, 'Attack')).toBe('Attack 4')
    expect(statOf(stats, 'Defense')).toBe('Defense 5')
  })

  test('given the Swordsmen fell ill when the hero casts Cure on them then Disease is gone', async () => {
    const { user } = await startSpreading(aFightAgainstSpreaders(), fallsIllOnce())
    await attackTheSpreaders(user)

    await castSpellAt(user, 'Cure', SWORDSMEN_NEXT_TO_THE_SPREADERS)
    await openWindowOf(user, SWORDSMEN_NEXT_TO_THE_SPREADERS)

    expect(readCreatureWindowSpells()).toEqual([])
  })

  test('given the Pikemen fell ill when the page reloads then they are still ill with Attack and Defense 2 lower', async () => {
    const eventLog = createMemoryEventLog()
    const scenario = aSpreadingFight()
    const { user } = await startSpreading(scenario, fallsIllOnce(), { eventLog })
    await attackThePikemen(user)

    const { user: reloadedUser } = await reloadBattle(scenario, { eventLog })

    const { stats, spells } = await readPikemen(reloadedUser)
    expect(spells).toEqual([DISEASE_AFTER_THE_FIRST_ROUND])
    expect(statOf(stats, 'Attack')).toBe('Attack 4 (2)')
    expect(statOf(stats, 'Defense')).toBe('Defense 5 (3)')
  })
})

const damageOf = (line) => Number(line.match(/do (\d+) damage/)[1])
