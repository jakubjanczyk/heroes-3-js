// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { createMemoryEventLog, waitMs } from './app.utils.js'
import {
  attackBattleHexFrom,
  castSpellAt,
  clickBattleButton,
  holdRightButtonOnBattleHex,
  moveActiveStackTo,
  playOnToNextRound,
  readBattleStacks,
  readCombatMessages,
  reloadBattle,
  shootAt,
  startBattle
} from './battle.utils.js'
import {
  aCaster,
  aFight,
  aFightWithAHero,
  ENEMY_HEX,
  PIKEMEN_CLOSE_BY,
  stack
} from './battle-lasting-spells.fixtures.js'
import { aCreatureDefinition, aHero, aSpellDefinition, aWarMachineDefinition } from './builders.js'
import { readCreatureWindowSpells, releaseRightButton } from './creature-window.utils.js'

const SPELLS = {
  PARALYZE: aSpellDefinition()
    .withName('Paralyze')
    .withLevel(4)
    .withSpecial(true)
    .withNotOnWarMachines(true)
    .withLasting({
      target: 'enemy',
      castMessage: 'The %s are paralyzed and cannot move!',
      castMessageOne: 'The %s is paralyzed and cannot move!',
      effects: {
        paralyzed: [1, 1, 1, 1],
        retaliationDamagePercent: [-75, -75, -75, -75]
      }
    })
    .build()
}

const PARALYZE_FOR_THREE_ROUNDS = { spell: 'PARALYZE', chance: 20, rounds: 3, skill: 0 }

const aStinger = ({ name = 'Stinger', speed = 20 } = {}) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withSpeed(speed)
    .withHealth(100)
    .withSpellAfterAttack(PARALYZE_FOR_THREE_ROUNDS)
    .build()

const CREATURES = {
  STINGER: aStinger(),
  SLOW_STINGER: aStinger({ name: 'Slow Stinger', speed: 4 }),
  SHOOTER: aCreatureDefinition()
    .withName('Shooter')
    .withNamePlural('Shooters')
    .withSpeed(10)
    .withShots(10)
    .withAbilities(['ranged'])
    .build(),
  GILDED: aCreatureDefinition()
    .withName('Gilded')
    .withNamePlural('Gilded')
    .withSpellLevelImmunity(4)
    .build(),
  RESISTER: aCreatureDefinition()
    .withName('Resister')
    .withNamePlural('Resisters')
    .withMagicResistance(100)
    .build()
}

const aStingingFight = ({
  army = [stack('STINGER', 5)],
  monster = 'PIKEMAN',
  count = 50,
  stacks = 1
} = {}) =>
  aFight({
    hero: aCaster({ army, spells: ['MAGIC_ARROW'] }),
    monster,
    count,
    stacks,
    creatures: CREATURES,
    spells: SPELLS
  })

const aFightAgainstStingers = () =>
  aFight({
    hero: aCaster({ spells: ['CURE'] }),
    monster: 'SLOW_STINGER',
    count: 5,
    creatures: CREATURES,
    spells: SPELLS
  })

const FIRST_AID_TENT = 'FIRST_AID_TENT'
const ENEMY_TENT = { row: 10, column: 15 }

const aFightAgainstATent = () =>
  aFightWithAHero({
    hero: aCaster({ army: [stack('STINGER', 5)], spells: [] }),
    enemy: aHero()
      .withId('hero-2')
      .withName('Valeska')
      .ownedBy('blue')
      .withArmy([stack('PIKEMAN', 5)])
      .withArtifacts([FIRST_AID_TENT]),
    creatures: CREATURES,
    artifacts: {
      [FIRST_AID_TENT]: aWarMachineDefinition()
        .withName('First Aid Tent')
        .withSlot(FIRST_AID_TENT)
        .withCreature(FIRST_AID_TENT)
        .build()
    },
    spells: SPELLS
  })

const PARALYZES = () => 0.199
const MISSES = () => 0.2
const NEVER = () => 0.99

function paralyzesOnce() {
  let rolled = false
  return () => {
    const roll = rolled ? 0.99 : 0.199
    rolled = true
    return roll
  }
}

const startStinging = (
  scenario,
  abilityRandom,
  { eventLog, random, resistanceRandom = NEVER } = {}
) => startBattle(scenario, { eventLog, random, appConfig: { abilityRandom, resistanceRandom } })

async function attackThePikemen(user) {
  await attackBattleHexFrom(user, ENEMY_HEX.row, ENEMY_HEX.column, 'left')
  await waitMs(1000)
}

async function attackTheStingers(user) {
  await moveActiveStackTo(user, 6, 5)
  await waitMs(1000)
  await attackBattleHexFrom(user, PIKEMEN_CLOSE_BY.row, PIKEMEN_CLOSE_BY.column, 'left')
  await waitMs(1000)
}

async function readSpellsOn(user, { row, column }) {
  await holdRightButtonOnBattleHex(user, row, column)
  const spells = readCreatureWindowSpells()
  await releaseRightButton(user)
  return spells
}

const SWORDSMEN_NEXT_TO_THE_STINGERS = { row: 6, column: 8 }
const PIKEMEN_PARALYZED = 'The Pikemen are paralyzed and cannot move!'
const PARALYZE_AFTER_THE_FIRST_ROUND = 'Paralyze 2'
const MAGIC_ARROW_OF_POWER_2 = 'The Magic Arrow does 30 damage.'
const QUARTER = 0.25

const hitsBy = (name) =>
  readCombatMessages().filter((message) => message.startsWith(`The ${name} do`))

const damageOf = (line) => Number(line.match(/do (\d+) damage/)[1])

const stackNamed = (name) => readBattleStacks().find(({ stack }) => stack.startsWith(`${name} `))

describe('battle paralyzing venom behavior', () => {
  test('given the Stingers hit the Pikemen when the roll is under 20% then the log says the Pikemen are paralyzed after the damage line', async () => {
    const { user } = await startStinging(aStingingFight(), PARALYZES)

    await attackThePikemen(user)

    const messages = readCombatMessages()
    const damageLine = messages.findIndex((message) => message.startsWith('The Stingers do'))
    expect(messages.indexOf(PIKEMEN_PARALYZED)).toBe(damageLine + 1)
  })

  test('given one Pikeman is left after the hit when the roll is under 20% then the log says the Pikeman is paralyzed', async () => {
    const { user } = await startStinging(aStingingFight({ count: 1 }), PARALYZES, {
      random: () => 0
    })

    await attackThePikemen(user)

    expect(readCombatMessages()).toContain('The Pikeman is paralyzed and cannot move!')
  })

  test('given the Stingers hit the Pikemen when the roll is 20% then the log has no paralysis line and the Pikemen strike back', async () => {
    const { user } = await startStinging(aStingingFight(), MISSES)

    await attackThePikemen(user)

    expect(readCombatMessages()).not.toContain(PIKEMEN_PARALYZED)
    expect(hitsBy('Pikemen')).toHaveLength(2)
  })

  test("given the Stingers' hit paralyzes the Pikemen then the Pikemen do not strike back", async () => {
    const { user } = await startStinging(aStingingFight(), PARALYZES)

    await attackThePikemen(user)

    expect(hitsBy('Pikemen')).toEqual([])
  })

  test('given the Pikemen were paralyzed then their creature window shows Paralyze', async () => {
    const { user } = await startStinging(aStingingFight(), paralyzesOnce())

    await attackThePikemen(user)

    expect(await readSpellsOn(user, ENEMY_HEX)).toEqual([PARALYZE_AFTER_THE_FIRST_ROUND])
  })

  test('given the Pikemen were paralyzed then they lose their turns for three rounds and take their turn in the fourth', async () => {
    const { user } = await startStinging(aStingingFight(), paralyzesOnce())
    await attackThePikemen(user)

    await playOnToNextRound(user)
    await playOnToNextRound(user)
    const hitsInTheThreeRounds = hitsBy('Pikemen').length
    await playOnToNextRound(user)

    expect(hitsInTheThreeRounds).toBe(0)
    expect(hitsBy('Pikemen')).toHaveLength(1)
  })

  test('given the Swordsmen attack the Stingers and are struck back when the roll is under 20% then the Swordsmen are paralyzed', async () => {
    const { user } = await startStinging(aFightAgainstStingers(), paralyzesOnce())

    await attackTheStingers(user)

    expect(readCombatMessages()).toContain('The Swordsmen are paralyzed and cannot move!')
  })

  test("given the Stingers' hit kills the whole stack then the log has no paralysis line", async () => {
    const { user } = await startStinging(
      aStingingFight({ army: [stack('STINGER', 20)], count: 2, stacks: 2 }),
      PARALYZES
    )

    await attackBattleHexFrom(user, 3, 15, 'left')
    await waitMs(1000)

    expect(readCombatMessages()).not.toContain(PIKEMEN_PARALYZED)
  })

  test('given the Pikemen were paralyzed when the Stingers attack them again then they take full damage, are freed and strike back at a quarter of their damage', async () => {
    const random = () => 0.5
    const { user: paralyzedUser } = await startStinging(aStingingFight(), paralyzesOnce(), {
      random
    })
    await attackThePikemen(paralyzedUser)
    await attackThePikemen(paralyzedUser)
    const [firstHit, secondHit] = hitsBy('Stingers')
    const [weakStrikeBack] = hitsBy('Pikemen')
    const spellsAfterTheHit = await readSpellsOn(paralyzedUser, ENEMY_HEX)
    const { user } = await startStinging(aStingingFight(), MISSES, { random })
    await attackThePikemen(user)
    const [fullStrikeBack] = hitsBy('Pikemen')

    expect(damageOf(secondHit)).toBe(damageOf(firstHit))
    expect(damageOf(weakStrikeBack)).toBe(Math.floor(damageOf(fullStrikeBack) * QUARTER))
    expect(spellsAfterTheHit).toEqual([])
  })

  test('given the Pikemen were paralyzed when the Shooters shoot them then they take full damage and are freed', async () => {
    const army = [stack('STINGER', 5), stack('SHOOTER', 10)]
    const random = () => 0.5
    const { user: paralyzedUser } = await startStinging(aStingingFight({ army }), paralyzesOnce(), {
      random
    })
    await attackThePikemen(paralyzedUser)
    await shootAt(paralyzedUser, ENEMY_HEX.row, ENEMY_HEX.column)
    await waitMs(1000)
    const shotOnParalyzed = hitsBy('Shooters')[0]
    const spellsAfterTheShot = await readSpellsOn(paralyzedUser, ENEMY_HEX)
    const { user } = await startStinging(aStingingFight({ army }), MISSES, { random })
    await attackThePikemen(user)
    await shootAt(user, ENEMY_HEX.row, ENEMY_HEX.column)
    await waitMs(1000)

    expect(damageOf(shotOnParalyzed)).toBe(damageOf(hitsBy('Shooters')[0]))
    expect(spellsAfterTheShot).toEqual([])
  })

  test('given the Pikemen were paralyzed when the hero casts Magic Arrow on them then it does its full damage and frees them', async () => {
    const { user } = await startStinging(aStingingFight(), paralyzesOnce())
    await attackThePikemen(user)

    await castSpellAt(user, 'Magic Arrow', ENEMY_HEX)

    expect(readCombatMessages().some((line) => line.startsWith(MAGIC_ARROW_OF_POWER_2))).toBe(true)
    expect(await readSpellsOn(user, ENEMY_HEX)).toEqual([])
  })

  test('given the Swordsmen were paralyzed when the hero casts Cure on them then Paralyze is gone', async () => {
    const { user } = await startStinging(aFightAgainstStingers(), paralyzesOnce())
    await attackTheStingers(user)

    await castSpellAt(user, 'Cure', SWORDSMEN_NEXT_TO_THE_STINGERS)

    expect(await readSpellsOn(user, SWORDSMEN_NEXT_TO_THE_STINGERS)).toEqual([])
  })

  test('given the Stingers hit creatures immune to level 4 spells when the roll is under 20% then they are not paralyzed and strike back', async () => {
    const { user } = await startStinging(
      aStingingFight({ monster: 'GILDED', count: 20 }),
      PARALYZES
    )

    await attackThePikemen(user)

    expect(readCombatMessages()).not.toContain('The Gilded are paralyzed and cannot move!')
    expect(hitsBy('Gilded')).not.toEqual([])
  })

  test('given the Stingers hit Resisters when the roll is under 20% and resistance succeeds then they are not paralyzed', async () => {
    const { user } = await startStinging(
      aStingingFight({ monster: 'RESISTER', count: 20 }),
      PARALYZES,
      { resistanceRandom: () => 0 }
    )

    await attackThePikemen(user)

    expect(readCombatMessages()).not.toContain('The Resisters are paralyzed and cannot move!')
  })

  test('given the Pikemen were paralyzed when the page reloads then they still lose their turn', async () => {
    const eventLog = createMemoryEventLog()
    const scenario = aStingingFight()
    const { user } = await startStinging(scenario, paralyzesOnce(), { eventLog })
    await attackThePikemen(user)
    const stingers = stackNamed('Stingers')

    const { user: reloadedUser } = await reloadBattle(scenario, { eventLog })
    await clickBattleButton(reloadedUser, 'Defend')
    await waitMs(1000)

    expect(stackNamed('Stingers')).toEqual(stingers)
    expect(await readSpellsOn(reloadedUser, ENEMY_HEX)).toEqual(['Paralyze 1'])
  })

  test('given the Stingers hit a First Aid Tent when the roll is under 20% then it is not paralyzed', async () => {
    const { user } = await startStinging(aFightAgainstATent(), PARALYZES)

    await attackBattleHexFrom(user, ENEMY_TENT.row, ENEMY_TENT.column, 'left')
    await waitMs(1000)

    expect(hitsBy('Stingers')).not.toEqual([])
    expect(readCombatMessages()).not.toContain('The First Aid Tent is paralyzed and cannot move!')
  })
})
