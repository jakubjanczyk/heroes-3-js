// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { getHeroInfoBox, readArmySlots } from './adventure-panels.utils.js'
import { createMemoryEventLog, waitMs } from './app.utils.js'
import {
  attackBattleHexFrom,
  castSpellAt,
  clickBattleButton,
  closeBattleResults,
  queryBattleResults,
  readBattleCasualties,
  readBattleEffects,
  readBattleStacks,
  readCombatMessages,
  reloadBattle,
  shootAt,
  startBattle,
  waitForBattleResults
} from './battle.utils.js'
import { aCaster, aFight, ENEMY_HEX, stack } from './battle-lasting-spells.fixtures.js'
import { aCreatureDefinition } from './builders.js'

const BIRD_HEALTH = 10

const aBird = ({ health = BIRD_HEALTH } = {}) =>
  aCreatureDefinition()
    .withName('Phoenix')
    .withNamePlural('Phoenixes')
    .withAttack(2)
    .withDefense(2)
    .withDamage({ min: 1, max: 1 })
    .withHealth(health)
    .withSpeed(1)
    .withAbilities(['neutralMorale'])
    .withRebirthPercent(20)
    .build()

// Attack 0 and the hero's +2 against the birds' Defense 2: the damage is as written.
const aKiller = ({ name, speed = 20, damage = 1000, abilities = [], shots = 0 }) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withAttack(0)
    .withDefense(0)
    .withDamage({ min: damage, max: damage })
    .withHealth(1000)
    .withSpeed(speed)
    .withShots(shots)
    .withAbilities(['neutralMorale', ...abilities])
    .build()

// A shot across the battlefield does half damage: the Picker's 100 kills 5 birds.
const CREATURES = {
  BIRD: aBird(),
  FRAIL_BIRD: aBird({ health: 1 }),
  SLAYER: aKiller({ name: 'Slayer' }),
  TWIN_SLAYER: aKiller({ name: 'Twin Slayer', abilities: ['strikesTwice'] }),
  SNIPER: aKiller({ name: 'Sniper', speed: 19, abilities: ['ranged'], shots: 10 }),
  PICKER: aKiller({ name: 'Picker', damage: 100, abilities: ['ranged'], shots: 10 }),
  POKER: aKiller({ name: 'Poker', speed: 19, damage: 1 })
}

const aBirdFight = ({
  army = [stack('SLAYER', 1)],
  birds = 10,
  stacks = 1,
  monster = 'BIRD',
  spells
} = {}) =>
  aFight({
    hero: aCaster({ army, ...(spells ? { spells, knowledge: 5 } : {}) }),
    monster,
    count: birds,
    stacks,
    creatures: CREATURES
  })

const ALL_RISE = () => 0
const NONE_RISE = () => 0.5

const startWith = (scenario, abilityRandom, { eventLog } = {}) =>
  startBattle(scenario, { eventLog, appConfig: { abilityRandom, resistanceRandom: () => 0 } })

async function attackTheBirds(user) {
  await attackBattleHexFrom(user, ENEMY_HEX.row, ENEMY_HEX.column, 'left')
  await waitMs(1000)
}

const allBirdsShown = () =>
  readBattleStacks().filter(({ stack: shown }) => shown.startsWith('Phoenix'))

const birdsShown = () => allBirdsShown()[0]

async function shootTheBirds(user) {
  const birds = birdsShown()
  await shootAt(user, birds.row, birds.column)
  await waitMs(1000)
}

async function effectsSeenWithin(ms) {
  const seen = []
  for (let waited = 0; waited < ms; waited += 50) {
    seen.push(...readBattleEffects())
    await waitMs(50)
  }
  return seen
}

const stackOn = ({ row, column }) =>
  readBattleStacks().find((shown) => shown.row === row && shown.column === column)?.stack

const rebirthLines = () =>
  readCombatMessages().filter((message) => message.includes('from the dead'))

const ONLY_THEIR_OWN_ATTACK = 1
const THEIR_TWO_ATTACKS_AND_A_STRIKE_BACK = 3

const birdLines = () =>
  readCombatMessages().filter((message) => message.startsWith('The Phoenixes do '))

describe('battle rebirth behavior', () => {
  test('given 10 birds are killed by a melee attack then 2 of them stand on the same hex and the log says they rise', async () => {
    const { user } = await startWith(aBirdFight(), ALL_RISE)

    await attackTheBirds(user)

    expect(stackOn(ENEMY_HEX)).toBe('Phoenixes 2')
    expect(rebirthLines()).toEqual(['2 Phoenixes rise from the dead!'])
  })

  test('given the birds are killed and rise then the rebirth plays over their hex', async () => {
    const { user } = await startWith(aBirdFight(), ALL_RISE)

    await attackBattleHexFrom(user, ENEMY_HEX.row, ENEMY_HEX.column, 'left')
    const seen = await effectsSeenWithin(1000)

    expect(seen).toContainEqual({ effect: 'Rebirth', ...ENEMY_HEX })
  })

  test('given 5 birds are killed then one rises and the log says so', async () => {
    const { user } = await startWith(aBirdFight({ birds: 5 }), NONE_RISE)

    await attackTheBirds(user)

    expect(stackOn(ENEMY_HEX)).toBe('Phoenix 1')
    expect(rebirthLines()).toEqual(['1 Phoenix rises from the dead!'])
  })

  test.each([
    ['both roll under the chance', ALL_RISE, 'Phoenixes 4'],
    ['both roll over the chance', NONE_RISE, 'Phoenixes 2']
  ])('given 12 birds are killed and the 2 left over %s then that many rise', async (_rolls, rolls, shown) => {
    const { user } = await startWith(aBirdFight({ birds: 12 }), rolls)

    await attackTheBirds(user)

    expect(stackOn(ENEMY_HEX)).toBe(shown)
  })

  test('given 4 birds are killed and every roll fails then they stay dead, the log has no rebirth line and the battle is won', async () => {
    const { user } = await startWith(aBirdFight({ birds: 4 }), NONE_RISE)

    await attackTheBirds(user)

    expect(birdsShown()).toBeUndefined()
    expect(rebirthLines()).toEqual([])
    expect(queryBattleResults()).toBeTruthy()
  })

  test('given the birds are the last enemy stack when they are killed then the battle goes on', async () => {
    const { user } = await startWith(aBirdFight({ army: [stack('SNIPER', 1)] }), ALL_RISE)

    await shootTheBirds(user)

    expect(queryBattleResults()).toBeNull()
  })

  test('given the risen birds are killed again then they stay dead and the battle is won', async () => {
    const { user } = await startWith(aBirdFight({ army: [stack('SNIPER', 1)] }), ALL_RISE)
    await shootTheBirds(user)
    await waitMs(1000)

    await shootTheBirds(user)
    await waitForBattleResults()

    expect(rebirthLines()).toEqual(['2 Phoenixes rise from the dead!'])
    expect(queryBattleResults()).toBeTruthy()
  })

  test('given the birds lost 5 of 10 earlier in the battle when the rest are killed then 2 rise, counted from the start of the battle', async () => {
    const { user } = await startWith(
      aBirdFight({ army: [stack('PICKER', 1), stack('SNIPER', 1)] }),
      NONE_RISE
    )
    await shootTheBirds(user)

    await shootTheBirds(user)

    expect(birdsShown().stack).toBe('Phoenixes 2')
  })

  test("given the birds are killed by the hero's Fireball then they rise", async () => {
    const { user } = await startWith(
      aBirdFight({ monster: 'FRAIL_BIRD', birds: 5, spells: ['FIREBALL'] }),
      NONE_RISE
    )

    await castSpellAt(user, 'Fireball', ENEMY_HEX)
    await waitMs(1000)

    expect(stackOn(ENEMY_HEX)).toBe('Phoenix 1')
  })

  test('given a stack that strikes twice kills the birds with its first strike then the second strike does not hit the risen birds', async () => {
    const { user } = await startWith(aBirdFight({ army: [stack('TWIN_SLAYER', 1)] }), ALL_RISE)

    await attackTheBirds(user)

    expect(stackOn(ENEMY_HEX)).toBe('Phoenixes 2')
  })

  test('given the risen birds are attacked again in the round they rose then they do not strike back, and in the next round they do', async () => {
    const { user } = await startWith(
      aBirdFight({ army: [stack('SNIPER', 1), stack('POKER', 1)] }),
      ALL_RISE
    )
    await shootTheBirds(user)

    await attackTheBirds(user)
    const linesInTheRoundTheyRose = birdLines().length
    await clickBattleButton(user, 'Defend')
    await waitMs(1000)
    await attackTheBirds(user)

    expect(linesInTheRoundTheyRose).toBe(ONLY_THEIR_OWN_ATTACK)
    expect(birdLines()).toHaveLength(THEIR_TWO_ATTACKS_AND_A_STRIKE_BACK)
  })

  test("given the hero's own birds are killed and rise when the battle is won then the casualties count the dead less the risen and the army keeps the risen", async () => {
    const { user } = await startWith(
      aFight({
        hero: aCaster({
          army: [stack('SNIPER', 1), stack('FRAIL_BIRD', 5)],
          spells: ['FIREBALL'],
          knowledge: 5
        }),
        count: 1,
        creatures: CREATURES
      }),
      NONE_RISE
    )
    await castSpellAt(user, 'Fireball', birdsShown())
    await waitMs(1000)

    await clickBattleButton(user, 'Auto combat')
    await waitForBattleResults()
    const casualties = readBattleCasualties('Attacker')
    await closeBattleResults(user)

    expect(casualties).toEqual(['Phoenixes 4'])
    expect(readArmySlots(getHeroInfoBox())).toContain('Phoenix 1')
  })

  test('given the birds rose when the page reloads then the same number stand there and the log line is kept', async () => {
    const eventLog = createMemoryEventLog()
    const scenario = aBirdFight({ birds: 12 })
    const { user } = await startWith(scenario, NONE_RISE, { eventLog })
    await attackTheBirds(user)

    await reloadBattle(scenario, { eventLog, appConfig: { abilityRandom: ALL_RISE } })

    expect(stackOn(ENEMY_HEX)).toBe('Phoenixes 2')
    expect(rebirthLines()).toEqual(['2 Phoenixes rise from the dead!'])
  })

  test('given every roll failed when the page reloads then the birds are still dead', async () => {
    const eventLog = createMemoryEventLog()
    const scenario = aBirdFight({ birds: 8, stacks: 2 })
    const { user } = await startWith(scenario, NONE_RISE, { eventLog })
    const birds = birdsShown()
    await attackBattleHexFrom(user, birds.row, birds.column, 'left')
    await waitMs(1000)

    await reloadBattle(scenario, { eventLog, appConfig: { abilityRandom: ALL_RISE } })

    expect(allBirdsShown()).toHaveLength(1)
  })
})
