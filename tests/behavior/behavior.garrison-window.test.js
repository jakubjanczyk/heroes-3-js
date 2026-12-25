// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { confirmTileClickByDispatch, expectHeroAt } from './adventure-map.utils.js'
import { answerMessage, getHeroInfoBox, readArmySlots } from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import { LOWEST_ROLLS, winBattle } from './battle.utils.js'
import { ARMY_THAT_WINS, aGarrison, aHero, aScenario } from './builders.js'
import {
  clickCreatureWindowButton,
  readCreatureWindowButtons,
  readCreatureWindowTitle
} from './creature-window.utils.js'
import {
  clickGarrisonWindowHeroSlot,
  clickGarrisonWindowSlot,
  clickGarrisonWindowSplit,
  closeGarrisonWindow,
  hoverGarrisonWindowHeroSlot,
  hoverGarrisonWindowSlot,
  queryGarrisonWindow,
  readGarrisonWindowCreatures,
  readGarrisonWindowHeroArmy,
  readGarrisonWindowRowPictures,
  readGarrisonWindowStatus,
  shiftClickGarrisonWindowHeroSlot,
  shiftClickGarrisonWindowSlot
} from './garrison-window.utils.js'
import {
  confirmSplit,
  querySplitWindow,
  readSplitCounts,
  typeSplitCount
} from './split-window.utils.js'

const EMPTY_ARMY = ['', '', '', '', '', '', '']

const definitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  monsters: readGameData('monsters.json'),
  garrisons: {
    GARRISON: {
      name: 'Garrison',
      footprint: [
        { x: -1, y: 0 },
        { x: 1, y: 0 }
      ]
    }
  }
}

const ENTRANCE = { x: 1, y: 2 }
const BELOW = { x: 1, y: 3 }
const BEYOND = { x: 1, y: 0 }
const HERO_START = { x: 1, y: 4 }

const pikemen = (count) => ({ creature: 'PIKEMAN', count })
const archers = (count) => ({ creature: 'ARCHER', count })
const griffins = (count) => ({ creature: 'GRIFFIN', count })

const aGarrisonScenario = ({
  garrison = aGarrison(),
  creatures = [pikemen(10)],
  army = [archers(5), griffins(2)],
  owner = 'red'
} = {}) =>
  aScenario()
    .withSize(3, 5)
    .withEntities(
      aHero().withName('Valeska').withArmy(army).at(HERO_START.x, HERO_START.y),
      garrison.withCreatures(creatures).ownedBy(owner).at(ENTRANCE.x, ENTRANCE.y)
    )
    .withDefinitions(definitions)

const aScenarioWhereCreaturesStay = (options) =>
  aGarrisonScenario({ garrison: aGarrison().whoseCreaturesStay(), ...options })

async function setupApp(scenario = aGarrisonScenario(), { eventLog } = {}) {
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

async function visitGarrison(scenario, options) {
  const app = await setupApp(scenario, options)
  await walkTo(ENTRANCE)
  return app
}

async function dismissGarrisonStack(user, slot) {
  await clickGarrisonWindowSlot(user, slot)
  await clickGarrisonWindowSlot(user, slot)
  await clickCreatureWindowButton(user, 'Dismiss')
  await answerMessage(user, 'Yes')
}

describe('garrison window behavior', () => {
  describe('opening', () => {
    test("a hero who ends a walk on their own garrison gets the Garrison window, with the garrison's creatures and the hero's", async () => {
      await visitGarrison()

      expect(readGarrisonWindowCreatures()).toEqual(['Pikemen 10', '', '', '', '', '', ''])
      expect(readGarrisonWindowHeroArmy()).toEqual(['Archers 5', 'Griffins 2', '', '', '', '', ''])
    })

    test("the window shows the garrison owner's flag and the hero's portrait", async () => {
      await visitGarrison()

      expect(readGarrisonWindowRowPictures()).toEqual(['Red player flag', 'Valeska portrait'])
    })

    test('a hero who takes an empty garrison by stopping on it gets the window', async () => {
      await visitGarrison(aGarrisonScenario({ creatures: [], owner: null }))

      expect(readGarrisonWindowCreatures()).toEqual(EMPTY_ARMY)
      expect(readGarrisonWindowRowPictures()[0]).toBe('Red player flag')
    })

    test('a hero who only walks through their garrison gets no window', async () => {
      await setupApp()

      await walkTo(BEYOND)

      expectHeroAt(BEYOND.x, BEYOND.y)
      expect(queryGarrisonWindow()).toBeNull()
    })

    test("winning a garrison's battle opens its window, empty, with the hero beside it", async () => {
      const { user } = await visitGarrison(aGarrisonScenario({ army: ARMY_THAT_WINS, owner: null }))

      await winBattle(user)
      await waitMs()

      expect(readGarrisonWindowCreatures()).toEqual(EMPTY_ARMY)
      expectHeroAt(BELOW.x, BELOW.y)
    })

    test('OK closes the window, and the hero can walk on', async () => {
      const { user } = await visitGarrison()

      await closeGarrisonWindow(user)

      expect(queryGarrisonWindow()).toBeNull()
      await walkTo(BEYOND)
      expectHeroAt(BEYOND.x, BEYOND.y)
    })
  })

  describe('moving creatures', () => {
    test("a stack of the hero's moves into an empty garrison slot", async () => {
      const { user } = await visitGarrison()

      await clickGarrisonWindowHeroSlot(user, 2)
      await clickGarrisonWindowSlot(user, 3)

      expect(readGarrisonWindowCreatures()).toEqual([
        'Pikemen 10',
        '',
        'Griffins 2',
        '',
        '',
        '',
        ''
      ])
      expect(readGarrisonWindowHeroArmy()).toEqual(['Archers 5', '', '', '', '', '', ''])
    })

    test("a garrison stack moves into an empty slot of the hero's", async () => {
      const { user } = await visitGarrison()

      await clickGarrisonWindowSlot(user, 1)
      await clickGarrisonWindowHeroSlot(user, 3)

      expect(readGarrisonWindowCreatures()).toEqual(EMPTY_ARMY)
      expect(readGarrisonWindowHeroArmy()).toEqual([
        'Archers 5',
        'Griffins 2',
        'Pikemen 10',
        '',
        '',
        '',
        ''
      ])
    })

    test("the hero's last stack leaves one creature with the hero", async () => {
      const { user } = await visitGarrison(aGarrisonScenario({ army: [archers(5)] }))

      await clickGarrisonWindowHeroSlot(user, 1)
      await clickGarrisonWindowSlot(user, 2)

      expect(readGarrisonWindowCreatures()[1]).toBe('Archers 4')
      expect(readGarrisonWindowHeroArmy()[0]).toBe('Archer 1')
    })

    test("the hero's last stack onto the same creature opens the split window, and OK shares them out as chosen", async () => {
      const { user } = await visitGarrison(aGarrisonScenario({ army: [pikemen(5)] }))

      await clickGarrisonWindowHeroSlot(user, 1)
      await clickGarrisonWindowSlot(user, 1)
      expect(readSplitCounts()).toEqual([5, 10])
      await typeSplitCount(user, 'right', 12)
      await confirmSplit(user)

      expect(readGarrisonWindowCreatures()[0]).toBe('Pikemen 12')
      expect(readGarrisonWindowHeroArmy()[0]).toBe('Pikemen 3')
    })

    test('hovering a stack offers to move it', async () => {
      const { user } = await visitGarrison()

      await hoverGarrisonWindowSlot(user, 1)

      expect(readGarrisonWindowStatus()).toBe('Move Pikeman')
    })

    test('clicking the selected stack again opens its creature window', async () => {
      const { user } = await visitGarrison()

      await clickGarrisonWindowSlot(user, 1)
      await clickGarrisonWindowSlot(user, 1)

      expect(readCreatureWindowTitle()).toBe('Pikeman')
    })
  })

  describe('splitting and dismissing', () => {
    test('the Split button and then an empty slot opens the split window, and OK splits the stack', async () => {
      const { user } = await visitGarrison()

      await clickGarrisonWindowSlot(user, 1)
      await clickGarrisonWindowSplit(user)
      await clickGarrisonWindowSlot(user, 2)
      expect(readSplitCounts()).toEqual([10, 0])
      await typeSplitCount(user, 'right', 4)
      await confirmSplit(user)

      expect(readGarrisonWindowCreatures()).toEqual(['Pikemen 6', 'Pikemen 4', '', '', '', '', ''])
    })

    test('shift-clicking a slot opens the split window', async () => {
      const { user } = await visitGarrison()

      await clickGarrisonWindowSlot(user, 1)
      await shiftClickGarrisonWindowSlot(user, 2)

      expect(readSplitCounts()).toEqual([10, 0])
    })

    test('dismissing a garrison stack removes it, even the last one', async () => {
      const { user } = await visitGarrison()

      await dismissGarrisonStack(user, 1)

      expect(readGarrisonWindowCreatures()).toEqual(EMPTY_ARMY)
    })

    test("the hero's last stack can't be dismissed", async () => {
      const { user } = await visitGarrison(aGarrisonScenario({ army: [archers(5)] }))

      await clickGarrisonWindowHeroSlot(user, 1)
      await clickGarrisonWindowHeroSlot(user, 1)

      expect(readCreatureWindowButtons()).toEqual(['OK'])
    })
  })

  describe('a garrison whose creatures stay', () => {
    test('shows no flag beside its creatures', async () => {
      await visitGarrison(aScenarioWhereCreaturesStay())

      expect(readGarrisonWindowRowPictures()).toEqual([null, 'Valeska portrait'])
    })

    test("a hero's stack can be left in an empty slot", async () => {
      const { user } = await visitGarrison(aScenarioWhereCreaturesStay())

      await clickGarrisonWindowHeroSlot(user, 2)
      await clickGarrisonWindowSlot(user, 2)

      expect(readGarrisonWindowCreatures()).toEqual([
        'Pikemen 10',
        'Griffins 2',
        '',
        '',
        '',
        '',
        ''
      ])
      expect(readGarrisonWindowHeroArmy()).toEqual(['Archers 5', '', '', '', '', '', ''])
    })

    test("a stack just left there can't be taken back", async () => {
      const { user } = await visitGarrison(aScenarioWhereCreaturesStay())
      await clickGarrisonWindowHeroSlot(user, 2)
      await clickGarrisonWindowSlot(user, 2)

      await clickGarrisonWindowSlot(user, 2)
      await clickGarrisonWindowHeroSlot(user, 2)

      expect(readGarrisonWindowCreatures()[1]).toBe('Griffins 2')
      expect(readGarrisonWindowHeroArmy()).toEqual(['Archers 5', '', '', '', '', '', ''])
    })

    test.each([
      { onto: 'an empty slot', heroSlot: 3 },
      { onto: 'the same creature', heroSlot: 2 },
      { onto: 'another creature', heroSlot: 1 }
    ])("a garrison stack doesn't move to the hero onto $onto", async ({ heroSlot }) => {
      const { user } = await visitGarrison(
        aScenarioWhereCreaturesStay({ army: [archers(5), pikemen(3)] })
      )

      await clickGarrisonWindowSlot(user, 1)
      await clickGarrisonWindowHeroSlot(user, heroSlot)

      expect(readGarrisonWindowCreatures()).toEqual(['Pikemen 10', '', '', '', '', '', ''])
      expect(readGarrisonWindowHeroArmy()).toEqual(['Archers 5', 'Pikemen 3', '', '', '', '', ''])
    })

    test("a hero's stack doesn't swap with another creature in the garrison", async () => {
      const { user } = await visitGarrison(aScenarioWhereCreaturesStay())

      await clickGarrisonWindowHeroSlot(user, 1)
      await clickGarrisonWindowSlot(user, 1)

      expect(readGarrisonWindowCreatures()).toEqual(['Pikemen 10', '', '', '', '', '', ''])
      expect(readGarrisonWindowHeroArmy()).toEqual(['Archers 5', 'Griffins 2', '', '', '', '', ''])
    })

    test("splitting a hero's stack onto the same creature can't leave the garrison fewer than it had", async () => {
      const { user } = await visitGarrison(
        aScenarioWhereCreaturesStay({ army: [pikemen(5), archers(5)] })
      )

      await clickGarrisonWindowHeroSlot(user, 1)
      await shiftClickGarrisonWindowSlot(user, 1)
      await typeSplitCount(user, 'right', 8)

      expect(readSplitCounts()).toEqual([5, 10])
    })

    test("shift-clicking a hero's slot with a garrison stack selected opens no split window", async () => {
      const { user } = await visitGarrison(aScenarioWhereCreaturesStay())

      await clickGarrisonWindowSlot(user, 1)
      await shiftClickGarrisonWindowHeroSlot(user, 3)

      expect(querySplitWindow()).toBeNull()
    })

    test('two garrison stacks can swap places', async () => {
      const { user } = await visitGarrison(
        aScenarioWhereCreaturesStay({ creatures: [pikemen(10), archers(4)] })
      )

      await clickGarrisonWindowSlot(user, 1)
      await clickGarrisonWindowSlot(user, 2)

      expect(readGarrisonWindowCreatures()).toEqual(['Archers 4', 'Pikemen 10', '', '', '', '', ''])
    })

    test('a garrison stack can be split onto an empty garrison slot', async () => {
      const { user } = await visitGarrison(aScenarioWhereCreaturesStay())

      await clickGarrisonWindowSlot(user, 1)
      await shiftClickGarrisonWindowSlot(user, 2)
      await typeSplitCount(user, 'right', 4)
      await confirmSplit(user)

      expect(readGarrisonWindowCreatures()).toEqual(['Pikemen 6', 'Pikemen 4', '', '', '', '', ''])
    })

    test("a garrison stack's creature window has no Dismiss", async () => {
      const { user } = await visitGarrison(aScenarioWhereCreaturesStay())

      await clickGarrisonWindowSlot(user, 1)
      await clickGarrisonWindowSlot(user, 1)

      expect(readCreatureWindowButtons()).toEqual(['OK'])
    })

    test("hovering a garrison stack says it can't be removed", async () => {
      const { user } = await visitGarrison(aScenarioWhereCreaturesStay())

      await hoverGarrisonWindowSlot(user, 1)

      expect(readGarrisonWindowStatus()).toBe('Pikeman (cannot remove)')
    })

    test("hovering a hero's slot with a garrison stack selected says it can't be removed", async () => {
      const { user } = await visitGarrison(aScenarioWhereCreaturesStay())

      await clickGarrisonWindowSlot(user, 1)
      await hoverGarrisonWindowHeroSlot(user, 3)

      expect(readGarrisonWindowStatus()).toBe('Pikeman (cannot remove)')
    })

    test("hovering another creature in the garrison with a hero's stack selected says it can't be removed", async () => {
      const { user } = await visitGarrison(aScenarioWhereCreaturesStay())

      await clickGarrisonWindowHeroSlot(user, 1)
      await hoverGarrisonWindowSlot(user, 1)

      expect(readGarrisonWindowStatus()).toBe('Pikeman (cannot remove)')
    })

    test("creatures left in one the hero has won can't be taken back", async () => {
      const { user } = await visitGarrison(
        aScenarioWhereCreaturesStay({ army: ARMY_THAT_WINS, owner: null })
      )
      await winBattle(user)
      await waitMs()
      await clickGarrisonWindowHeroSlot(user, 1)
      await clickGarrisonWindowSlot(user, 1)

      await clickGarrisonWindowSlot(user, 1)
      await clickGarrisonWindowHeroSlot(user, 2)

      expect(readGarrisonWindowCreatures()).toEqual(['Angels 9', '', '', '', '', '', ''])
      expect(readGarrisonWindowHeroArmy()).toEqual(['Angel 1', '', '', '', '', '', ''])
    })
  })

  describe('afterwards', () => {
    test("the hero's info box shows the army left after closing the window", async () => {
      const { user } = await visitGarrison()
      await clickGarrisonWindowHeroSlot(user, 2)
      await clickGarrisonWindowSlot(user, 3)

      await closeGarrisonWindow(user)

      expect(readArmySlots(getHeroInfoBox())).toEqual(['Archers 5', '', '', '', '', '', ''])
    })

    test('after a reload both armies are as they were left, with no window open', async () => {
      const eventLog = createMemoryEventLog()
      const { user } = await visitGarrison(aGarrisonScenario(), { eventLog })
      await clickGarrisonWindowHeroSlot(user, 2)
      await clickGarrisonWindowSlot(user, 3)

      await setupApp(aGarrisonScenario(), { eventLog })

      expect(queryGarrisonWindow()).toBeNull()
      await walkTo(BELOW)
      await walkTo(ENTRANCE)
      expect(readGarrisonWindowCreatures()).toEqual([
        'Pikemen 10',
        '',
        'Griffins 2',
        '',
        '',
        '',
        ''
      ])
      expect(readGarrisonWindowHeroArmy()).toEqual(['Archers 5', '', '', '', '', '', ''])
    })
  })
})
