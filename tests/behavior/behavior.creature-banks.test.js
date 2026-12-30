// @vitest-environment jsdom
import { screen, within } from '@testing-library/dom'
import { describe, expect, test } from 'vitest'
import {
  attackMonsterAt,
  clickTile,
  confirmTileClickByDispatch,
  expectHeroAt,
  expectNoPreview,
  getBonusObjectEntity,
  holdRightButtonOn,
  readInfoPopupLines
} from './adventure-map.utils.js'
import {
  answerMessage,
  closeInteractionModal,
  expectMovementPoints,
  expectResourceTotal,
  readInfoBoxArmy,
  readMessage,
  readMessagePictures,
  readMessageRewards,
  readMoraleAndLuck
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import { loadAppStyles } from './app-styles.js'
import {
  clickBattleHex,
  closeBattleResults,
  getBattleScreen,
  LOWEST_ROLLS,
  queryBattleScreen,
  queryTacticsPhaseMessage,
  readBattleObstacles,
  readBattleStacks,
  retreat,
  winBattle
} from './battle.utils.js'
import {
  ARMY_THAT_WINS,
  aBoat,
  aBonusObject,
  aHero,
  aMonster,
  anArtifactDefinition,
  aScenario
} from './builders.js'
import {
  clickHeroInHeroList,
  closeHeroScreen,
  getHeroScreen,
  holdRightButtonOnHeroScreenBox,
  readHeroScreenArtifacts,
  readHeroScreenBackpack
} from './hero-screen.utils.js'
import { GRASS, WATER } from './terrain-codes.js'
import { releaseRightButton } from './town-screen.utils.js'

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
  eventLog,
  gameDefinitions = definitions,
  terrain = GRASS
} = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(5, 3)
      .withTiles(new Array(5 * 3).fill(terrain))
      .withEntities(hero.at(2, 2), ...otherHeroes, bank)
      .withDefinitions(gameDefinitions)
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

const CRYPT_OFFER = 'You approach the crypt.  Do you want to search the graves?'
const CRYPT_FINDS = 'You search the graves and find something!'
const CRYPT_DESPOILED = 'You find nothing.  Such a despicable act reduces your morale.'
const CRYPT_MORALE = -1
const ANGELS_MORALE = 2

const MIXED_GUARDS = [
  { creature: 'MONK', count: 3 },
  { creature: 'ZEALOT', count: 2 },
  { creature: 'PIKEMAN', count: 4 },
  { creature: 'MONK', count: 1 },
  { creature: 'PIKEMAN', count: 5 }
]
const FOUR_MIXED_GUARDS = MIXED_GUARDS.slice(0, 4)
const WIDE_GUARDS = [
  { creature: 'MEDUSA', count: 1 },
  { creature: 'MEDUSA', count: 2 },
  { creature: 'MEDUSA', count: 3 },
  { creature: 'MEDUSA', count: 4 }
]

const LEVEL_ONE_GOLD = 500
const LEVEL_TWO_GOLD = 1000
const CRYPT_GOLD = 1500

const mixedBankDefinition = (levels) => {
  const { bank, ...definition } = bankDefinition('MONK')
  return { ...definition, bank: { levels } }
}

const cryptDefinition = () => ({
  ...mixedBankDefinition([
    { guards: FOUR_MIXED_GUARDS, resources: { GOLD_PILE: CRYPT_GOLD }, artifacts: ['TREASURE'] }
  ]),
  name: 'Crypt',
  rolls: {},
  rewards: [{ type: 'battleBonus', morale: CRYPT_MORALE, everyVisit: true }],
  messages: { offer: CRYPT_OFFER, gives: CRYPT_FINDS, visited: CRYPT_DESPOILED }
})

const artifactBankDefinitions = {
  ...definitions,
  artifacts: {
    BADGE: anArtifactDefinition().withName('Badge').withClass('TREASURE').build(),
    AXE: anArtifactDefinition().withName('Axe').withClass('MINOR').build(),
    FIRST_RELIC: anArtifactDefinition().withName('First Relic').withClass('RELIC').build(),
    SECOND_RELIC: anArtifactDefinition().withName('Second Relic').withClass('RELIC').build()
  },
  bonusObjects: {
    MIXED_BANK: mixedBankDefinition([
      { guards: MIXED_GUARDS, resources: { GOLD_PILE: 100 } },
      { guards: FOUR_MIXED_GUARDS, resources: { GOLD_PILE: 100 } }
    ]),
    WIDE_MIXED_BANK: mixedBankDefinition([{ guards: WIDE_GUARDS, resources: {} }]),
    ARTIFACT_BANK: mixedBankDefinition([
      {
        guards: FOUR_MIXED_GUARDS,
        resources: { GOLD_PILE: LEVEL_ONE_GOLD },
        artifacts: ['TREASURE', 'MINOR']
      },
      {
        guards: FOUR_MIXED_GUARDS,
        resources: { GOLD_PILE: LEVEL_TWO_GOLD },
        artifacts: ['RELIC', 'RELIC']
      }
    ]),
    CRYPT: cryptDefinition(),
    TOMB: { ...cryptDefinition(), name: 'Tomb' },
    WRECK: { ...cryptDefinition(), name: 'Wreck', standsBeside: true, visitedFromShore: true }
  }
}

const setupArtifactBankMap = (options) =>
  setupBankMap({ gameDefinitions: artifactBankDefinitions, ...options })

const aBankOf = (type, options = {}) => aBank({ type, ...options })

function guardsByHex() {
  return Object.fromEntries(
    readBattleStacks()
      .filter(({ stack }) => isGuard(stack))
      .map((placed) => [atHex(placed), placed.stack])
  )
}

async function readMorale(user) {
  await clickHeroInHeroList(user, 'Sir Christian')
  const [morale] = readMoraleAndLuck(getHeroScreen())
  await closeHeroScreen(user)
  return morale
}

async function readHeroArtifacts(user) {
  await clickHeroInHeroList(user, 'Sir Christian')
  const artifacts = [...Object.values(readHeroScreenArtifacts()), ...readHeroScreenBackpack()]
  await closeHeroScreen(user)
  return artifacts
}

async function readPopupOn(user, x, y) {
  await holdRightButtonOn(user, x, y)
  const lines = readInfoPopupLines()
  await releaseRightButton(user)
  return lines
}

const moraleText = (value) => `Morale ${value > 0 ? '+' : ''}${value}`

async function beatCryptAndStepOff(user) {
  await beatBank(user)
  await closeInteractionModal(user)
  await walkTo(2, 2)
}

async function beatSecondBankAndStepOff(user) {
  await walkTo(1, 1)
  await answerMessage(user, 'Yes')
  await flushMicrotasks()
  await winBattle(user)
  await flushMicrotasks()
  await closeInteractionModal(user)
  await walkTo(2, 2)
}

async function revisitCrypt(user) {
  await enterBank()
  await closeInteractionModal(user)
  await walkTo(2, 2)
}

describe('creature banks: artifacts as the treasure', () => {
  test("a level that lists its stacks fights them, in order on the bank's hexes", async () => {
    const { user } = await setupArtifactBankMap({ bank: aBankOf('MIXED_BANK') })

    await attackBank(user)

    expect(guardsByHex()).toEqual({
      '1,15': 'Monks 3',
      '11,15': 'Zealots 2',
      '11,2': 'Pikemen 4',
      '1,2': 'Monk 1',
      '6,15': 'Pikemen 5'
    })
  })

  test('a level with four stacks leaves the middle of the right side empty', async () => {
    const { user } = await setupArtifactBankMap({ bank: aBankOf('MIXED_BANK', { level: 2 }) })

    await attackBank(user)

    expect(guardHexes()).toEqual(GUARD_HEXES.filter((hex) => hex !== '6,15'))
  })

  test('a level that lists its stacks has no upgraded stack, even with the upgrade rolled', async () => {
    const { user } = await setupArtifactBankMap({
      bank: aBankOf('MIXED_BANK', { upgraded: true })
    })

    await attackBank(user)

    expect(guardStacks()).toEqual(
      ['Monks 3', 'Zealots 2', 'Pikemen 4', 'Monk 1', 'Pikemen 5'].sort()
    )
  })

  test('double-wide listed stacks stand one column further left', async () => {
    const { user } = await setupArtifactBankMap({ bank: aBankOf('WIDE_MIXED_BANK') })

    await attackBank(user)

    expect(guardHexes()).toEqual(WIDE_GUARD_HEXES.filter((hex) => hex !== '6,14'))
  })

  test("winning gives the level's gold and an artifact of each class, named after the gold", async () => {
    const { user } = await setupArtifactBankMap({ bank: aBankOf('ARTIFACT_BANK') })

    await beatBank(user)

    expect(readMessage()).toBe(
      `Having defeated the Zealots, you discover ${LEVEL_ONE_GOLD} Gold, Badge, Axe.`
    )
    await closeInteractionModal(user)
    expectResourceTotal('Gold', LEVEL_ONE_GOLD)
  })

  test('the artifacts found are shown under the message and the hero has them', async () => {
    const { user } = await setupArtifactBankMap({ bank: aBankOf('ARTIFACT_BANK') })
    await beatBank(user)

    expect(readMessagePictures()).toEqual(expect.arrayContaining(['Badge', 'Axe']))
    await closeInteractionModal(user)
    expect(await readHeroArtifacts(user)).toEqual(['Badge', 'Axe'])
  })

  test('one treasure never holds the same artifact twice', async () => {
    const { user } = await setupArtifactBankMap({ bank: aBankOf('ARTIFACT_BANK', { level: 2 }) })
    await beatBank(user)
    await closeInteractionModal(user)

    expect(await readHeroArtifacts(user)).toEqual(['First Relic', 'Second Relic'])
  })

  test('a hero with a full backpack gets the gold and no artifacts, and the bank is deserted', async () => {
    const { user } = await setupArtifactBankMap({
      hero: aBankHero().withArtifacts(new Array(65).fill('AXE')),
      bank: aBankOf('ARTIFACT_BANK')
    })
    await beatBank(user)

    expect(readMessagePictures()).not.toContain('Badge')
    await closeInteractionModal(user)
    expectResourceTotal('Gold', LEVEL_ONE_GOLD)
    await walkTo(2, 2)
    await enterBank()
    expect(readMessage()).toBe(BANK_DESERTED)
  })

  test('a win message that names nothing shows its text with the gold and artifact under it', async () => {
    const { user } = await setupArtifactBankMap({ bank: aBankOf('CRYPT') })

    await beatBank(user)

    expect(readMessage()).toBe(CRYPT_FINDS)
    expect(readMessagePictures()).toEqual(expect.arrayContaining(['Badge']))
  })

  test('the visit that loots the bank lowers no morale', async () => {
    const { user } = await setupArtifactBankMap({ bank: aBankOf('CRYPT') })

    await beatCryptAndStepOff(user)

    expect(await readMorale(user)).toBe(moraleText(ANGELS_MORALE))
  })

  test('visiting a beaten crypt again shows its message with no question and lowers morale', async () => {
    const { user } = await setupArtifactBankMap({ bank: aBankOf('CRYPT') })
    await beatCryptAndStepOff(user)

    await enterBank()

    expect(readMessage()).toBe(CRYPT_DESPOILED)
    expect(screen.queryByRole('button', { name: 'Yes' })).toBeNull()
    await closeInteractionModal(user)
    expect(await readMorale(user)).toBe(moraleText(ANGELS_MORALE + CRYPT_MORALE))
  })

  test("the morale popup has the crypt's line", async () => {
    const { user } = await setupArtifactBankMap({ bank: aBankOf('CRYPT') })
    await beatCryptAndStepOff(user)
    await revisitCrypt(user)

    await clickHeroInHeroList(user, 'Sir Christian')
    await holdRightButtonOnHeroScreenBox(user, 'Morale')

    expect(readInfoPopupLines()).toContain(`Crypt Visit ${CRYPT_MORALE}`)
  })

  test('visiting it a second time does not lower morale further', async () => {
    const { user } = await setupArtifactBankMap({ bank: aBankOf('CRYPT') })
    await beatCryptAndStepOff(user)
    await revisitCrypt(user)

    await revisitCrypt(user)

    expect(await readMorale(user)).toBe(moraleText(ANGELS_MORALE + CRYPT_MORALE))
  })

  test('visiting a second beaten crypt does not lower morale further', async () => {
    const { user } = await setupArtifactBankMap({
      bank: aBankOf('CRYPT'),
      otherHeroes: [aBankOf('CRYPT').withId('crypt-2').at(1, 1)]
    })
    await beatCryptAndStepOff(user)
    await beatSecondBankAndStepOff(user)
    await revisitCrypt(user)

    await walkTo(1, 1)
    await closeInteractionModal(user)

    expect(await readMorale(user)).toBe(moraleText(ANGELS_MORALE + CRYPT_MORALE))
  })

  test('the morale loss is gone after the next battle', async () => {
    const { user } = await setupArtifactBankMap({
      bank: aBankOf('CRYPT'),
      otherHeroes: [aMonster().withType('SKELETON').withCount(1).withStacks(1).at(4, 2)]
    })
    await beatCryptAndStepOff(user)
    await revisitCrypt(user)

    await attackMonsterAt(4, 2)
    await winBattle(user)

    expect(await readMorale(user)).toBe(moraleText(ANGELS_MORALE))
  })

  test('the right-click popup says whether the bank has been visited', async () => {
    const { user } = await setupArtifactBankMap({ bank: aBankOf('CRYPT') })
    expect(await readPopupOn(user, 2, 1)).toEqual(['Crypt', '(Not visited)'])

    await beatCryptAndStepOff(user)

    expect(await readPopupOn(user, 2, 1)).toEqual(['Crypt', '(Visited)'])
  })

  test('after a reload, the hero still has the artifacts and the bank is deserted', async () => {
    const session = { bank: aBankOf('ARTIFACT_BANK'), eventLog: createMemoryEventLog() }
    const { user } = await setupArtifactBankMap(session)
    await beatBank(user)
    await closeInteractionModal(user)
    await walkTo(2, 2)

    const { user: reloadedUser } = await setupArtifactBankMap(session)

    expect(await readHeroArtifacts(reloadedUser)).toEqual(['Badge', 'Axe'])
    await enterBank()
    expect(readMessage()).toBe(BANK_DESERTED)
  })
})

const DECK_COLOUR = 'oklch(0.55 0.08 62)'

const setupBankAtSea = ({ others = [], ...options } = {}) =>
  setupArtifactBankMap({
    terrain: WATER,
    otherHeroes: [aBoat().at(2, 2), ...others],
    ...options
  })

const BANK_HERO_MOVEMENT_POINTS = 2000
const GRASS_STEP = 100
const STEPS_ONTO_THE_BANK = 3

const setupBankOffTheShore = (type) =>
  setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withTerrain('gggw')
      .withEntities(aBankHero().at(0, 0), aBankOf(type).at(3, 0))
      .withDefinitions(artifactBankDefinitions)
      .build(),
    appConfig: { random: LOWEST_ROLLS }
  })

const visitBankOffTheShore = () => walkTo(3, 0)

const battlefieldColour = () =>
  window.getComputedStyle(within(getBattleScreen()).getByLabelText('Battlefield ground'))
    .backgroundColor

describe('creature banks on the water', () => {
  test("a hero in a boat fights a bank's guards on the ship's deck, in the bank's layout", async () => {
    await loadAppStyles()
    const { user } = await setupBankAtSea({ bank: aBankOf('MIXED_BANK') })

    await attackBank(user)

    expect(battlefieldColour()).toBe(DECK_COLOUR)
    expect(guardHexes()).toEqual(GUARD_HEXES)
  })

  test('a hero who beat a bank from the tile next to it gets its treasure and is still on that tile', async () => {
    const { user } = await setupBankAtSea({ bank: aBankOf('WRECK') })

    await beatBank(user)
    await closeInteractionModal(user)

    expectResourceTotal('Gold', CRYPT_GOLD)
    expect(await readHeroArtifacts(user)).toEqual(['Badge'])
    expectHeroAt(2, 2)
  })

  test('a hero whose morale one kind of beaten bank lowered loses another point at a beaten bank of a different kind', async () => {
    const { user } = await setupBankAtSea({
      bank: aBankOf('CRYPT'),
      others: [aBankOf('TOMB').withId('tomb').at(1, 1)]
    })
    await beatCryptAndStepOff(user)
    await beatSecondBankAndStepOff(user)
    await revisitCrypt(user)

    await walkTo(1, 1)
    await closeInteractionModal(user)

    expect(await readMorale(user)).toBe(moraleText(ANGELS_MORALE + 2 * CRYPT_MORALE))
  })

  test('a hero ashore walks to the shore next to a bank that can be visited from there and is asked, without leaving the land', async () => {
    await setupBankOffTheShore('WRECK')

    await visitBankOffTheShore()

    expect(readMessage()).toBe(CRYPT_OFFER)
    expectHeroAt(2, 0)
  })

  test("visiting it from the shore costs the step onto it and leaves the rest of the day's movement points", async () => {
    const { user } = await setupBankOffTheShore('WRECK')

    await visitBankOffTheShore()
    await answerMessage(user, 'No')

    expectMovementPoints(
      BANK_HERO_MOVEMENT_POINTS - STEPS_ONTO_THE_BANK * GRASS_STEP,
      BANK_HERO_MOVEMENT_POINTS
    )
  })

  test("a hero ashore who says yes fights on the ship's deck", async () => {
    await loadAppStyles()
    const { user } = await setupBankOffTheShore('WRECK')

    await visitBankOffTheShore()
    await answerMessage(user, 'Yes')
    await flushMicrotasks()

    expect(battlefieldColour()).toBe(DECK_COLOUR)
  })

  test('a hero ashore has no route to a bank that is only visited from a boat', async () => {
    const { user } = await setupBankOffTheShore('CRYPT')

    await clickTile(user, 3, 0)

    expectNoPreview()
  })
})
