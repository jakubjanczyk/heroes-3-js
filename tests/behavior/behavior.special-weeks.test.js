// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { confirmTileClickByDispatch } from './adventure-map.utils.js'
import {
  clickEndTurn,
  closeInteractionModal,
  endTurns,
  expectInteractionModalClosed,
  getTownInTownList,
  readMessage
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  setupMovementBehaviorApp
} from './app.utils.js'
import { aDwelling, aHero, aScenario, aTown } from './builders.js'
import { readAvailable } from './recruit-window.utils.js'
import { openRecruitWindow } from './town-screen.utils.js'

const monsters = readGameData('monsters.json')

const gameDefinitions = {
  monsters,
  resources: readGameData('resources.json'),
  towns: readGameData('towns.json'),
  buildings: readGameData('buildings.json'),
  dwellings: readGameData('dwellings.json')
}

const ANIMALS = [
  'Squirrel',
  'Rabbit',
  'Gopher',
  'Badger',
  'Rat',
  'Eagle',
  'Weasel',
  'Raven',
  'Mongoose',
  'Dog',
  'Aardvark',
  'Lizard',
  'Tortoise',
  'Hedgehog',
  'Condor'
]
const TOWN_CREATURES = Object.keys(monsters).filter((id) => monsters[id].faction !== 'NEUTRAL')
const NOT_SPECIAL = 0.99
const SPECIAL = 0

function rollsInTurn(...values) {
  let next = 0
  return () => {
    const value = values[next % values.length]
    next += 1
    return value
  }
}

const pickOf = (index, count) => (index + 0.5) / count

const weekOfAnimal = (animal) =>
  rollsInTurn(NOT_SPECIAL, pickOf(ANIMALS.indexOf(animal), ANIMALS.length))
const weekOfCreature = (creature) =>
  rollsInTurn(SPECIAL, pickOf(TOWN_CREATURES.indexOf(creature), TOWN_CREATURES.length))

const PIKEMEN_GROWTH = 14
const ARCHERS_GROWTH = 9
const SPECIAL_WEEK_BONUS = 5
const CITADEL_PIKEMEN_GROWTH = 21

const aWhitemoon = (buildings) =>
  aTown().named('Whitemoon').ownedByPlayer().withBuildings(buildings).at(4, 3)

const aTownScenario = (buildings = ['FORT', 'GUARDHOUSE']) =>
  aScenario()
    .withSize(8, 7)
    .withEntities(aHero().at(4, 5), aWhitemoon(buildings))
    .withDefinitions(gameDefinitions)
    .withStartingResources({ GOLD_PILE: 10000 })

async function setupApp({ scenario = aTownScenario(), weekRandom, eventLog } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { interactionModalTransitionMs: 0, ...(weekRandom ? { weekRandom } : {}) },
    eventLog
  })
}

async function startSecondWeek(user) {
  await endTurns(user, 6)
  await clickEndTurn(user)
}

async function availableInWhitemoon(user, creaturePlural) {
  await user.dblClick(getTownInTownList('Whitemoon'))
  await openRecruitWindow(user, creaturePlural)
  return readAvailable()
}

describe('special weeks', () => {
  describe('the window at the start of a week', () => {
    test('names an ordinary week after an animal', async () => {
      const { user } = await setupApp({ weekRandom: weekOfAnimal('Rabbit') })

      await startSecondWeek(user)

      expect(readMessage()).toBe(
        'Astrologers proclaim week of the Rabbit. All dwellings increase population.'
      )
    })

    test("names a creature's week and its +5 growth", async () => {
      const { user } = await setupApp({ weekRandom: weekOfCreature('PIKEMAN') })

      await startSecondWeek(user)

      expect(readMessage()).toBe(
        'Astrologers proclaim week of the Pikeman. Pikeman growth +5. All dwellings increase population.'
      )
    })

    test('no week window opens on an ordinary day', async () => {
      const { user } = await setupApp({ weekRandom: weekOfCreature('PIKEMAN') })
      await endTurns(user, 5)

      await clickEndTurn(user)

      expectInteractionModalClosed()
    })

    test('the first day of a new month names the month, not a week', async () => {
      const { user } = await setupApp({ weekRandom: weekOfCreature('PIKEMAN') })
      await endTurns(user, 27)

      await clickEndTurn(user)

      expect(readMessage()).toMatch(/^Astrologers proclaim month of the /)
    })
  })

  describe('growth in towns', () => {
    test('a Pikeman week gives the Guardhouse 5 more Pikemen', async () => {
      const { user } = await setupApp({ weekRandom: weekOfCreature('PIKEMAN') })
      await startSecondWeek(user)
      await closeInteractionModal(user)

      expect(await availableInWhitemoon(user, 'Pikemen')).toBe(
        2 * PIKEMEN_GROWTH + SPECIAL_WEEK_BONUS
      )
    })

    test('the +5 is not raised by the Citadel', async () => {
      const { user } = await setupApp({
        scenario: aTownScenario(['FORT', 'CITADEL', 'GUARDHOUSE']),
        weekRandom: weekOfCreature('PIKEMAN')
      })
      await startSecondWeek(user)
      await closeInteractionModal(user)

      expect(await availableInWhitemoon(user, 'Pikemen')).toBe(
        2 * CITADEL_PIKEMEN_GROWTH + SPECIAL_WEEK_BONUS
      )
    })

    test('a Pikeman week adds nothing once the Guardhouse is upgraded', async () => {
      const { user } = await setupApp({
        scenario: aTownScenario(['FORT', 'GUARDHOUSE', 'UPG_GUARDHOUSE']),
        weekRandom: weekOfCreature('PIKEMAN')
      })
      await startSecondWeek(user)
      await closeInteractionModal(user)

      expect(await availableInWhitemoon(user, 'Halberdiers')).toBe(2 * PIKEMEN_GROWTH)
    })

    test("a Pikeman week leaves the Archers' Tower with its own growth", async () => {
      const { user } = await setupApp({
        scenario: aTownScenario(['FORT', 'GUARDHOUSE', 'ARCHERS_TOWER']),
        weekRandom: weekOfCreature('PIKEMAN')
      })
      await startSecondWeek(user)
      await closeInteractionModal(user)

      expect(await availableInWhitemoon(user, 'Archers')).toBe(2 * ARCHERS_GROWTH)
    })

    test('an animal week gives only the usual growth', async () => {
      const { user } = await setupApp({ weekRandom: weekOfAnimal('Rabbit') })
      await startSecondWeek(user)
      await closeInteractionModal(user)

      expect(await availableInWhitemoon(user, 'Pikemen')).toBe(2 * PIKEMEN_GROWTH)
    })
  })

  test('an Archer week leaves a map dwelling with its usual week of Archers', async () => {
    const { user } = await setupApp({
      scenario: aScenario()
        .withSize(5, 3)
        .withEntities(aHero().at(2, 2), aDwelling().withType('ARCHERS_TOWER').at(2, 1))
        .withDefinitions(gameDefinitions)
        .withStartingResources({ GOLD_PILE: 10000 }),
      weekRandom: weekOfCreature('ARCHER')
    })

    await startSecondWeek(user)
    await closeInteractionModal(user)
    confirmTileClickByDispatch(2, 1)
    await flushMicrotasks()

    expect(readAvailable()).toBe(ARCHERS_GROWTH)
  })

  describe('after a reload', () => {
    test('the town keeps the creatures of the special week', async () => {
      const session = { eventLog: createMemoryEventLog() }
      const { user } = await setupApp({ ...session, weekRandom: weekOfCreature('PIKEMAN') })
      await startSecondWeek(user)
      await closeInteractionModal(user)

      const reloaded = await setupApp({ ...session, weekRandom: weekOfAnimal('Rabbit') })

      expect(await availableInWhitemoon(reloaded.user, 'Pikemen')).toBe(
        2 * PIKEMEN_GROWTH + SPECIAL_WEEK_BONUS
      )
    })

    test('the next week is rolled again', async () => {
      const session = { eventLog: createMemoryEventLog() }
      const { user } = await setupApp({ ...session, weekRandom: weekOfCreature('PIKEMAN') })
      await startSecondWeek(user)
      await closeInteractionModal(user)

      const reloaded = await setupApp({ ...session, weekRandom: weekOfAnimal('Rabbit') })
      await startSecondWeek(reloaded.user)

      expect(readMessage()).toBe(
        'Astrologers proclaim week of the Rabbit. All dwellings increase population.'
      )
    })
  })
})
