// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  answerMessage,
  clickInfoBoxArmySlot,
  holdRightButtonOnInfoBoxArmySlot,
  readInfoBoxArmy,
  readInfoBoxSelectedSlot,
  readMessage
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  pressKey,
  readGameData,
  setupMovementBehaviorApp
} from './app.utils.js'
import { aCreatureDefinition, aHero, aScenario, aTown } from './builders.js'
import {
  clickCreatureWindowButton,
  queryCreatureWindow,
  readCreatureWindowButtons,
  readCreatureWindowTitle,
  releaseRightButton
} from './creature-window.utils.js'
import { clickHeroExchangeSlot, meetHeroAt, readHeroExchangeArmy } from './hero-exchange.utils.js'
import {
  clickHeroInHeroList,
  clickHeroScreenArmySlot,
  getHeroScreen,
  hoverHeroScreenArmySlot,
  readHeroScreenArmy,
  readHeroScreenSelectedSlot,
  readHeroScreenStatusBar
} from './hero-screen.utils.js'
import {
  clickGarrisonSlot,
  clickVisitingHeroSlot,
  enterTownAt,
  readGarrison,
  readVisitingHeroArmy
} from './town-screen.utils.js'

const HERO_NAME = 'Sir Christian'
const OTHER_HERO_NAME = 'Valeska'
const EMPTY = ''
const DISMISS_QUESTION = 'Are you sure you want to dismiss this army?'

const CREATURES = {
  SPEARMAN: aCreatureDefinition().withName('Spearman').withNamePlural('Spearmen').build(),
  SLINGER: aCreatureDefinition().withName('Slinger').withNamePlural('Slingers').build()
}

const gameDefinitions = {
  hero: { ...readGameData('hero.json'), name: HERO_NAME },
  heroClasses: readGameData('hero-classes.json'),
  monsters: CREATURES,
  resources: readGameData('resources.json'),
  towns: readGameData('towns.json'),
  buildings: readGameData('buildings.json')
}

const stack = (creature, count) => ({ creature, count })
const TWO_STACKS = [stack('SPEARMAN', 10), stack('SLINGER', 5)]

const aButtonsScenario = ({ army = TWO_STACKS, garrison = [] } = {}) =>
  aScenario()
    .withSize(8, 7)
    .withEntities(
      aHero().at(4, 5).withArmy(army),
      aTown().named('Whitemoon').ownedByPlayer().at(4, 3).withGarrison(garrison)
    )
    .withDefinitions(gameDefinitions)

const aMeetingScenario = () =>
  aScenario()
    .withSize(10, 3)
    .withEntities(
      aHero().withName(HERO_NAME).withArmy(TWO_STACKS).at(0, 0),
      aHero()
        .withId('hero-2')
        .withName(OTHER_HERO_NAME)
        .withArmy([stack('SLINGER', 4)])
        .at(5, 0)
    )
    .withDefinitions(gameDefinitions)

async function setupApp(scenario = aButtonsScenario(), options = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { interactionModalTransitionMs: 0 },
    ...options
  })
}

async function startOnHeroScreen(scenario, options) {
  const app = await setupApp(scenario, options)
  await clickHeroInHeroList(app.user, HERO_NAME)
  getHeroScreen()
  return app
}

async function openHeroScreenWindow(user, slot) {
  await clickHeroScreenArmySlot(user, slot)
  await clickHeroScreenArmySlot(user, slot)
}

describe('creature window buttons behavior', () => {
  describe('opening the window', () => {
    test('a click on the framed stack opens its window with Dismiss and OK', async () => {
      const { user } = await startOnHeroScreen()

      await openHeroScreenWindow(user, 2)

      expect(readCreatureWindowTitle()).toBe('Slinger')
      expect(readCreatureWindowButtons()).toEqual(['Dismiss', 'OK'])
    })

    test('opening the window takes the frame off the stack', async () => {
      const { user } = await startOnHeroScreen()

      await openHeroScreenWindow(user, 2)

      expect(readHeroScreenSelectedSlot()).toBeNull()
    })

    test('hovering the framed stack says it views the creature', async () => {
      const { user } = await startOnHeroScreen()
      await clickHeroScreenArmySlot(user, 1)

      await hoverHeroScreenArmySlot(user, 1)

      expect(readHeroScreenStatusBar()).toBe('View Spearman')
    })

    test('OK closes the window and leaves the army as it was', async () => {
      const { user } = await startOnHeroScreen()
      await openHeroScreenWindow(user, 1)

      await clickCreatureWindowButton(user, 'OK')

      expect(queryCreatureWindow()).toBeNull()
      expect(readHeroScreenArmy()).toEqual([
        'Spearmen 10',
        'Slingers 5',
        EMPTY,
        EMPTY,
        EMPTY,
        EMPTY,
        EMPTY
      ])
    })

    test('Escape closes the window', async () => {
      const { user } = await startOnHeroScreen()
      await openHeroScreenWindow(user, 1)

      await pressKey(user, '{Escape}')

      expect(queryCreatureWindow()).toBeNull()
    })

    test('the window opens from the info box', async () => {
      const { user } = await setupApp()
      await clickInfoBoxArmySlot(user, 2)

      await clickInfoBoxArmySlot(user, 2)

      expect(readCreatureWindowTitle()).toBe('Slinger')
      expect(readInfoBoxSelectedSlot()).toBeNull()
    })

    test("the window opens from a town's garrison", async () => {
      const { user } = await setupApp(aButtonsScenario({ garrison: [stack('SLINGER', 3)] }))
      await enterTownAt(4, 3)
      await clickGarrisonSlot(user, 1)

      await clickGarrisonSlot(user, 1)

      expect(readCreatureWindowTitle()).toBe('Slinger')
    })

    test("the window opens from the visiting hero's army", async () => {
      const { user } = await setupApp()
      await enterTownAt(4, 3)
      await clickVisitingHeroSlot(user, 1)

      await clickVisitingHeroSlot(user, 1)

      expect(readCreatureWindowTitle()).toBe('Spearman')
    })

    test('the window opens when two heroes meet', async () => {
      const { user } = await setupApp(aMeetingScenario())
      await meetHeroAt(user, 5, 0)
      await clickHeroExchangeSlot(user, HERO_NAME, 2)

      await clickHeroExchangeSlot(user, HERO_NAME, 2)

      expect(readCreatureWindowTitle()).toBe('Slinger')
    })

    test('a right-click window has no buttons and goes when the button is released', async () => {
      const { user } = await setupApp()
      await holdRightButtonOnInfoBoxArmySlot(user, 1)

      expect(readCreatureWindowButtons()).toEqual([])
      await releaseRightButton(user)
      expect(queryCreatureWindow()).toBeNull()
    })
  })

  describe('dismissing a stack', () => {
    test('Dismiss asks first', async () => {
      const { user } = await startOnHeroScreen()
      await openHeroScreenWindow(user, 2)

      await clickCreatureWindowButton(user, 'Dismiss')

      expect(readMessage()).toBe(DISMISS_QUESTION)
    })

    test('answering No keeps the stack and the window', async () => {
      const { user } = await startOnHeroScreen()
      await openHeroScreenWindow(user, 2)
      await clickCreatureWindowButton(user, 'Dismiss')

      await answerMessage(user, 'No')

      expect(readCreatureWindowTitle()).toBe('Slinger')
      expect(readHeroScreenArmy()[1]).toBe('Slingers 5')
    })

    test('answering Yes takes the stack away and closes the window', async () => {
      const { user } = await startOnHeroScreen()
      await openHeroScreenWindow(user, 2)
      await clickCreatureWindowButton(user, 'Dismiss')

      await answerMessage(user, 'Yes')

      expect(queryCreatureWindow()).toBeNull()
      expect(readHeroScreenArmy()).toEqual([
        'Spearmen 10',
        EMPTY,
        EMPTY,
        EMPTY,
        EMPTY,
        EMPTY,
        EMPTY
      ])
    })

    test('a dismissed stack is still gone after a reload', async () => {
      const session = { eventLog: createMemoryEventLog() }
      const { user } = await startOnHeroScreen(aButtonsScenario(), session)
      await openHeroScreenWindow(user, 2)
      await clickCreatureWindowButton(user, 'Dismiss')
      await answerMessage(user, 'Yes')

      await startOnHeroScreen(aButtonsScenario(), session)

      expect(readHeroScreenArmy()[1]).toBe(EMPTY)
    })

    test("a hero's only stack can't be dismissed", async () => {
      const { user } = await startOnHeroScreen(aButtonsScenario({ army: [stack('SPEARMAN', 10)] }))

      await openHeroScreenWindow(user, 1)

      expect(readCreatureWindowButtons()).toEqual(['OK'])
    })

    test("a town garrison's only stack can be dismissed", async () => {
      const { user } = await setupApp(aButtonsScenario({ garrison: [stack('SLINGER', 3)] }))
      await enterTownAt(4, 3)
      await clickGarrisonSlot(user, 1)
      await clickGarrisonSlot(user, 1)
      await clickCreatureWindowButton(user, 'Dismiss')

      await answerMessage(user, 'Yes')

      expect(readGarrison()).toEqual([EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY])
    })

    test("a visiting hero's stack can be dismissed from the town screen", async () => {
      const { user } = await setupApp()
      await enterTownAt(4, 3)
      await clickVisitingHeroSlot(user, 1)
      await clickVisitingHeroSlot(user, 1)
      await clickCreatureWindowButton(user, 'Dismiss')

      await answerMessage(user, 'Yes')

      expect(readVisitingHeroArmy()[0]).toBe(EMPTY)
    })

    test('a stack can be dismissed from the info box', async () => {
      const { user } = await setupApp()
      await clickInfoBoxArmySlot(user, 1)
      await clickInfoBoxArmySlot(user, 1)
      await clickCreatureWindowButton(user, 'Dismiss')

      await answerMessage(user, 'Yes')

      expect(readInfoBoxArmy()[0]).toBe(EMPTY)
    })

    test('a stack can be dismissed when two heroes meet', async () => {
      const { user } = await setupApp(aMeetingScenario())
      await meetHeroAt(user, 5, 0)
      await clickHeroExchangeSlot(user, HERO_NAME, 2)
      await clickHeroExchangeSlot(user, HERO_NAME, 2)
      await clickCreatureWindowButton(user, 'Dismiss')

      await answerMessage(user, 'Yes')

      expect(readHeroExchangeArmy(HERO_NAME)[1]).toBe(EMPTY)
    })
  })
})
