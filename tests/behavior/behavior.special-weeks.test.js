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
import { dragRecruitSlider, readAvailable, recruit } from './recruit-window.utils.js'
import { leaveTown, openRecruitWindow } from './town-screen.utils.js'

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

const INSECTS = [
  'Grasshopper',
  'Ant',
  'Ladybug',
  'Spider',
  'Butterfly',
  'Bumblebee',
  'Locust',
  'Earthworm',
  'Hornet',
  'Beetle'
]
const MONTH_CREATURES = Object.keys(monsters).filter((id) => monsters[id].monthOfCreature)
const CREATURE_MONTH = 0
const PLAGUE_MONTH = 0.45
const INSECT_MONTH = 0.99
const ANIMAL_WEEK = [NOT_SPECIAL, pickOf(0, ANIMALS.length)]
const ANIMAL_WEEKS_OF_FIRST_MONTH = [...ANIMAL_WEEK, ...ANIMAL_WEEK, ...ANIMAL_WEEK]

const secondMonthOf = (...monthRolls) => rollsInTurn(...ANIMAL_WEEKS_OF_FIRST_MONTH, ...monthRolls)
const monthOfCreature = (creature) =>
  secondMonthOf(CREATURE_MONTH, pickOf(MONTH_CREATURES.indexOf(creature), MONTH_CREATURES.length))
const monthOfPlague = () => secondMonthOf(PLAGUE_MONTH, pickOf(0, MONTH_CREATURES.length))
const monthOfInsect = (insect) =>
  secondMonthOf(INSECT_MONTH, pickOf(INSECTS.indexOf(insect), INSECTS.length))

const GRIFFIN_GROWTH = 7
const WEEKS_IN_A_MONTH = 4
const GRIFFINS_LEFT_AFTER_A_MONTH = WEEKS_IN_A_MONTH * GRIFFIN_GROWTH
const PIKEMEN_LEFT_AFTER_A_MONTH = WEEKS_IN_A_MONTH * PIKEMEN_GROWTH
const CASTLE_DWELLINGS = ['FORT', 'GUARDHOUSE', 'GRIFFIN_TOWER']

async function startSecondMonth(user) {
  for (let week = 0; week < 3; week += 1) {
    await startSecondWeek(user)
    await closeInteractionModal(user)
  }
  await startSecondWeek(user)
}

async function startSecondMonthAndClose(user) {
  await startSecondMonth(user)
  await closeInteractionModal(user)
}

describe('special months', () => {
  describe('the window at the start of a month', () => {
    test("a creature's month names the creature and says its population doubles", async () => {
      const { user } = await setupApp({ weekRandom: monthOfCreature('GRIFFIN') })

      await startSecondMonth(user)

      expect(readMessage()).toBe(
        'Astrologers proclaim month of the Griffin. Griffin population doubles! All dwellings increase population.'
      )
    })

    test('the Plague says all populations are halved', async () => {
      const { user } = await setupApp({ weekRandom: monthOfPlague() })

      await startSecondMonth(user)

      expect(readMessage()).toBe(
        'Astrologers proclaim month of the PLAGUE! All populations are halved.'
      )
    })

    test("an insect's month names the insect", async () => {
      const { user } = await setupApp({ weekRandom: monthOfInsect('Locust') })

      await startSecondMonth(user)

      expect(readMessage()).toBe(
        'Astrologers proclaim month of the Locust. All dwellings increase population.'
      )
    })

    test('a new week that is not the first of a month shows the week window', async () => {
      const { user } = await setupApp({ weekRandom: monthOfCreature('GRIFFIN') })

      await startSecondWeek(user)

      expect(readMessage()).toBe(
        'Astrologers proclaim week of the Squirrel. All dwellings increase population.'
      )
    })
  })

  describe('growth in towns', () => {
    test("a creature's month doubles what was left plus the week's growth", async () => {
      const { user } = await setupApp({
        scenario: aTownScenario(CASTLE_DWELLINGS),
        weekRandom: monthOfCreature('GRIFFIN')
      })
      await startSecondMonthAndClose(user)

      expect(await availableInWhitemoon(user, 'Griffins')).toBe(
        (GRIFFINS_LEFT_AFTER_A_MONTH + GRIFFIN_GROWTH) * 2
      )
    })

    test("a creature's month doubles an upgraded dwelling of that creature", async () => {
      const { user } = await setupApp({
        scenario: aTownScenario([...CASTLE_DWELLINGS, 'UPG_GRIFFIN_TOWER']),
        weekRandom: monthOfCreature('GRIFFIN')
      })
      await startSecondMonthAndClose(user)

      expect(await availableInWhitemoon(user, 'Royal Griffins')).toBe(
        (GRIFFINS_LEFT_AFTER_A_MONTH + GRIFFIN_GROWTH) * 2
      )
    })

    test("a creature's month leaves other dwellings growing as usual", async () => {
      const { user } = await setupApp({
        scenario: aTownScenario(CASTLE_DWELLINGS),
        weekRandom: monthOfCreature('GRIFFIN')
      })
      await startSecondMonthAndClose(user)

      expect(await availableInWhitemoon(user, 'Pikemen')).toBe(
        PIKEMEN_LEFT_AFTER_A_MONTH + PIKEMEN_GROWTH
      )
    })

    test('the Plague halves what was left and adds no growth', async () => {
      const { user } = await setupApp({
        scenario: aTownScenario(CASTLE_DWELLINGS),
        weekRandom: monthOfPlague()
      })
      await startSecondMonthAndClose(user)

      expect(await availableInWhitemoon(user, 'Pikemen')).toBe(PIKEMEN_LEFT_AFTER_A_MONTH / 2)
    })

    test('the Plague rounds the halved creatures down', async () => {
      const { user } = await setupApp({
        scenario: aTownScenario([...CASTLE_DWELLINGS, 'ARCHERS_TOWER']),
        weekRandom: monthOfPlague()
      })
      await user.dblClick(getTownInTownList('Whitemoon'))
      await openRecruitWindow(user, 'Archers')
      dragRecruitSlider(1)
      await recruit(user)
      await leaveTown(user)
      await startSecondMonthAndClose(user)

      expect(await availableInWhitemoon(user, 'Archers')).toBe(
        Math.floor((WEEKS_IN_A_MONTH * ARCHERS_GROWTH - 1) / 2)
      )
    })

    test("an insect's month grows every dwelling as usual", async () => {
      const { user } = await setupApp({
        scenario: aTownScenario(CASTLE_DWELLINGS),
        weekRandom: monthOfInsect('Locust')
      })
      await startSecondMonthAndClose(user)

      expect(await availableInWhitemoon(user, 'Griffins')).toBe(
        GRIFFINS_LEFT_AFTER_A_MONTH + GRIFFIN_GROWTH
      )
    })
  })

  describe('after a reload', () => {
    test("the creature's month window is not shown again and the doubled creatures stay", async () => {
      const session = { eventLog: createMemoryEventLog() }
      const { user } = await setupApp({
        ...session,
        scenario: aTownScenario(CASTLE_DWELLINGS),
        weekRandom: monthOfCreature('GRIFFIN')
      })
      await startSecondMonthAndClose(user)

      const reloaded = await setupApp({
        ...session,
        scenario: aTownScenario(CASTLE_DWELLINGS),
        weekRandom: monthOfInsect('Locust')
      })

      expectInteractionModalClosed()
      expect(await availableInWhitemoon(reloaded.user, 'Griffins')).toBe(
        (GRIFFINS_LEFT_AFTER_A_MONTH + GRIFFIN_GROWTH) * 2
      )
    })

    test('the halved creatures of the Plague stay', async () => {
      const session = { eventLog: createMemoryEventLog() }
      const { user } = await setupApp({
        ...session,
        scenario: aTownScenario(CASTLE_DWELLINGS),
        weekRandom: monthOfPlague()
      })
      await startSecondMonthAndClose(user)

      const reloaded = await setupApp({
        ...session,
        scenario: aTownScenario(CASTLE_DWELLINGS),
        weekRandom: monthOfInsect('Locust')
      })

      expect(await availableInWhitemoon(reloaded.user, 'Pikemen')).toBe(
        PIKEMEN_LEFT_AFTER_A_MONTH / 2
      )
    })
  })
})
