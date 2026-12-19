// @vitest-environment jsdom
import { screen } from '@testing-library/dom'
import { describe, expect, test } from 'vitest'
import { confirmTileClickByDispatch, getBonusObjectEntity } from './adventure-map.utils.js'
import {
  answerMessage,
  closeInteractionModal,
  expectResourceTotal,
  readInfoBoxArmy,
  readMessage,
  readMessageRewards
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import {
  clickBattleHex,
  closeBattleResults,
  LOWEST_ROLLS,
  queryBattleScreen,
  queryTacticsPhaseMessage,
  readBattleObstacles,
  readBattleStacks,
  retreat,
  winBattle
} from './battle.utils.js'
import { ARMY_THAT_WINS, aBonusObject, aHero, aScenario } from './builders.js'

const BANK_OFFER = 'You have found a Monk Bank.  Do you wish to attack the guards?'
const BANK_DESERTED =
  'You have found what was once a Monk Bank, but it has been deserted for some time.'

const LEVEL_ONE_MONKS = 3
const LEVEL_THREE_MONKS = 5

const ONE_ROCK = { width: 1, height: 1, blocked: [0], terrains: ['grass'] }

const bankDefinition = (creature) => ({
  name: 'Monk Bank',
  visits: 'oncePerGame',
  asksFirst: 'always',
  rolls: {
    level: {
      per: 'game',
      weighted: [
        { chance: 30, value: 1 },
        { chance: 30, value: 2 },
        { chance: 30, value: 3 },
        { chance: 10, value: 4 }
      ]
    },
    upgraded: {
      per: 'game',
      weighted: [
        { chance: 50, value: false },
        { chance: 50, value: true }
      ]
    }
  },
  bank: {
    creature,
    levels: [
      { count: LEVEL_ONE_MONKS, resources: { WOOD_PILE: 2, GOLD_PILE: 100 } },
      { count: 4, resources: { WOOD_PILE: 4, GOLD_PILE: 200 } },
      { count: LEVEL_THREE_MONKS, resources: { WOOD_PILE: 6, GOLD_PILE: 300 } },
      { count: 6, resources: { WOOD_PILE: 8, GOLD_PILE: 400 } }
    ]
  },
  messages: {
    offer: BANK_OFFER,
    gives: 'Having defeated the {guards}, you discover {loot}.',
    visited: BANK_DESERTED
  }
})

const TWO_PIKEMEN = { creature: 'PIKEMAN', count: 2 }

const creatureBankDefinition = (creature) => {
  const definition = bankDefinition(creature)
  const [, levelTwo, levelThree] = definition.bank.levels
  return {
    ...definition,
    bank: {
      creature,
      levels: [
        { count: LEVEL_ONE_MONKS, creatures: [TWO_PIKEMEN] },
        { ...levelTwo, resources: undefined, creatures: [{ creature: 'PIKEMAN', count: 1 }] },
        { ...levelThree, creatures: [TWO_PIKEMEN] },
        { count: 1, creatures: [{ creature: 'ANGEL', count: 2 }] }
      ]
    }
  }
}

const definitions = {
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  artifacts: readGameData('artifacts.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  battleObstacles: { ONE_ROCK },
  bonusObjects: {
    BANK: bankDefinition('MONK'),
    WIDE_BANK: bankDefinition('MEDUSA'),
    CREATURE_BANK: creatureBankDefinition('MONK'),
    PLAIN_CREATURE_BANK: creatureBankDefinition('DRAGON_FLY')
  }
}

const aBankHero = () =>
  aHero().withName('Sir Christian').withSecondarySkills([]).withArmy(ARMY_THAT_WINS)

const SECOND_HERO = () =>
  aBankHero()
    .withId('hero-2')
    .withName('Lord Haart')
    .withArmy([{ creature: 'MARKSMAN', count: 20 }])
    .at(3, 2)

const aBank = ({ type = 'BANK', level = 1, upgraded = false } = {}) =>
  aBonusObject().withType(type).withLevel(level).withUpgraded(upgraded).at(2, 1)

// The bank stands at (2, 1), the hero right below it.
function setupBankMap({
  hero = aBankHero(),
  bank = aBank(),
  otherHeroes = [],
  random = LOWEST_ROLLS,
  eventLog
} = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(5, 3)
      .withEntities(hero.at(2, 2), ...otherHeroes, bank)
      .withDefinitions(definitions)
      .build(),
    appConfig: { random, fadeOutMsByKind: { MONSTER: 0 } },
    eventLog
  })
}

async function walkTo(x, y) {
  confirmTileClickByDispatch(x, y)
  await flushMicrotasks()
}

const enterBank = () => walkTo(2, 1)

async function attackBank(user) {
  await enterBank()
  await answerMessage(user, 'Yes')
  await flushMicrotasks()
}

async function beatBank(user) {
  await attackBank(user)
  await winBattle(user)
  await flushMicrotasks()
}

const isHeroArmy = (stack) => /^(Marksmen|Angels?) /.test(stack)

const isGuard = (stack) =>
  !isHeroArmy(stack) && !stack.includes('back half') && !stack.startsWith('Dead ')

const atHex = ({ row, column }) => `${row},${column}`

// Rows and columns count from 1, as on the screen.
function guardHexes() {
  return readBattleStacks()
    .filter(({ stack }) => isGuard(stack))
    .map(atHex)
    .sort()
}

function guardStacks() {
  return readBattleStacks()
    .filter(({ stack }) => isGuard(stack))
    .map(({ stack }) => stack)
    .sort()
}

function heroStacksByHex() {
  return Object.fromEntries(
    readBattleStacks()
      .filter(({ stack }) => isHeroArmy(stack))
      .map((placed) => [atHex(placed), placed.stack])
  )
}

const GUARD_HEXES = ['1,15', '11,15', '11,2', '1,2', '6,15'].sort()
const WIDE_GUARD_HEXES = ['1,14', '11,14', '11,1', '1,1', '6,14'].sort()

const fiveOf = (stack) => Array(5).fill(stack)

// The Marksmen, faster than the Monks, shoot the top-right guards once; the hero then retreats.
async function shootOnceAndRetreat(user) {
  await attackBank(user)
  await clickBattleHex(user, 1, 15)
  await waitMs(5000)
  const survivors = guardStacks()
  await retreat(user)
  await closeBattleResults(user)
  await flushMicrotasks()
  return survivors
}

describe('creature banks', () => {
  test('visiting a bank asks whether to attack the guards', async () => {
    await setupBankMap()

    await enterBank()

    expect(readMessage()).toBe(BANK_OFFER)
  })

  test('saying no starts no battle and the bank stays', async () => {
    const { user } = await setupBankMap()

    await enterBank()
    await answerMessage(user, 'No')
    await flushMicrotasks()

    expect(queryBattleScreen()).toBeNull()
    expect(getBonusObjectEntity()).toBeTruthy()
  })

  test("saying yes starts the battle against five stacks of the bank's creature at the level's count", async () => {
    const { user } = await setupBankMap()

    await attackBank(user)

    expect(guardStacks()).toEqual(fiveOf(`Monks ${LEVEL_ONE_MONKS}`))
  })

  test('the guards stand in the corners and the middle of the right side', async () => {
    const { user } = await setupBankMap()

    await attackBank(user)

    expect(guardHexes()).toEqual(GUARD_HEXES)
  })

  test('double-wide guards stand one column further left', async () => {
    const { user } = await setupBankMap({ bank: aBank({ type: 'WIDE_BANK' }) })

    await attackBank(user)

    expect(guardHexes()).toEqual(WIDE_GUARD_HEXES)
  })

  test("the hero's stacks stand in the middle by army slot, an empty slot leaving its hex empty", async () => {
    const army = [
      { creature: 'ANGEL', count: 1 },
      null,
      { creature: 'ANGEL', count: 3 },
      { creature: 'ANGEL', count: 4 },
      null,
      null,
      { creature: 'ANGEL', count: 7 }
    ]
    const { user } = await setupBankMap({ hero: aBankHero().withArmy(army) })

    await attackBank(user)

    expect(heroStacksByHex()).toEqual({
      '4,6': 'Angel 1',
      '6,5': 'Angels 3',
      '6,8': 'Angels 4',
      '8,10': 'Angels 7'
    })
  })

  test('the battlefield has no obstacles', async () => {
    const { user } = await setupBankMap()

    await attackBank(user)

    expect(readBattleObstacles()).toEqual([])
  })

  test('a hero with a Ballista and an Ammo Cart has no war machines on the field', async () => {
    const { user } = await setupBankMap({
      hero: aBankHero().withArtifacts(['BALLISTA', 'AMMO_CART'])
    })

    await attackBank(user)

    expect(readBattleStacks().map(({ stack }) => stack)).not.toContain('Ballista 1')
    expect(readBattleStacks().map(({ stack }) => stack)).not.toContain('Ammo Cart 1')
  })

  test('a hero with Tactics gets no Tactics phase', async () => {
    const { user } = await setupBankMap({
      hero: aBankHero().withSecondarySkills([{ skill: 'TACTICS', level: 'EXPERT' }])
    })

    await attackBank(user)

    expect(queryTacticsPhaseMessage()).toBeNull()
  })

  test("the scenario's level sets the guards' count", async () => {
    const { user } = await setupBankMap({ bank: aBank({ level: 3 }) })

    await attackBank(user)

    expect(guardStacks()).toEqual(fiveOf(`Monks ${LEVEL_THREE_MONKS}`))
  })

  test('with the upgrade rolled, one stack is the upgraded creature', async () => {
    const { user } = await setupBankMap({ bank: aBank({ upgraded: true }) })

    await attackBank(user)

    expect(guardStacks()).toEqual([
      ...fiveOf(`Monks ${LEVEL_ONE_MONKS}`).slice(1),
      `Zealots ${LEVEL_ONE_MONKS}`
    ])
  })

  test('winning names the guards and the treasure, and the player gets the resources', async () => {
    const { user } = await setupBankMap()

    await beatBank(user)

    expect(readMessage()).toBe('Having defeated the Monks, you discover 2 Wood, 100 Gold.')
    await closeInteractionModal(user)
    expectResourceTotal('Wood', 2)
    expectResourceTotal('Gold', 100)
  })

  test("the level's treasure is the one found", async () => {
    const { user } = await setupBankMap({
      hero: aBankHero(),
      bank: aBank({ level: 3 })
    })

    await beatBank(user)

    expect(readMessage()).toBe('Having defeated the Monks, you discover 6 Wood, 300 Gold.')
  })

  test('the message names the guards by their strongest stack, the upgraded one', async () => {
    const { user } = await setupBankMap({
      hero: aBankHero(),
      bank: aBank({ upgraded: true })
    })

    await beatBank(user)

    expect(readMessage()).toBe('Having defeated the Zealots, you discover 2 Wood, 100 Gold.')
  })

  test('a beaten bank stays on the map, and visiting it again says it has been deserted', async () => {
    const { user } = await setupBankMap()
    await beatBank(user)
    await closeInteractionModal(user)

    await walkTo(2, 2)
    await enterBank()

    expect(getBonusObjectEntity()).toBeTruthy()
    expect(readMessage()).toBe(BANK_DESERTED)
    expect(screen.getByRole('button', { name: 'OK' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Yes' })).toBeNull()
  })

  test('after a retreat, the next visit asks again and fights only the surviving guards', async () => {
    const { user } = await setupBankMap({
      hero: SECOND_HERO().withId('hero-1').withName('Sir Christian'),
      otherHeroes: [SECOND_HERO()]
    })
    const survivors = await shootOnceAndRetreat(user)

    await enterBank()
    expect(readMessage()).toBe(BANK_OFFER)
    await answerMessage(user, 'Yes')
    await flushMicrotasks()

    expect(guardStacks()).toEqual(survivors)
  })

  test('after a reload, a looted bank is still deserted and the resources are still there', async () => {
    const session = {
      hero: aBankHero(),
      eventLog: createMemoryEventLog()
    }
    const { user } = await setupBankMap(session)
    await beatBank(user)
    await closeInteractionModal(user)
    await walkTo(2, 2)

    await setupBankMap(session)
    await enterBank()

    expect(readMessage()).toBe(BANK_DESERTED)
    expectResourceTotal('Gold', 100)
  })

  test('after a reload during the battle, the stacks are still in the bank layout', async () => {
    const session = { eventLog: createMemoryEventLog() }
    const { user } = await setupBankMap(session)
    await attackBank(user)

    await setupBankMap(session)
    await flushMicrotasks()

    expect(guardHexes()).toEqual(GUARD_HEXES)
    expect(heroStacksByHex()).toEqual({ '4,6': 'Angels 10' })
  })
})

const aCreatureBank = (options = {}) => aBank({ type: 'CREATURE_BANK', ...options })

const FULL_ARMY = Array(7).fill({ creature: 'ANGEL', count: 10 })

describe('creature banks: creatures as the treasure', () => {
  test('winning a bank whose treasure is creatures names the guards and the creatures found', async () => {
    const { user } = await setupBankMap({ bank: aCreatureBank() })

    await beatBank(user)

    expect(readMessage()).toBe('Having defeated the Monks, you discover 2 Pikemen.')
  })

  test('a single creature is named in the singular', async () => {
    const { user } = await setupBankMap({ bank: aCreatureBank({ level: 2 }) })

    await beatBank(user)

    expect(readMessage()).toBe('Having defeated the Monks, you discover 1 Pikeman.')
  })

  test('the creatures join the army in the first free slot', async () => {
    const { user } = await setupBankMap({ bank: aCreatureBank() })
    await beatBank(user)

    await closeInteractionModal(user)

    expect(readInfoBoxArmy()[1]).toBe('Pikemen 2')
  })

  test('the creatures join a stack of the same creature already in the army', async () => {
    const { user } = await setupBankMap({ bank: aCreatureBank({ level: 4 }) })
    await beatBank(user)

    await closeInteractionModal(user)

    expect(readInfoBoxArmy()[0]).toBe('Angels 12')
    expect(readInfoBoxArmy()[1]).toBe('')
  })

  test('the creatures that joined are shown under the message', async () => {
    const { user } = await setupBankMap({ bank: aCreatureBank() })

    await beatBank(user)

    expect(readMessageRewards()).toEqual(['2 Pikemen'])
  })

  test('a bank with both resources and creatures gives both, the resources named first', async () => {
    const { user } = await setupBankMap({ bank: aCreatureBank({ level: 3 }) })
    await beatBank(user)

    expect(readMessage()).toBe(
      'Having defeated the Monks, you discover 6 Wood, 300 Gold, 2 Pikemen.'
    )
    await closeInteractionModal(user)
    expectResourceTotal('Gold', 300)
    expect(readInfoBoxArmy()[1]).toBe('Pikemen 2')
  })

  test('with a full army and no stack of that creature, none join and the message is still shown', async () => {
    const { user } = await setupBankMap({
      hero: aBankHero().withArmy(FULL_ARMY),
      bank: aCreatureBank()
    })
    await beatBank(user)

    expect(readMessage()).toBe('Having defeated the Monks, you discover 2 Pikemen.')
    expect(readMessageRewards()).toEqual([])
    await closeInteractionModal(user)
    expect(readInfoBoxArmy().filter((stack) => stack.startsWith('Pikem'))).toEqual([])
  })

  test('a bank whose creature has no upgrade fights five plain stacks, even with the upgrade rolled', async () => {
    const { user } = await setupBankMap({
      bank: aBank({ type: 'PLAIN_CREATURE_BANK', upgraded: true })
    })

    await attackBank(user)

    expect(guardStacks()).toEqual(fiveOf(`Dragon Flies ${LEVEL_ONE_MONKS}`))
  })

  test('after a reload, the joined creatures are still in the army and the bank is deserted', async () => {
    const session = { bank: aCreatureBank(), eventLog: createMemoryEventLog() }
    const { user } = await setupBankMap(session)
    await beatBank(user)
    await closeInteractionModal(user)
    await walkTo(2, 2)

    await setupBankMap(session)
    await enterBank()

    expect(readMessage()).toBe(BANK_DESERTED)
    await closeInteractionModal(user)
    expect(readInfoBoxArmy()[1]).toBe('Pikemen 2')
  })
})
