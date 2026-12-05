// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { createMemoryEventLog, waitMs } from './app.utils.js'
import {
  castSpellAt,
  clickBattleButton,
  clickBattleHex,
  holdRightButtonOnBattleHex,
  playOnToNextRound,
  readBattleEffects,
  readBattleStacks,
  readCombatMessages,
  reloadBattle,
  startBattle
} from './battle.utils.js'
import { aCaster, aFight, ENEMY_HEX, OWN_HEX, stack } from './battle-lasting-spells.fixtures.js'
import { aCreatureDefinition } from './builders.js'
import {
  readCreatureWindowCount,
  readCreatureWindowStats,
  releaseRightButton
} from './creature-window.utils.js'

const REGENERATION = 50
const ALWAYS_FREEZES = () => 0
const MAGIC_ARROW_AT_POWER_2 = 30
const MAGIC_ARROW_AT_POWER_7 = 80

const aRegenerator = ({ name, health, speed = 4 }) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withHealth(health)
    .withSpeed(speed)
    .withRegeneration(REGENERATION)
    .build()

const CREATURES = {
  WIGHT: aRegenerator({ name: 'Wight', health: 60 }),
  BIG_WIGHT: aRegenerator({ name: 'Big Wight', health: 100 }),
  SMALL_WIGHT: aRegenerator({ name: 'Small Wight', health: 12 }),
  FAST_WIGHT: aRegenerator({ name: 'Fast Wight', health: 10, speed: 20 }),
  RAIDER: aCreatureDefinition()
    .withName('Raider')
    .withNamePlural('Raiders')
    .withHealth(10)
    .withSpeed(15)
    .build()
}

const SPELLS = ['MAGIC_ARROW', 'DESPAIR']

const aRegenerationFight = ({
  hero = aCaster({ spells: SPELLS }),
  monster = 'WIGHT',
  count = 1
} = {}) => aFight({ hero, monster, count, creatures: CREATURES })

const hexOf = (name) => readBattleStacks().find(({ stack: shown }) => shown.startsWith(name))

async function readHealthLeftOf(user, name) {
  const { row, column } = hexOf(name)
  await holdRightButtonOnBattleHex(user, row, column)
  const health = readCreatureWindowStats().find((stat) => stat.startsWith('Health Left'))
  await releaseRightButton(user)
  return health
}

async function readCountOf(user, name) {
  const { row, column } = hexOf(name)
  await holdRightButtonOnBattleHex(user, row, column)
  const count = readCreatureWindowCount()
  await releaseRightButton(user)
  return count
}

async function woundAndLetItsTurnStart(user) {
  await castSpellAt(user, 'Magic Arrow', ENEMY_HEX)
  await playOnToNextRound(user)
}

describe('battle regeneration behavior', () => {
  test('given a regenerating stack whose top creature was wounded when its turn starts then it is back to full health', async () => {
    const { user } = await startBattle(aRegenerationFight())
    await castSpellAt(user, 'Magic Arrow', ENEMY_HEX)
    const wounded = await readHealthLeftOf(user, 'Wight')

    await playOnToNextRound(user)

    expect(wounded).toBe(`Health Left ${60 - MAGIC_ARROW_AT_POWER_2}`)
    expect(await readHealthLeftOf(user, 'Wight')).toBe('Health Left 60')
  })

  test('given a regenerating creature with 100 health that lost 80 when its turn starts then it gets back 50, no more', async () => {
    const hero = aCaster({ power: 7, spells: SPELLS })
    const { user } = await startBattle(aRegenerationFight({ hero, monster: 'BIG_WIGHT' }))

    await woundAndLetItsTurnStart(user)

    expect(await readHealthLeftOf(user, 'Big Wight')).toBe(
      `Health Left ${100 - MAGIC_ARROW_AT_POWER_7 + REGENERATION}`
    )
  })

  test('given a regenerating stack that lost creatures when its turn starts then the dead stay dead', async () => {
    const { user } = await startBattle(aRegenerationFight({ monster: 'SMALL_WIGHT', count: 10 }))

    await woundAndLetItsTurnStart(user)

    expect(await readCountOf(user, 'Small Wight')).toBe('8')
    expect(await readHealthLeftOf(user, 'Small Wight')).toBe('Health Left 12')
  })

  test('given a regenerating stack that waited and was then hit when its turn comes back then it does not regenerate', async () => {
    const hero = aCaster({ army: [stack('FAST_WIGHT', 10)] })
    const { user } = await startBattle(aRegenerationFight({ hero, monster: 'RAIDER', count: 5 }))
    await clickBattleButton(user, 'Wait')
    await waitMs(1000)
    const hitBy = readCombatMessages().filter((message) => message.startsWith('The Raiders'))

    await clickBattleHex(user, OWN_HEX.row, OWN_HEX.column)

    expect(hitBy).not.toEqual([])
    expect(readCreatureWindowStats()).not.toContain('Health Left 10')
  })

  test('given a regenerating stack that freezes from bad morale then it has still regenerated', async () => {
    const hero = aCaster({ knowledge: 3, spells: SPELLS })
    const { user } = await startBattle(aRegenerationFight({ hero }), {
      appConfig: { moraleRandom: ALWAYS_FREEZES }
    })
    await castSpellAt(user, 'Despair', ENEMY_HEX)
    await playOnToNextRound(user)

    await woundAndLetItsTurnStart(user)

    expect(readCombatMessages()).toContain('Low morale causes the Wight to freeze in panic.')
    expect(await readHealthLeftOf(user, 'Wight')).toBe('Health Left 60')
  })

  test('given a regenerated stack when the page reloads then its health is still full', async () => {
    const eventLog = createMemoryEventLog()
    const scenario = aRegenerationFight()
    const { user } = await startBattle(scenario, { eventLog })
    await woundAndLetItsTurnStart(user)

    await reloadBattle(scenario, { eventLog })

    expect(await readHealthLeftOf(user, 'Wight')).toBe('Health Left 60')
  })

  test('given a wounded regenerating stack when its turn starts then it shows the regeneration animation', async () => {
    const { user } = await startBattle(aRegenerationFight())
    await castSpellAt(user, 'Magic Arrow', ENEMY_HEX)
    await waitMs(1000)

    await clickBattleButton(user, 'Defend')
    await waitMs(100)

    expect(readBattleEffects().map(({ effect }) => effect)).toEqual(['Regeneration'])
  })

  test('given a regenerating stack at full health when its turn starts then no animation shows', async () => {
    const { user } = await startBattle(aRegenerationFight())

    await clickBattleButton(user, 'Defend')
    await waitMs(100)

    expect(readBattleEffects()).toEqual([])
  })
})
