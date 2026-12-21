// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import {
  confirmTileClickByDispatch,
  holdRightButtonOn,
  readInfoPopupLines
} from './adventure-map.utils.js'
import {
  answerMessage,
  endTurns,
  expectInteractionModalClosed,
  expectResourceTotal,
  readMessage,
  readMessageButtons,
  readMessageTitle
} from './adventure-panels.utils.js'
import { createMemoryEventLog, flushMicrotasks, setupMovementBehaviorApp } from './app.utils.js'
import { aCreatureDefinition, aHero, aRefugeeCamp, aScenario } from './builders.js'
import {
  clickRecruitMax,
  dragRecruitSlider,
  queryRecruitWindow,
  readAvailable,
  readCostPerTroop,
  readRecruitCreatures,
  recruit
} from './recruit-window.utils.js'

const GOLD = 10000
const PIKEMAN_PRICE = 60
const PIKEMAN_GROWTH = 14
const ARCHER_PRICE = 100
const ARCHER_GROWTH = 9

const FIRST_CREATURE = 0
const LAST_CREATURE = 0.99
const BALLISTA_IF_WAR_MACHINES_WERE_DRAWN = 0.5

const DESERTED = 'The camp is deserted.  Perhaps you should try next week.'

const gameDefinitions = {
  resources: { GOLD_PILE: { name: 'Gold' } },
  monsters: {
    PIKEMAN: aCreatureDefinition()
      .withName('Pikeman')
      .withNamePlural('Pikemen')
      .withTier(1)
      .withGrowth(PIKEMAN_GROWTH)
      .withCost({ GOLD_PILE: PIKEMAN_PRICE })
      .build(),
    BALLISTA: aCreatureDefinition()
      .withName('Ballista')
      .withNamePlural('Ballistas')
      .withAbilities(['warMachine'])
      .withCost({ GOLD_PILE: 2500 })
      .build(),
    ARCHER: aCreatureDefinition()
      .withName('Archer')
      .withNamePlural('Archers')
      .withTier(2)
      .withGrowth(ARCHER_GROWTH)
      .withCost({ GOLD_PILE: ARCHER_PRICE })
      .build()
  },
  refugeeCamps: { REFUGEE_CAMP: { name: 'Refugee Camp', footprint: [{ x: -1, y: 0 }] } }
}

const ENTRANCE = { x: 3, y: 2 }
const BELOW_THE_ENTRANCE = { x: 3, y: 3 }

const aCampScenario = () =>
  aScenario()
    .withSize(6, 5)
    .withEntities(
      aHero().at(BELOW_THE_ENTRANCE.x, BELOW_THE_ENTRANCE.y),
      aRefugeeCamp().at(ENTRANCE.x, ENTRANCE.y)
    )
    .withDefinitions(gameDefinitions)
    .withStartingResources({ GOLD_PILE: GOLD })
    .build()

async function setupApp({ draws = LAST_CREATURE, eventLog } = {}) {
  let draw = draws
  const app = await setupMovementBehaviorApp({
    loadGameOptions: aCampScenario(),
    appConfig: { interactionModalTransitionMs: 0, random: () => draw },
    eventLog
  })
  return {
    ...app,
    drawFromNowOn(nextDraw) {
      draw = nextDraw
    }
  }
}

async function walkTo({ x, y }) {
  confirmTileClickByDispatch(x, y)
  await flushMicrotasks()
}

async function visitTheCamp(options) {
  const app = await setupApp(options)
  await walkTo(ENTRANCE)
  return app
}

async function openTheRecruitWindow(options) {
  const app = await visitTheCamp(options)
  await answerMessage(app.user, 'Yes')
  return app
}

async function enterAgain() {
  await walkTo(BELOW_THE_ENTRANCE)
  await walkTo(ENTRANCE)
}

async function enterNextWeek(user) {
  await walkTo(BELOW_THE_ENTRANCE)
  await endTurns(user, 7)
  await walkTo(ENTRANCE)
}

async function recruitEveryone(user) {
  await clickRecruitMax(user)
  await recruit(user)
}

async function readCampPopup(user) {
  await holdRightButtonOn(user, ENTRANCE.x, ENTRANCE.y)
  return readInfoPopupLines()
}

describe('refugee camp behavior', () => {
  describe('visiting', () => {
    test("stepping onto the entrance asks whether to recruit this week's creature, with no title", async () => {
      await visitTheCamp()

      expect(readMessage()).toBe('Would you like to recruit Archers?')
      expect(readMessageTitle()).toBeNull()
    })

    test('No closes the question and opens no window', async () => {
      const { user } = await visitTheCamp()

      await answerMessage(user, 'No')

      expectInteractionModalClosed()
      expect(queryRecruitWindow()).toBeNull()
    })

    test("Yes opens the recruit window with a week's growth of the creature at its town price", async () => {
      await openTheRecruitWindow()

      expect(readRecruitCreatures()).toEqual(['Archers'])
      expect(readAvailable()).toBe(ARCHER_GROWTH)
      expect(readCostPerTroop()).toEqual([`${ARCHER_PRICE} Gold`])
    })

    test('a level 1 creature is paid for, not free', async () => {
      const { user } = await openTheRecruitWindow({ draws: FIRST_CREATURE })

      dragRecruitSlider(2)
      await recruit(user)

      expectResourceTotal('Gold', GOLD - 2 * PIKEMAN_PRICE)
    })
  })

  describe('entering again in the same week', () => {
    test('offers what is left', async () => {
      const { user } = await openTheRecruitWindow()
      dragRecruitSlider(3)
      await recruit(user)

      await enterAgain()
      await answerMessage(user, 'Yes')

      expect(readAvailable()).toBe(ARCHER_GROWTH - 3)
    })

    test('after hiring them all says the camp is deserted, with no question', async () => {
      const { user } = await openTheRecruitWindow()
      await recruitEveryone(user)

      await enterAgain()

      expect(readMessage()).toBe(DESERTED)
      expect(readMessageButtons()).toEqual(['OK'])
    })
  })

  describe("the week's creature", () => {
    test('stays the same on a second visit in the same week', async () => {
      const { user, drawFromNowOn } = await visitTheCamp()
      await answerMessage(user, 'No')

      drawFromNowOn(FIRST_CREATURE)
      await enterAgain()

      expect(readMessage()).toBe('Would you like to recruit Archers?')
    })

    test('a new week brings another creature with its own full growth, whatever was left', async () => {
      const { user, drawFromNowOn } = await openTheRecruitWindow()
      dragRecruitSlider(3)
      await recruit(user)

      drawFromNowOn(FIRST_CREATURE)
      await enterNextWeek(user)
      await answerMessage(user, 'Yes')

      expect(readRecruitCreatures()).toEqual(['Pikemen'])
      expect(readAvailable()).toBe(PIKEMAN_GROWTH)
    })

    test('a camp emptied last week has creatures again in the new week', async () => {
      const { user } = await openTheRecruitWindow()
      await recruitEveryone(user)

      await enterNextWeek(user)

      expect(readMessage()).toBe('Would you like to recruit Archers?')
    })

    test('war machines are never offered', async () => {
      await visitTheCamp({ draws: BALLISTA_IF_WAR_MACHINES_WERE_DRAWN })

      expect(readMessage()).toBe('Would you like to recruit Archers?')
    })

    test('after a reload, the creature and the number left are the same', async () => {
      const eventLog = createMemoryEventLog()
      const { user } = await openTheRecruitWindow({ eventLog })
      dragRecruitSlider(3)
      await recruit(user)

      const reloaded = await setupApp({ draws: FIRST_CREATURE, eventLog })
      await enterAgain()
      await answerMessage(reloaded.user, 'Yes')

      expect(readRecruitCreatures()).toEqual(['Archers'])
      expect(readAvailable()).toBe(ARCHER_GROWTH - 3)
    })
  })

  describe('right-click popup', () => {
    test('before a visit, shows only the name', async () => {
      const { user } = await setupApp()

      expect(await readCampPopup(user)).toEqual(['Refugee Camp'])
    })

    test("after a visit, also shows this week's creature and how many are left", async () => {
      const { user } = await openTheRecruitWindow()
      dragRecruitSlider(3)
      await recruit(user)
      await walkTo(BELOW_THE_ENTRANCE)

      expect(await readCampPopup(user)).toEqual(['Refugee Camp', '6 Archers'])
    })

    test('in a new week, shows only the name again until the next visit', async () => {
      const { user } = await visitTheCamp()
      await answerMessage(user, 'No')
      await walkTo(BELOW_THE_ENTRANCE)

      await endTurns(user, 7)

      expect(await readCampPopup(user)).toEqual(['Refugee Camp'])
    })
  })
})
