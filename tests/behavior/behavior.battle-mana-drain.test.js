// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { createMemoryEventLog, waitMs } from './app.utils.js'
import {
  castSpellAt,
  clickBattleButton,
  holdRightButtonOnBattleHero,
  playOnToNextRound,
  readBattleEffects,
  readBattleHeroSpellPoints,
  readBattleSpellPoints,
  reloadBattle,
  startBattle,
  winBattle
} from './battle.utils.js'
import {
  aCaster,
  aFight,
  aFightWithAHero,
  ENEMY_HEX,
  stack
} from './battle-lasting-spells.fixtures.js'
import { aCreatureDefinition, aHero } from './builders.js'
import { openSpellBookFromMap, readSpellBookSpellPoints } from './spell-book.utils.js'

const ENEMY_HERO = 'Valeska'
const DRAIN = 2
const FULL_SPELL_POINTS = 20

const aDrainer = ({ name, drain = DRAIN, speed = 4, health = 10 }) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withHealth(health)
    .withSpeed(speed)
    .withManaDrain(drain)
    .build()

const CREATURES = {
  WRAITH: aDrainer({ name: 'Wraith' }),
  GREEDY_WRAITH: aDrainer({ name: 'Greedy Wraith', drain: 12 }),
  FAST_WRAITH: aDrainer({ name: 'Fast Wraith', speed: 20 }),
  REGENERATING_WRAITH: aCreatureDefinition()
    .withName('Regenerating Wraith')
    .withNamePlural('Regenerating Wraiths')
    .withHealth(60)
    .withRegeneration(50)
    .withManaDrain(DRAIN)
    .build()
}

const anEnemyHero = (army) =>
  aHero()
    .withId('hero-2')
    .withName(ENEMY_HERO)
    .ownedBy('blue')
    .withPrimarySkills({ knowledge: 2 })
    .withArmy(army)

const aFightAgainst = (army, hero = aCaster()) =>
  aFightWithAHero({ hero, enemy: anEnemyHero(army), creatures: CREATURES })

async function readEnemyHeroSpellPoints(user) {
  await holdRightButtonOnBattleHero(user, ENEMY_HERO)
  return readBattleHeroSpellPoints(ENEMY_HERO)
}

describe('battle mana drain behavior', () => {
  test("given the enemy has a mana-draining stack when its turn starts then the player's hero has 2 fewer spell points", async () => {
    const { user } = await startBattle(aFightAgainst([stack('WRAITH', 5)]))

    await playOnToNextRound(user)

    expect(await readBattleSpellPoints(user)).toBe(`${FULL_SPELL_POINTS - DRAIN}`)
  })

  test("given two draining stacks after one round then the player's hero has 4 fewer spell points", async () => {
    const { user } = await startBattle(aFightAgainst([stack('WRAITH', 5), stack('WRAITH', 5)]))

    await playOnToNextRound(user)

    expect(await readBattleSpellPoints(user)).toBe(`${FULL_SPELL_POINTS - 2 * DRAIN}`)
  })

  test('given a drain bigger than the spell points left then the hero is left with 0, not below', async () => {
    const hero = aCaster({ knowledge: 1 })
    const { user } = await startBattle(aFightAgainst([stack('GREEDY_WRAITH', 5)], hero))

    await playOnToNextRound(user)

    expect(await readBattleSpellPoints(user)).toBe('0')
  })

  test('given the draining stack waited when its turn comes back then it does not drain again', async () => {
    const hero = aCaster({ army: [stack('FAST_WRAITH', 5)] })
    const { user } = await startBattle(aFightAgainst([stack('PIKEMAN', 5)], hero))

    await clickBattleButton(user, 'Wait')
    await waitMs(1000)

    expect(await readEnemyHeroSpellPoints(user)).toBe(
      `Spell Points ${FULL_SPELL_POINTS - DRAIN}/${FULL_SPELL_POINTS}`
    )
  })

  test("given the player's own draining stack against an enemy hero then the enemy hero has 2 fewer spell points", async () => {
    const hero = aCaster({ army: [stack('FAST_WRAITH', 5)] })
    const { user } = await startBattle(aFightAgainst([stack('PIKEMAN', 5)], hero))

    expect(await readEnemyHeroSpellPoints(user)).toBe(
      `Spell Points ${FULL_SPELL_POINTS - DRAIN}/${FULL_SPELL_POINTS}`
    )
  })

  test("given the player's draining stack against monsters then the player's hero keeps its spell points", async () => {
    const hero = aCaster({ army: [stack('FAST_WRAITH', 5)] })
    const { user } = await startBattle(aFight({ hero, creatures: CREATURES }))

    await playOnToNextRound(user)

    expect(await readBattleSpellPoints(user)).toBe(`${FULL_SPELL_POINTS}`)
  })

  test('given a drain happened when the page reloads then the spell points are still lower', async () => {
    const eventLog = createMemoryEventLog()
    const scenario = aFightAgainst([stack('WRAITH', 5)])
    const { user } = await startBattle(scenario, { eventLog })
    await playOnToNextRound(user)

    await reloadBattle(scenario, { eventLog })

    expect(await readBattleSpellPoints(user)).toBe(`${FULL_SPELL_POINTS - DRAIN}`)
  })

  test("given the battle is over then the hero's spell points on the map are still lower", async () => {
    const hero = aCaster({ knowledge: 1, army: [stack('ANGEL', 10)], spells: ['MAGIC_ARROW'] })
    const { user } = await startBattle(aFightAgainst([stack('GREEDY_WRAITH', 1)], hero))
    await playOnToNextRound(user)
    await winBattle(user)

    await openSpellBookFromMap(user)

    expect(readSpellBookSpellPoints()).toBe('0')
  })

  test('given a draining stack when its turn starts then it shows the mana drain animation', async () => {
    const { user } = await startBattle(aFightAgainst([stack('WRAITH', 5)]))

    await clickBattleButton(user, 'Defend')
    await waitMs(100)

    expect(readBattleEffects().map(({ effect }) => effect)).toEqual(['Mana drain'])
  })

  test('given a wounded stack that regenerates and drains when its turn starts then the mana drain animation follows the regeneration one', async () => {
    const hero = aCaster({ spells: ['MAGIC_ARROW'] })
    const { user } = await startBattle(aFightAgainst([stack('REGENERATING_WRAITH', 1)], hero))
    await castSpellAt(user, 'Magic Arrow', ENEMY_HEX)
    await waitMs(1000)

    await clickBattleButton(user, 'Defend')
    await waitMs(100)
    const first = readBattleEffects().map(({ effect }) => effect)
    await waitMs(1000)

    expect(first).toEqual(['Regeneration'])
    expect(readBattleEffects().map(({ effect }) => effect)).toEqual(['Mana drain'])
  })
})
