// @vitest-environment jsdom
import { screen } from '@testing-library/dom'
import { describe, expect, test } from 'vitest'

import { holdRightButtonOn } from './adventure-map.utils.js'
import {
  clickEndTurn,
  closeInteractionModal,
  expectInteractionModalClosed,
  expectMovementPoints,
  expectResourceTotal,
  getTownInTownList,
  readMessage,
  readMessagePictures,
  readTownBox
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  setupMovementBehaviorApp
} from './app.utils.js'
import { aHero, aScenario, aSpellDefinition, aTimedEvent, aTown } from './builders.js'
import {
  clickSpellBookControl,
  openSpellBookFromMap,
  readSpellBookSpellNames
} from './spell-book.utils.js'
import {
  buildInTown,
  enterTownAt,
  leaveTown,
  openFortWindow,
  readFortCard,
  readTownPicture
} from './town-screen.utils.js'

const NEWS = 'The townsfolk have been hard at work.'
const MAP_NEWS = 'A comet was seen in the sky.'
const STARTING_GOLD = 500
const VILLAGE_HALL_INCOME = 500
const GOLD_ON_DAY_2 = STARTING_GOLD + VILLAGE_HALL_INCOME
const PIKEMEN_IN_FIRST_WEEK = 14
const FULL_MOVEMENT = 1500

const WHITEMOON = { x: 4, y: 3 }
const KIRKWALL = { x: 12, y: 3 }

const gameDefinitions = {
  hero: { name: 'Sir Christian' },
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  towns: readGameData('towns.json'),
  buildings: readGameData('buildings.json'),
  spells: {
    BLESS: aSpellDefinition()
      .withName('Bless')
      .withLevel(1)
      .describedAs('Bless description.')
      .inMageGuildOf('CASTLE', 10)
      .build()
  }
}

const aTownEvent = (event = {}) => aTimedEvent({ message: NEWS, ...event })

const aNeutralWhitemoon = (...timedEvents) =>
  aTown()
    .withId('whitemoon')
    .named('Whitemoon')
    .withTimedEvents(timedEvents)
    .at(WHITEMOON.x, WHITEMOON.y)

const aWhitemoon = (...timedEvents) => aNeutralWhitemoon(...timedEvents).ownedByPlayer()

const aBlueKirkwall = (...timedEvents) =>
  aTown()
    .withId('kirkwall')
    .named('Kirkwall')
    .ownedBy('blue')
    .withTimedEvents(timedEvents)
    .at(KIRKWALL.x, KIRKWALL.y)

const aGame = (...towns) =>
  aScenario()
    .withSize(16, 7)
    .withEntities(aHero().withSpellBook(true).withSecondarySkills([]).at(4, 5), ...towns)
    .withDefinitions(gameDefinitions)
    .withStartingResources({ GOLD_PILE: STARTING_GOLD })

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

async function endTurnAndCloseMessage(user) {
  await endTurn(user)
  await closeMessage(user)
}

async function openWhitemoon(user) {
  await user.dblClick(getTownInTownList('Whitemoon'))
}

async function visitWhitemoon(user) {
  await enterTownAt(WHITEMOON.x, WHITEMOON.y)
  await leaveTown(user)
}

async function readForHire(user, creaturePlural) {
  await openWhitemoon(user)
  await openFortWindow(user)
  return readFortCard(creaturePlural).available
}

async function readCombatSpells(user) {
  await openSpellBookFromMap(user)
  await clickSpellBookControl(user, 'Combat spells')
  return readSpellBookSpellNames()
}

describe('town events behavior', () => {
  describe('a town event', () => {
    test('shows its message at the start of its day, with its resources, buildings and creatures pictured', async () => {
      const event = aTownEvent({
        day: 3,
        resources: { WOOD_PILE: 5 },
        buildings: ['BLACKSMITH'],
        creatures: { PIKEMAN: 10 }
      })
      const { user } = await setupApp(aGame(aWhitemoon(event).withBuildings(['GUARDHOUSE'])))
      await endTurn(user)
      expectInteractionModalClosed()

      await endTurn(user)

      expect(readMessage()).toBe(NEWS)
      expect(readMessagePictures()).toEqual(['5 Wood', 'Blacksmith', '10 Pikemen'])
    })

    test("adds its resources to the owner's", async () => {
      const { user } = await setupApp(
        aGame(aWhitemoon(aTownEvent({ resources: { GOLD_PILE: 1000 } })))
      )

      await endTurn(user)

      expectResourceTotal('Gold', GOLD_ON_DAY_2 + 1000)
    })

    test('puts up its building without its cost or its requirements', async () => {
      const { user } = await setupApp(aGame(aWhitemoon(aTownEvent({ buildings: ['BARRACKS'] }))))

      await endTurnAndCloseMessage(user)
      await openWhitemoon(user)

      expect(readTownPicture()).toEqual(['Barracks', 'Village Hall'])
      expectResourceTotal('Gold', GOLD_ON_DAY_2)
    })

    test('leaves the town its own build of the day', async () => {
      const { user } = await setupApp(
        aGame(aWhitemoon(aTownEvent({ buildings: ['BLACKSMITH'] }))).withStartingResources({
          GOLD_PILE: 5000,
          WOOD_PILE: 5
        })
      )

      await endTurnAndCloseMessage(user)
      await openWhitemoon(user)
      await buildInTown(user, 'Tavern')

      expect(readTownPicture()).toEqual(['Blacksmith', 'Tavern', 'Village Hall'])
    })

    test('adds its creatures to those for hire', async () => {
      const { user } = await setupApp(
        aGame(
          aWhitemoon(aTownEvent({ creatures: { PIKEMAN: 10 } })).withBuildings([
            'FORT',
            'GUARDHOUSE'
          ])
        )
      )

      await endTurnAndCloseMessage(user)

      expect(await readForHire(user, 'Pikemen')).toBe(`Available: ${PIKEMEN_IN_FIRST_WEEK + 10}`)
    })

    test("adds its creatures on top of the first week's of a dwelling it puts up", async () => {
      const event = aTownEvent({ buildings: ['GUARDHOUSE'], creatures: { PIKEMAN: 10 } })
      const { user } = await setupApp(aGame(aWhitemoon(event).withBuildings(['FORT'])))

      await endTurnAndCloseMessage(user)

      expect(await readForHire(user, 'Pikemen')).toBe(`Available: ${PIKEMEN_IN_FIRST_WEEK + 10}`)
    })

    test('pictures its creatures as the upgraded ones when the upgraded dwelling stands', async () => {
      const { user } = await setupApp(
        aGame(
          aWhitemoon(aTownEvent({ creatures: { PIKEMAN: 10 } })).withBuildings([
            'GUARDHOUSE',
            'UPG_GUARDHOUSE'
          ])
        )
      )

      await endTurn(user)

      expect(readMessagePictures()).toEqual(['10 Halberdiers'])
    })

    test("adds no creatures whose dwelling the town doesn't have, nor pictures them", async () => {
      const event = aTownEvent({ creatures: { PIKEMAN: 10, ARCHER: 5 } })
      const { user } = await setupApp(
        aGame(aWhitemoon(event).withBuildings(['FORT', 'GUARDHOUSE']))
      )
      await openWhitemoon(user)
      await openFortWindow(user)
      const archersBefore = readFortCard('Archers').available
      await user.keyboard('{Escape}')
      await user.keyboard('{Escape}')

      await endTurn(user)

      expect(readMessagePictures()).toEqual(['10 Pikemen'])
      await closeMessage(user)
      expect(await readForHire(user, 'Archers')).toBe(archersBefore)
    })

    test('shows its message without the building when the town already has it', async () => {
      const { user } = await setupApp(
        aGame(aWhitemoon(aTownEvent({ buildings: ['TAVERN'] })).withBuildings(['TAVERN']))
      )

      await endTurn(user)

      expect(readMessage()).toBe(NEWS)
      expect(readMessagePictures()).toEqual([])
    })

    test('happens again when it repeats, adding its creatures again', async () => {
      const event = aTownEvent({ day: 2, every: 1, creatures: { PIKEMAN: 10 } })
      const { user } = await setupApp(
        aGame(aWhitemoon(event).withBuildings(['FORT', 'GUARDHOUSE']))
      )
      await endTurnAndCloseMessage(user)

      await endTurnAndCloseMessage(user)

      expect(await readForHire(user, 'Pikemen')).toBe(`Available: ${PIKEMEN_IN_FIRST_WEEK + 20}`)
    })

    test("comes after the map's own event of the same day", async () => {
      const { user } = await setupApp(
        aGame(aWhitemoon(aTownEvent())).withTimedEvents([aTimedEvent({ message: MAP_NEWS })])
      )

      await endTurn(user)

      expect(readMessage()).toBe(MAP_NEWS)
      await closeMessage(user)
      expect(readMessage()).toBe(NEWS)
    })
  })

  describe('a hero in the town', () => {
    test('learns the spells of a Mage Guild the event puts up', async () => {
      const { user } = await setupApp(
        aGame(aWhitemoon(aTownEvent({ buildings: ['MAGE_GUILD_1'] })))
      )
      await visitWhitemoon(user)

      await endTurnAndCloseMessage(user)

      expect(await readCombatSpells(user)).toEqual(['Bless'])
    })

    test("doesn't get the bonus of a building the event puts up", async () => {
      const { user } = await setupApp(aGame(aWhitemoon(aTownEvent({ buildings: ['STABLES'] }))))
      await visitWhitemoon(user)

      await endTurnAndCloseMessage(user)

      expectInteractionModalClosed()
      expectMovementPoints(FULL_MOVEMENT)
    })
  })

  describe('whose town it is', () => {
    test('a town the player has captured has its later events for the player', async () => {
      const { user } = await setupApp(
        aGame(aNeutralWhitemoon(aTownEvent({ buildings: ['TAVERN'] })))
      )
      await visitWhitemoon(user)

      await endTurn(user)

      expect(readMessage()).toBe(NEWS)
      await closeMessage(user)
      await openWhitemoon(user)
      expect(readTownPicture()).toEqual(['Tavern', 'Village Hall'])
    })

    test("a neutral town's event does nothing", async () => {
      const { user } = await setupApp(
        aGame(aNeutralWhitemoon(aTownEvent({ buildings: ['TAVERN'] })))
      )

      await endTurn(user)

      expectInteractionModalClosed()
      await enterTownAt(WHITEMOON.x, WHITEMOON.y)
      expect(readTownPicture()).toEqual(['Village Hall'])
    })

    test("does nothing when the owner isn't among the players it names", async () => {
      const event = aTownEvent({ players: ['blue'], buildings: ['TAVERN'] })
      const { user } = await setupApp(aGame(aWhitemoon(event)))

      await endTurn(user)

      expectInteractionModalClosed()
      await openWhitemoon(user)
      expect(readTownPicture()).toEqual(['Village Hall'])
    })

    test("a computer player's town gets its building, and the player sees no message", async () => {
      const event = aTownEvent({ buildings: ['CITADEL', 'CASTLE'] })
      const { user } = await setupApp(aGame(aBlueKirkwall(event).withBuildings(['FORT'])))

      await endTurn(user)

      expectInteractionModalClosed()
      await holdRightButtonOn(user, KIRKWALL.x, KIRKWALL.y)
      expect(readTownBox(screen.getByRole('tooltip')).buildings).toContain('Castle')
    })
  })

  describe('after a reload', () => {
    test('the building and the creatures are still there, and the message is not shown again', async () => {
      const eventLog = createMemoryEventLog()
      const event = aTownEvent({ buildings: ['GUARDHOUSE'], creatures: { PIKEMAN: 10 } })
      const scenario = aGame(aWhitemoon(event).withBuildings(['FORT']))
      const { user } = await setupApp(scenario, { eventLog })
      await endTurn(user)

      const reloaded = await setupApp(scenario, { eventLog })

      expectInteractionModalClosed()
      expect(await readForHire(reloaded.user, 'Pikemen')).toBe(
        `Available: ${PIKEMEN_IN_FIRST_WEEK + 10}`
      )
    })

    test("day 1's town event doesn't happen a second time", async () => {
      const eventLog = createMemoryEventLog()
      const event = aTownEvent({ day: 1, creatures: { PIKEMAN: 10 } })
      const scenario = aGame(aWhitemoon(event).withBuildings(['FORT', 'GUARDHOUSE']))
      await setupApp(scenario, { eventLog })
      expect(readMessage()).toBe(NEWS)

      const reloaded = await setupApp(scenario, { eventLog })

      expectInteractionModalClosed()
      expect(await readForHire(reloaded.user, 'Pikemen')).toBe(
        `Available: ${PIKEMEN_IN_FIRST_WEEK + 10}`
      )
    })
  })
})
