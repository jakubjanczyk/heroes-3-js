// @vitest-environment jsdom
import { within } from '@testing-library/dom'
import { describe, expect, test } from 'vitest'

import {
  confirmTileClickByDispatch,
  expectHeroAt,
  getHeroEntity,
  getMineEntity,
  getTerrainTile,
  holdRightButtonOn,
  readInfoPopupLines,
  readOwnerFlags
} from './adventure-map.utils.js'
import {
  answerMessage,
  expectInteractionModalClosed,
  readCapturedMine,
  readMessage
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import { loadAppStyles } from './app-styles.js'
import {
  closeBattleResults,
  closeResultsAndWait,
  getBattleButton,
  getBattleScreen,
  LOWEST_ROLLS,
  moveActiveStackTo,
  queryBattleScreen,
  readBattleCasualties,
  readBattleStackNames,
  readBattleStacks,
  retreat,
  winBattle
} from './battle.utils.js'
import { ARMY_THAT_WINS, aHero, aMine, aScenario } from './builders.js'
import { endTurn, playWithAutoCombat, RIGGED_CREATURES } from './computer-attack.utils.js'
import { clickCreatureWindowButton } from './creature-window.utils.js'
import {
  clickGarrisonWindowHeroSlot,
  clickGarrisonWindowSlot,
  closeGarrisonWindow,
  queryGarrisonWindow,
  readGarrisonWindowCreatures,
  readGarrisonWindowHeroArmy,
  readGarrisonWindowTitle
} from './garrison-window.utils.js'
import { GRASS, SUBTERRANEAN } from './terrain-codes.js'

const GUARDS_QUESTION =
  'Unfortunately, it appears that the owner has left some guards.  Do you wish to fight them?'

const EMPTY_ARMY = ['', '', '', '', '', '', '']

const definitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  resources: readGameData('resources.json'),
  mines: readGameData('mines.json'),
  monsters: { ...readGameData('monsters.json'), ...RIGGED_CREATURES }
}

const MAP_WIDTH = 9
const MAP_HEIGHT = 4
const ENTRANCE = { x: 5, y: 2 }
const BELOW = { x: 5, y: 3 }
const BESIDE_THE_MINE = { x: 3, y: 1 }
const SUBTERRANEAN_TILE = { x: 8, y: 0 }
const GRASS_TILE = { x: 7, y: 0 }

const RED_FLAG = ['Red player flag']
const BLUE_FLAG = ['Blue player flag']

const stack = (creature, count) => ({ creature, count })

const PIKEMEN = [stack('PIKEMAN', 10)]
const SWORDSMEN = [stack('SWORDSMAN', 20)]
const ONE_ANGEL = [stack('ANGEL', 1)]

const aGuardedMine = (creatures = PIKEMEN) => aMine().withCreatures(creatures)

const aRedMine = (creatures = PIKEMEN) => aGuardedMine(creatures).ownedBy('red')

const aBlueMine = (creatures = PIKEMEN) => aGuardedMine(creatures).ownedBy('blue')

const tilesWithOneSubterranean = () => {
  const tiles = new Array(MAP_WIDTH * MAP_HEIGHT).fill(GRASS)
  tiles[SUBTERRANEAN_TILE.y * MAP_WIDTH + SUBTERRANEAN_TILE.x] = SUBTERRANEAN
  return tiles
}

const aVisitScenario = ({ mine = aRedMine(), army = ARMY_THAT_WINS, others = [] } = {}) =>
  aScenario()
    .withSize(MAP_WIDTH, MAP_HEIGHT)
    .withTiles(tilesWithOneSubterranean())
    .withEntities(
      aHero().withName('Valeska').withArmy(army).at(BELOW.x, BELOW.y),
      ...others,
      mine.at(ENTRANCE.x, ENTRANCE.y)
    )
    .withDefinitions(definitions)

const aBlueHero = (army) =>
  aHero()
    .withId('hero-2')
    .withName('Sir Mullich')
    .ownedBy('blue')
    .withPrimarySkills({ attack: 0, defense: 0, power: 1, knowledge: 1 })
    .withArmy(army)
    .at(BELOW.x, BELOW.y)

const aBlueTurnScenario = ({ mine, blueArmy = [stack('KNIGHT', 10)] }) =>
  aScenario()
    .withSize(MAP_WIDTH, MAP_HEIGHT)
    .withRockAround(0, 0)
    .withEntities(
      aHero().withArmy(ARMY_THAT_WINS).at(0, 0),
      aBlueHero(blueArmy),
      mine.at(ENTRANCE.x, ENTRANCE.y)
    )
    .withDefinitions(definitions)

async function setupApp(scenario = aVisitScenario(), { eventLog } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    eventLog,
    appConfig: { random: LOWEST_ROLLS, interactionModalTransitionMs: 0 }
  })
}

async function walkTo({ x, y }) {
  confirmTileClickByDispatch(x, y)
  await waitMs()
}

async function visitMine(options, appOptions) {
  const app = await setupApp(aVisitScenario(options), appOptions)
  await walkTo(ENTRANCE)
  return app
}

async function visitAgain() {
  await walkTo(BELOW)
  await walkTo(ENTRANCE)
}

async function fightGuards(user) {
  await answerMessage(user, 'Yes')
  await waitMs()
}

async function attackMine(options) {
  const app = await visitMine({ mine: aBlueMine(), ...options })
  await fightGuards(app.user)
  return app
}

async function beatGuards(options) {
  const app = await attackMine(options)
  await winBattle(app.user)
  await waitMs()
  return app
}

async function retreatAfterSwordsmenLoseTwo(user) {
  await moveActiveStackTo(user, 6, 9)
  await retreat(user)
  await closeBattleResults(user)
  await waitMs()
}

async function startBlueTurn(options) {
  const app = await setupApp(aBlueTurnScenario(options))
  await endTurn(app.user)
  return app
}

async function dismissMineStack(user, slot) {
  await clickGarrisonWindowSlot(user, slot)
  await clickGarrisonWindowSlot(user, slot)
  await clickCreatureWindowButton(user, 'Dismiss')
  await answerMessage(user, 'Yes')
}

async function readMinePopup(user) {
  await holdRightButtonOn(user, ENTRANCE.x - 1, ENTRANCE.y)
  return readInfoPopupLines()
}

const readMineFlags = () => readOwnerFlags(getMineEntity())

const backgroundOf = (element) => window.getComputedStyle(element).backgroundColor

const readBattleGround = () =>
  backgroundOf(within(getBattleScreen()).getByLabelText('Battlefield ground'))

const readGroundOf = ({ x, y }) => backgroundOf(getTerrainTile(x, y))

describe('mine guards behavior', () => {
  describe('leaving creatures', () => {
    test("a hero who visits their player's mine gets the Leave Guards window, with the mine's creatures and the hero's", async () => {
      await visitMine({ army: [stack('ARCHER', 5)] })

      expect(readGarrisonWindowTitle()).toBe('Leave Guards')
      expect(readGarrisonWindowCreatures()).toEqual(['Pikemen 10', '', '', '', '', '', ''])
      expect(readGarrisonWindowHeroArmy()).toEqual(['Archers 5', '', '', '', '', '', ''])
    })

    test('a hero who takes a mine gets no window until the next visit', async () => {
      await visitMine({ mine: aMine() })
      expect(readMineFlags()).toEqual(RED_FLAG)
      expect(queryGarrisonWindow()).toBeNull()

      await visitAgain()

      expect(readGarrisonWindowCreatures()).toEqual(EMPTY_ARMY)
    })

    test("a stack of the hero's moves into the mine", async () => {
      const { user } = await visitMine({
        mine: aRedMine([]),
        army: [stack('ARCHER', 5), stack('GRIFFIN', 2)]
      })

      await clickGarrisonWindowHeroSlot(user, 2)
      await clickGarrisonWindowSlot(user, 1)

      expect(readGarrisonWindowCreatures()).toEqual(['Griffins 2', '', '', '', '', '', ''])
      expect(readGarrisonWindowHeroArmy()).toEqual(['Archers 5', '', '', '', '', '', ''])
    })

    test('a stack in the mine moves back to the hero', async () => {
      const { user } = await visitMine({ army: [stack('ARCHER', 5)] })

      await clickGarrisonWindowSlot(user, 1)
      await clickGarrisonWindowHeroSlot(user, 2)

      expect(readGarrisonWindowCreatures()).toEqual(EMPTY_ARMY)
      expect(readGarrisonWindowHeroArmy()).toEqual(['Archers 5', 'Pikemen 10', '', '', '', '', ''])
    })

    test("the hero's last stack leaves one creature with the hero", async () => {
      const { user } = await visitMine({ mine: aRedMine([]), army: [stack('ARCHER', 5)] })

      await clickGarrisonWindowHeroSlot(user, 1)
      await clickGarrisonWindowSlot(user, 1)

      expect(readGarrisonWindowCreatures()[0]).toBe('Archers 4')
      expect(readGarrisonWindowHeroArmy()[0]).toBe('Archer 1')
    })

    test('a stack in the mine can be dismissed', async () => {
      const { user } = await visitMine()

      await dismissMineStack(user, 1)

      expect(readGarrisonWindowCreatures()).toEqual(EMPTY_ARMY)
    })
  })

  describe("an enemy's guarded mine", () => {
    test('a visiting hero is asked whether to fight the guards the owner left', async () => {
      await visitMine({ mine: aBlueMine() })

      expect(readMessage()).toBe(GUARDS_QUESTION)
    })

    test('No leaves the mine with its owner, and starts no battle', async () => {
      const { user } = await visitMine({ mine: aBlueMine() })

      await answerMessage(user, 'No')
      await waitMs()

      expect(queryBattleScreen()).toBeNull()
      expect(readMineFlags()).toEqual(BLUE_FLAG)
    })

    test('Yes starts a battle against each stack left there', async () => {
      await attackMine({
        mine: aBlueMine([stack('PIKEMAN', 10), null, stack('ARCHER', 4)])
      })

      expect(readBattleStackNames()).toHaveLength(3)
      expect(readBattleStackNames()).toContain('Pikemen 10')
      expect(readBattleStackNames()).toContain('Archers 4')
    })

    test("the guards don't accept surrender", async () => {
      await attackMine()

      const surrender = getBattleButton('Surrender')
      expect(surrender.disabled).toBe(true)
      expect(surrender.title).toBe('There is no hero to surrender to')
    })

    test.each([
      'GOLD_MINE',
      'CRYSTAL_CAVERN',
      'ABANDONED_MINE'
    ])("a %s's battle is on subterranean ground, though it stands on grass", async (type) => {
      await loadAppStyles()

      await attackMine({ mine: aBlueMine().withType(type) })

      expect(readBattleGround()).toBe(readGroundOf(SUBTERRANEAN_TILE))
    })

    test("a Sawmill's battle is on the ground it stands on", async () => {
      await loadAppStyles()

      await attackMine({ mine: aBlueMine().withType('SAWMILL') })

      expect(readBattleGround()).toBe(readGroundOf(GRASS_TILE))
    })
  })

  describe('after the battle', () => {
    test('winning flags the mine for the player', async () => {
      await beatGuards()

      expect(readMineFlags()).toEqual(RED_FLAG)
      expect(readCapturedMine().name).toBe('Gold Mine')
    })

    test('winning opens no window, and the next visit shows the mine empty', async () => {
      await beatGuards()
      expect(queryGarrisonWindow()).toBeNull()
      expectInteractionModalClosed()

      await visitAgain()

      expect(readGarrisonWindowCreatures()).toEqual(EMPTY_ARMY)
    })

    test('after a retreat the mine keeps its owner, and the next hero fights only the survivors', async () => {
      const { user } = await attackMine({
        mine: aBlueMine(SWORDSMEN),
        army: ONE_ANGEL,
        others: [
          aHero().withId('hero-3').withArmy(ARMY_THAT_WINS).at(BESIDE_THE_MINE.x, BESIDE_THE_MINE.y)
        ]
      })
      await retreatAfterSwordsmenLoseTwo(user)
      expect(readMineFlags()).toEqual(BLUE_FLAG)

      await walkTo(ENTRANCE)
      await fightGuards(user)

      expect(readBattleStackNames()).toEqual(['Angels 10', 'Swordsmen 18'])
    })
  })

  describe('the computer', () => {
    test("blue's hero attacks the player's guarded mine it is stronger than, and the player moves the guards", async () => {
      const { user } = await startBlueTurn({ mine: aRedMine([stack('PAPER_TIGER', 1)]) })
      expect(readBattleStackNames()).toEqual(['Knights 10', 'Paper Tiger 1'])

      await moveActiveStackTo(user, 6, 11)

      expect(readBattleStacks()).toContainEqual({ stack: 'Paper Tiger 1', row: 6, column: 11 })
    })

    test("blue's hero leaves alone a guarded mine it isn't stronger than by more than a tenth", async () => {
      await startBlueTurn({
        mine: aRedMine([stack('WEAKLING', 10)]),
        blueArmy: [stack('KNIGHT', 11)]
      })

      expect(queryBattleScreen()).toBeNull()
      expectHeroAt(BELOW.x, BELOW.y, 'hero-2')
      expect(readMineFlags()).toEqual(RED_FLAG)
    })

    test("the guards win: the mine still flies the player's flag, with the creatures that survived", async () => {
      const { user } = await startBlueTurn({
        mine: aRedMine([stack('GLASS_TIGER', 5)]),
        blueArmy: [stack('STINGER', 10)]
      })
      await playWithAutoCombat(user)
      expect(readBattleCasualties('Defender')).toEqual(['Glass Tiger 1'])

      await closeResultsAndWait(user)

      expect(getHeroEntity('hero-2')).toBeNull()
      expect(readMineFlags()).toEqual(RED_FLAG)
      expect(await readMinePopup(user)).toContain('Guarded by 4 Glass Tigers')
    })

    test("the guards lose: the mine flies blue's flag", async () => {
      const { user } = await startBlueTurn({ mine: aRedMine([stack('WEAKLING', 1)]) })
      await playWithAutoCombat(user)

      await closeResultsAndWait(user)

      expect(readMineFlags()).toEqual(BLUE_FLAG)
      expect(queryGarrisonWindow()).toBeNull()
    })

    test("a blue hero who beats the guards of tan's mine stands in blue's own mine, and opens no window", async () => {
      await startBlueTurn({ mine: aGuardedMine([stack('WEAKLING', 1)]).ownedBy('tan') })

      expectHeroAt(ENTRANCE.x, ENTRANCE.y, 'hero-2')
      expect(readMineFlags()).toEqual(BLUE_FLAG)
      expect(queryGarrisonWindow()).toBeNull()
    })
  })

  describe('the popup', () => {
    test("the player's own mine says what guards it, with exact numbers", async () => {
      const { user } = await setupApp(
        aVisitScenario({ mine: aRedMine([stack('PIKEMAN', 20), null, stack('ARCHER', 1)]) })
      )

      expect(await readMinePopup(user)).toEqual([
        'Gold Mine',
        '(Red)',
        'Guarded by 20 Pikemen, 1 Archer'
      ])
    })

    test("another player's mine says it with size words", async () => {
      const { user } = await setupApp(
        aVisitScenario({ mine: aBlueMine([stack('PIKEMAN', 12), stack('ARCHER', 1)]) })
      )

      expect(await readMinePopup(user)).toEqual([
        'Gold Mine',
        '(Blue)',
        'Guarded by a pack of Pikemen, a few Archers'
      ])
    })

    test('a mine with no creatures says nothing about guards', async () => {
      const { user } = await setupApp(aVisitScenario({ mine: aRedMine([]) }))

      expect(await readMinePopup(user)).toEqual(['Gold Mine', '(Red)'])
    })
  })

  test('after a reload the creatures left in the mine are still there, with no window open', async () => {
    const eventLog = createMemoryEventLog()
    const options = { mine: aRedMine([]), army: [stack('ARCHER', 5), stack('GRIFFIN', 2)] }
    const { user } = await visitMine(options, { eventLog })
    await clickGarrisonWindowHeroSlot(user, 2)
    await clickGarrisonWindowSlot(user, 1)
    await closeGarrisonWindow(user)

    await setupApp(aVisitScenario(options), { eventLog })
    await waitMs()
    expect(queryGarrisonWindow()).toBeNull()
    await visitAgain()

    expect(readGarrisonWindowCreatures()).toEqual(['Griffins 2', '', '', '', '', '', ''])
  })
})
