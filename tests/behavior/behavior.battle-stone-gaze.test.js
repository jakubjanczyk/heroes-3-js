// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { createMemoryEventLog, waitMs } from './app.utils.js'
import {
  attackBattleHexFrom,
  castSpellAt,
  clickBattleButton,
  holdRightButtonOnBattleHex,
  isBattleStackTurnedToStone,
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
  STONE_GAZE: aSpellDefinition()
    .withName('Stone Gaze')
    .withLevel(3)
    .withSpecial(true)
    .withNotOnWarMachines(true)
    .withResistible(false)
    .withLasting({
      target: 'enemy',
      castMessage: 'The %s have been turned to stone!',
      castMessageOne: 'The %s has been turned to stone!',
      effects: {
        petrified: [1, 1, 1, 1],
        meleeDamageTakenPercent: [-50, -50, -50, -50],
        rangedDamageTakenPercent: [-50, -50, -50, -50]
      }
    })
    .build()
}

const STONE_GAZE_FOR_THREE_ROUNDS = { spell: 'STONE_GAZE', chance: 20, rounds: 3, skill: 0 }

const aGazer = ({ name = 'Gazer', speed = 20 } = {}) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withSpeed(speed)
    .withHealth(100)
    .withSpellAfterAttack(STONE_GAZE_FOR_THREE_ROUNDS)
    .build()

const CREATURES = {
  GAZER: aGazer(),
  SLOW_GAZER: aGazer({ name: 'Slow Gazer', speed: 4 }),
  SHOOTING_GAZER: aCreatureDefinition()
    .withName('Shooting Gazer')
    .withNamePlural('Shooting Gazers')
    .withSpeed(20)
    .withShots(10)
    .withAbilities(['ranged'])
    .withSpellAfterAttack(STONE_GAZE_FOR_THREE_ROUNDS)
    .build(),
  SHOOTER: aCreatureDefinition()
    .withName('Shooter')
    .withNamePlural('Shooters')
    .withSpeed(10)
    .withShots(10)
    .withAbilities(['ranged'])
    .build(),
  UNBLINKING: aCreatureDefinition()
    .withName('Unblinking')
    .withNamePlural('Unblinking')
    .withImmuneToSpells(['STONE_GAZE'])
    .build(),
  RESISTER: aCreatureDefinition()
    .withName('Resister')
    .withNamePlural('Resisters')
    .withMagicResistance(100)
    .build()
}

const aGazingFight = ({
  army = [stack('GAZER', 5)],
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

const aFightAgainstGazers = () =>
  aFight({
    hero: aCaster({ spells: ['CURE'] }),
    monster: 'SLOW_GAZER',
    count: 5,
    creatures: CREATURES,
    spells: SPELLS
  })

const FIRST_AID_TENT = 'FIRST_AID_TENT'
const ENEMY_TENT = { row: 10, column: 15 }

const aFightAgainstATent = () =>
  aFightWithAHero({
    hero: aCaster({ army: [stack('GAZER', 5)], spells: [] }),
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

const PETRIFIES = () => 0.199
const MISSES = () => 0.2
const NEVER = () => 0.99

function petrifiesOnce() {
  let rolled = false
  return () => {
    const roll = rolled ? 0.99 : 0.199
    rolled = true
    return roll
  }
}

const startGazing = (
  scenario,
  abilityRandom,
  { eventLog, random, resistanceRandom = NEVER } = {}
) => startBattle(scenario, { eventLog, random, appConfig: { abilityRandom, resistanceRandom } })

async function attackThePikemen(user) {
  await attackBattleHexFrom(user, ENEMY_HEX.row, ENEMY_HEX.column, 'left')
  await waitMs(1000)
}

async function attackTheGazers(user) {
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

const SWORDSMEN_NEXT_TO_THE_GAZERS = { row: 6, column: 8 }
const PIKEMEN_TURN_TO_STONE = 'The Pikemen have been turned to stone!'
const STONE_GAZE_AFTER_THE_FIRST_ROUND = 'Stone Gaze 2'
const MAGIC_ARROW_OF_POWER_2 = 'The Magic Arrow does 30 damage.'

const hitsBy = (name) =>
  readCombatMessages().filter((message) => message.startsWith(`The ${name} do`))

const damageOf = (line) => Number(line.match(/do (\d+) damage/)[1])

const stackNamed = (name) => readBattleStacks().find(({ stack }) => stack.startsWith(`${name} `))

describe('battle stone gaze behavior', () => {
  test('given the Gazers hit the Pikemen when the roll is under 20% then the log says the Pikemen have been turned to stone after the damage line', async () => {
    const { user } = await startGazing(aGazingFight(), PETRIFIES)

    await attackThePikemen(user)

    const messages = readCombatMessages()
    const damageLine = messages.findIndex((message) => message.startsWith('The Gazers do'))
    expect(messages.indexOf(PIKEMEN_TURN_TO_STONE)).toBe(damageLine + 1)
  })

  test('given one Pikeman is left after the hit when the roll is under 20% then the log says the Pikeman has been turned to stone', async () => {
    const { user } = await startGazing(aGazingFight({ count: 1 }), PETRIFIES, {
      random: () => 0
    })

    await attackThePikemen(user)

    expect(readCombatMessages()).toContain('The Pikeman has been turned to stone!')
  })

  test('given the Gazers hit the Pikemen when the roll is 20% then the log has no stone line and the Pikemen strike back', async () => {
    const { user } = await startGazing(aGazingFight(), MISSES)

    await attackThePikemen(user)

    expect(readCombatMessages()).not.toContain(PIKEMEN_TURN_TO_STONE)
    expect(hitsBy('Pikemen')).toHaveLength(2)
  })

  test("given the Gazers' hit turns the Pikemen to stone then the Pikemen do not strike back", async () => {
    const { user } = await startGazing(aGazingFight(), PETRIFIES)

    await attackThePikemen(user)

    expect(hitsBy('Pikemen')).toEqual([])
  })

  test('given the Pikemen were turned to stone then their creature window shows Stone Gaze', async () => {
    const { user } = await startGazing(aGazingFight(), petrifiesOnce())

    await attackThePikemen(user)

    expect(await readSpellsOn(user, ENEMY_HEX)).toEqual([STONE_GAZE_AFTER_THE_FIRST_ROUND])
  })

  test('given the Pikemen were turned to stone then they look like stone on the battlefield until freed', async () => {
    const { user } = await startGazing(aGazingFight(), petrifiesOnce())
    await attackThePikemen(user)
    const turnedToStone = isBattleStackTurnedToStone(ENEMY_HEX.row, ENEMY_HEX.column)

    await attackThePikemen(user)

    expect(turnedToStone).toBe(true)
    expect(isBattleStackTurnedToStone(ENEMY_HEX.row, ENEMY_HEX.column)).toBe(false)
  })

  test('given the Pikemen were turned to stone then they lose their turns for three rounds and take their turn in the fourth', async () => {
    const { user } = await startGazing(aGazingFight(), petrifiesOnce())
    await attackThePikemen(user)

    await playOnToNextRound(user)
    await playOnToNextRound(user)
    const hitsInTheThreeRounds = hitsBy('Pikemen').length
    await playOnToNextRound(user)

    expect(hitsInTheThreeRounds).toBe(0)
    expect(hitsBy('Pikemen')).toHaveLength(1)
  })

  test('given the Shooting Gazers shoot the Pikemen when the roll is under 20% then the Pikemen are not turned to stone', async () => {
    const { user } = await startGazing(
      aGazingFight({ army: [stack('SHOOTING_GAZER', 5)] }),
      PETRIFIES
    )

    await shootAt(user, ENEMY_HEX.row, ENEMY_HEX.column)
    await waitMs(1000)

    expect(readCombatMessages()).not.toContain(PIKEMEN_TURN_TO_STONE)
  })

  test('given the Swordsmen attack the Gazers and are struck back when the roll is under 20% then the Swordsmen are turned to stone', async () => {
    const { user } = await startGazing(aFightAgainstGazers(), petrifiesOnce())

    await attackTheGazers(user)

    expect(readCombatMessages()).toContain('The Swordsmen have been turned to stone!')
  })

  test("given the Gazers' hit kills the whole stack then the log has no stone line", async () => {
    const { user } = await startGazing(
      aGazingFight({ army: [stack('GAZER', 20)], count: 2, stacks: 2 }),
      PETRIFIES
    )

    await attackBattleHexFrom(user, 3, 15, 'left')
    await waitMs(1000)

    expect(readCombatMessages()).not.toContain(PIKEMEN_TURN_TO_STONE)
  })

  test('given the Pikemen were turned to stone when the Gazers attack them again then they take half the damage, are freed and strike back', async () => {
    const { user } = await startGazing(aGazingFight(), petrifiesOnce(), { random: () => 0.5 })
    await attackThePikemen(user)

    await attackThePikemen(user)

    const [firstHit, secondHit] = hitsBy('Gazers')
    expect(damageOf(secondHit)).toBe(Math.floor(damageOf(firstHit) / 2))
    const messages = readCombatMessages()
    expect(messages[messages.indexOf(secondHit) + 1]).toMatch(/^The Pikemen do/)
    expect(await readSpellsOn(user, ENEMY_HEX)).toEqual([])
  })

  test('given the Pikemen were turned to stone when the Shooters shoot them then they take half the damage and are freed', async () => {
    const army = [stack('GAZER', 5), stack('SHOOTER', 10)]
    const { user: stoneUser } = await startGazing(aGazingFight({ army }), petrifiesOnce(), {
      random: () => 0.5
    })
    await attackThePikemen(stoneUser)
    await shootAt(stoneUser, ENEMY_HEX.row, ENEMY_HEX.column)
    await waitMs(1000)
    const shotOnStone = hitsBy('Shooters')[0]
    const spellsAfterTheShot = await readSpellsOn(stoneUser, ENEMY_HEX)
    const { user } = await startGazing(aGazingFight({ army }), MISSES, { random: () => 0.5 })
    await attackThePikemen(user)
    await shootAt(user, ENEMY_HEX.row, ENEMY_HEX.column)
    await waitMs(1000)

    expect(damageOf(shotOnStone)).toBe(Math.floor(damageOf(hitsBy('Shooters')[0]) / 2))
    expect(spellsAfterTheShot).toEqual([])
  })

  test('given the Pikemen were turned to stone when the hero casts Magic Arrow on them then it does its full damage and frees them', async () => {
    const { user } = await startGazing(aGazingFight(), petrifiesOnce())
    await attackThePikemen(user)

    await castSpellAt(user, 'Magic Arrow', ENEMY_HEX)

    expect(readCombatMessages().some((line) => line.startsWith(MAGIC_ARROW_OF_POWER_2))).toBe(true)
    expect(await readSpellsOn(user, ENEMY_HEX)).toEqual([])
  })

  test('given the Swordsmen were turned to stone when the hero casts Cure on them then Stone Gaze is gone', async () => {
    const { user } = await startGazing(aFightAgainstGazers(), petrifiesOnce())
    await attackTheGazers(user)

    await castSpellAt(user, 'Cure', SWORDSMEN_NEXT_TO_THE_GAZERS)

    expect(await readSpellsOn(user, SWORDSMEN_NEXT_TO_THE_GAZERS)).toEqual([])
  })

  test('given the Gazers hit creatures immune to Stone Gaze when the roll is under 20% then they are not turned to stone and strike back', async () => {
    const { user } = await startGazing(
      aGazingFight({ monster: 'UNBLINKING', count: 20 }),
      PETRIFIES
    )

    await attackThePikemen(user)

    expect(readCombatMessages()).not.toContain('The Unblinking have been turned to stone!')
    expect(hitsBy('Unblinking')).not.toEqual([])
  })

  test('given the Gazers hit Resisters when the roll is under 20% then resistance does not stop the stone gaze', async () => {
    const { user } = await startGazing(
      aGazingFight({ monster: 'RESISTER', count: 20 }),
      PETRIFIES,
      {
        resistanceRandom: () => 0
      }
    )

    await attackThePikemen(user)

    expect(readCombatMessages()).toContain('The Resisters have been turned to stone!')
  })

  test('given the Pikemen were turned to stone when the page reloads then they still lose their turn', async () => {
    const eventLog = createMemoryEventLog()
    const scenario = aGazingFight()
    const { user } = await startGazing(scenario, petrifiesOnce(), { eventLog })
    await attackThePikemen(user)
    const gazers = stackNamed('Gazers')

    const { user: reloadedUser } = await reloadBattle(scenario, { eventLog })
    await clickBattleButton(reloadedUser, 'Defend')
    await waitMs(1000)

    expect(stackNamed('Gazers')).toEqual(gazers)
    expect(await readSpellsOn(reloadedUser, ENEMY_HEX)).toEqual(['Stone Gaze 1'])
  })

  test('given the Gazers hit a First Aid Tent when the roll is under 20% then it is not turned to stone', async () => {
    const { user } = await startGazing(aFightAgainstATent(), PETRIFIES)

    await attackBattleHexFrom(user, ENEMY_TENT.row, ENEMY_TENT.column, 'left')
    await waitMs(1000)

    expect(hitsBy('Gazers')).not.toEqual([])
    expect(readCombatMessages()).not.toContain('The First Aid Tent has been turned to stone!')
  })
})
