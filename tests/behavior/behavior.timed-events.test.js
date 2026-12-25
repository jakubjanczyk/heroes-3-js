// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  clickEndTurn,
  closeInteractionModal,
  endTurns,
  expectInteractionModalClosed,
  expectResourceTotal,
  readMessage,
  readMessagePictures,
  readMessageTitle
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  setupMovementBehaviorApp
} from './app.utils.js'
import { aHero, aScenario, aTown } from './builders.js'
import { openThievesGuildOf, readThievesGuildRanking } from './town-screen.utils.js'

const GIFT = 'The King sends you a gift.'
const THIEVES = 'Thieves have been at your stores.'
const NEWS = 'A stranger was seen on the road.'
const STARTING_GOLD = 500
const STARTING_WOOD = 5
const FIRST_DAY_OF_WEEK_TWO = 8
const COMPUTER_STARTING_WOOD_AND_ORE = 20
const BEYOND_A_DAYS_WALK = 58

const aTimedEvent = ({ day = 2, every, players, message = NEWS, resources } = {}) => ({
  day,
  message,
  ...(every ? { every } : {}),
  ...(players ? { players } : {}),
  ...(resources ? { resources } : {})
})
const aGift = ({ gold = 1000, ...event } = {}) =>
  aTimedEvent({ message: GIFT, resources: { GOLD_PILE: gold }, ...event })
const aGiftOfWood = ({ wood, ...event }) =>
  aTimedEvent({ message: GIFT, resources: { WOOD_PILE: wood }, ...event })
const aTheft = ({ day = 2, wood }) =>
  aTimedEvent({ day, message: THIEVES, resources: { WOOD_PILE: -wood } })

const aGame = (...timedEvents) =>
  aScenario()
    .withDefinitions({ resources: readGameData('resources.json') })
    .withStartingResources({ GOLD_PILE: STARTING_GOLD, WOOD_PILE: STARTING_WOOD })
    .withTimedEvents(timedEvents)

const aGameAgainstBlue = (...timedEvents) =>
  aGame(...timedEvents)
    .withSize(60, 13)
    .withEntities(
      aHero().withId('red-hero').ownedBy('red').at(1, 12),
      aHero().withId('blue-hero').ownedBy('blue').at(BEYOND_A_DAYS_WALK, 12),
      aTownWithTavern('Whitemoon').at(4, 3),
      aTownWithTavern('Blackburn').at(12, 3)
    )
    .withDefinitions({
      resources: readGameData('resources.json'),
      towns: readGameData('towns.json'),
      buildings: readGameData('buildings.json'),
      tavern: readGameData('tavern.json')
    })

const aTownWithTavern = (name) =>
  aTown().withId(name).named(name).ownedByPlayer().withBuildings(['TAVERN'])

async function setupApp(scenario, { eventLog } = {}) {
  const app = await setupMovementBehaviorApp({ loadGameOptions: scenario.build(), eventLog })
  await flushMicrotasks()
  return app
}

async function endTurn(user) {
  await clickEndTurn(user)
  await flushMicrotasks()
}

async function closeMessage(user) {
  await closeInteractionModal(user)
  await flushMicrotasks()
}

describe('timed events behavior', () => {
  describe('a timed event', () => {
    test('shows its message, with its resources pictured, at the start of its day', async () => {
      const { user } = await setupApp(
        aGame(aTimedEvent({ day: 3, message: GIFT, resources: { GOLD_PILE: 1000, WOOD_PILE: -5 } }))
      )
      await endTurn(user)
      expectInteractionModalClosed()

      await endTurn(user)

      expect(readMessage()).toBe(GIFT)
      expect(readMessagePictures()).toEqual(['1000 Gold', '-5 Wood'])
    })

    test("adds its resources to the player's", async () => {
      const { user } = await setupApp(aGame(aGift({ gold: 1000 })))

      await endTurn(user)

      expectResourceTotal('Gold', STARTING_GOLD + 1000)
    })

    test('takes resources from the player', async () => {
      const { user } = await setupApp(aGame(aTheft({ wood: 2 })))

      await endTurn(user)

      expectResourceTotal('Wood', STARTING_WOOD - 2)
    })

    test('leaves the player with none of a resource when it takes more than they have', async () => {
      const { user } = await setupApp(aGame(aTheft({ wood: STARTING_WOOD + 1 })))

      await endTurn(user)

      expectResourceTotal('Wood', 0)
    })

    test('shows only its message when it has no resources', async () => {
      const { user } = await setupApp(aGame(aTimedEvent({ message: NEWS })))

      await endTurn(user)

      expect(readMessage()).toBe(NEWS)
      expect(readMessagePictures()).toEqual([])
    })

    test('on day 1 happens as the game starts', async () => {
      await setupApp(aGame(aGift({ day: 1, gold: 1000 })))

      expect(readMessage()).toBe(GIFT)
      expectResourceTotal('Gold', STARTING_GOLD + 1000)
    })

    test('does not happen again when it has no repeat', async () => {
      const { user } = await setupApp(aGame(aGift({ gold: 1000 })))
      await endTurn(user)
      await closeMessage(user)

      await endTurn(user)

      expectInteractionModalClosed()
      expectResourceTotal('Gold', STARTING_GOLD + 1000)
    })

    test('happens again every so many days when it repeats, and not on the days between', async () => {
      const { user } = await setupApp(aGame(aGift({ day: 2, every: 2, gold: 1000 })))
      await endTurn(user)
      await closeMessage(user)

      await endTurn(user)
      expectInteractionModalClosed()
      expectResourceTotal('Gold', STARTING_GOLD + 1000)

      await endTurn(user)
      expect(readMessage()).toBe(GIFT)
      expectResourceTotal('Gold', STARTING_GOLD + 2000)
    })
  })

  describe('who an event is for', () => {
    test('happens for the player when the player is among those it names', async () => {
      const { user } = await setupApp(
        aGameAgainstBlue(aGiftOfWood({ wood: 5, players: ['blue', 'red'] }))
      )

      await endTurn(user)

      expect(readMessage()).toBe(GIFT)
      expectResourceTotal('Wood', STARTING_WOOD + 5)
    })

    test('does nothing for the player when it is for another player', async () => {
      const { user } = await setupApp(aGameAgainstBlue(aGiftOfWood({ wood: 5, players: ['blue'] })))

      await endTurn(user)

      expectInteractionModalClosed()
      expectResourceTotal('Wood', STARTING_WOOD)
    })

    test('gives a computer player it names its resources', async () => {
      const { user } = await setupApp(
        aGameAgainstBlue(aGiftOfWood({ wood: 5, players: ['blue'] })).withStartingResources({
          WOOD_PILE: COMPUTER_STARTING_WOOD_AND_ORE + 1
        })
      )

      await endTurn(user)
      await openThievesGuildOf(user, 'Whitemoon')

      expect(readThievesGuildRanking('Wood & Ore')).toEqual({ '1st': ['blue'], '2nd': ['red'] })
    })

    test('gives a computer player its resources too when it names no players', async () => {
      const { user } = await setupApp(
        aGameAgainstBlue(aGiftOfWood({ wood: 5 })).withStartingResources({
          WOOD_PILE: COMPUTER_STARTING_WOOD_AND_ORE - 1
        })
      )

      await endTurn(user)
      await closeMessage(user)
      await openThievesGuildOf(user, 'Whitemoon')

      expect(readThievesGuildRanking('Wood & Ore')).toEqual({ '1st': ['blue'], '2nd': ['red'] })
    })
  })

  describe('several events', () => {
    test("on the same day show one message after the other, in the scenario's order", async () => {
      const { user } = await setupApp(aGame(aTheft({ wood: 2 }), aGift()))

      await endTurn(user)

      expect(readMessage()).toBe(THIEVES)
      await closeMessage(user)
      expect(readMessage()).toBe(GIFT)
    })

    test("come after the new week's message", async () => {
      const { user } = await setupApp(aGame(aGift({ day: FIRST_DAY_OF_WEEK_TWO })))

      await endTurns(user, FIRST_DAY_OF_WEEK_TWO - 2)
      await endTurn(user)

      expect(readMessageTitle()).toBe('New week')
      await closeMessage(user)
      expect(readMessage()).toBe(GIFT)
    })
  })

  describe('winning', () => {
    test('the player wins when an event brings the resources the scenario asks for', async () => {
      const { user } = await setupApp(
        aGame(aGift({ gold: 1000 })).withVictoryCondition({
          type: 'gatherResource',
          resource: 'GOLD_PILE',
          amount: STARTING_GOLD + 1000,
          standardVictory: true,
          computerCanWin: false
        })
      )

      await endTurn(user)
      await closeMessage(user)

      expect(readMessage()).toBe(
        'Congratulations! You have collected over 1500 Gold in your treasury. Victory is yours!'
      )
    })
  })

  describe('after a reload', () => {
    test('the player still has the resources, and the message is not shown again', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aGame(aGift({ gold: 1000 }))
      const { user } = await setupApp(scenario, { eventLog })
      await endTurn(user)

      await setupApp(scenario, { eventLog })

      expectResourceTotal('Gold', STARTING_GOLD + 1000)
      expectInteractionModalClosed()
    })

    test("day 1's event does not happen a second time", async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aGame(aGift({ day: 1, gold: 1000 }))
      await setupApp(scenario, { eventLog })

      await setupApp(scenario, { eventLog })

      expectResourceTotal('Gold', STARTING_GOLD + 1000)
      expectInteractionModalClosed()
    })

    test('an event of a later day still happens', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aGame(aGift({ day: 3, gold: 1000 }))
      const { user } = await setupApp(scenario, { eventLog })
      await endTurn(user)

      const reloaded = await setupApp(scenario, { eventLog })
      await endTurn(reloaded.user)

      expect(readMessage()).toBe(GIFT)
      expectResourceTotal('Gold', STARTING_GOLD + 1000)
    })
  })
})
