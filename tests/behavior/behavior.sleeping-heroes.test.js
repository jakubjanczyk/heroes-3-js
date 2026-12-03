// @vitest-environment jsdom
import { within } from '@testing-library/dom'
import { describe, expect, test } from 'vitest'

import {
  confirmMove,
  dispatchTileClick,
  expectHeroAt,
  getMapViewCentreTile
} from './adventure-map.utils.js'
import {
  clickEndTurn,
  getHeroInfoBox,
  getNextHeroButton,
  getSleepHeroButton,
  getTownInTownList,
  getWakeHeroButton,
  readSelectedHeroInHeroList,
  readSleepingHeroesInHeroList
} from './adventure-panels.utils.js'
import { createMemoryEventLog, readGameData, setupMovementBehaviorApp } from './app.utils.js'
import { aHero, aScenario, aTown } from './builders.js'
import { clickHeroInHeroList } from './hero-screen.utils.js'

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  towns: readGameData('towns.json'),
  buildings: readGameData('buildings.json')
}

const aHeroNamed = (id, name) =>
  aHero()
    .withId(id)
    .withName(name)
    .withArmy([{ creature: 'PIKEMAN', count: 5 }])

const CHRISTIAN = () => aHeroNamed('hero-1', 'Sir Christian')
const VALESKA = () => aHeroNamed('hero-2', 'Valeska')
const ORRIN = () => aHeroNamed('hero-3', 'Orrin')

const aOneHeroScenario = () =>
  aScenario().withSize(30, 3).withEntities(CHRISTIAN().at(0, 0)).withDefinitions(gameDefinitions)

const aThreeHeroScenario = () =>
  aScenario()
    .withSize(30, 3)
    .withEntities(CHRISTIAN().at(0, 0), VALESKA().at(5, 0), ORRIN().at(10, 0))
    .withDefinitions(gameDefinitions)

async function setupApp(scenario = aThreeHeroScenario(), options = {}) {
  return setupMovementBehaviorApp({ loadGameOptions: scenario.build(), ...options })
}

function readHeroBoxName() {
  return within(getHeroInfoBox()).getByRole('heading').textContent
}

async function putToSleep(user, heroName) {
  await clickHeroInHeroList(user, heroName)
  await user.click(getSleepHeroButton())
}

describe('sleeping heroes behavior', () => {
  describe('the Sleep hero button', () => {
    test('given an awake hero is selected when the player clicks Sleep hero then the hero list marks them asleep', async () => {
      const { user } = await setupApp()

      await user.click(getSleepHeroButton())

      expect(readSleepingHeroesInHeroList()).toEqual(['Sir Christian'])
    })

    test('given the only hero when the player puts them to sleep then they stay selected and the button reads Wake hero', async () => {
      const { user } = await setupApp(aOneHeroScenario())

      await user.click(getSleepHeroButton())

      expect(readSelectedHeroInHeroList()).toEqual(['Sir Christian'])
      expect(getWakeHeroButton().disabled).toBe(false)
    })

    test('given a sleeping hero is selected when the player clicks Wake hero then they are awake and the button reads Sleep hero', async () => {
      const { user } = await setupApp(aOneHeroScenario())
      await user.click(getSleepHeroButton())

      await user.click(getWakeHeroButton())

      expect(readSleepingHeroesInHeroList()).toEqual([])
      expect(getSleepHeroButton().disabled).toBe(false)
    })

    test('given a hero was put to sleep when the player selects them in the hero list then the button reads Wake hero', async () => {
      const { user } = await setupApp()
      await putToSleep(user, 'Valeska')

      await clickHeroInHeroList(user, 'Valeska')

      expect(getWakeHeroButton().disabled).toBe(false)
    })

    test('given the first hero is selected when the player puts them to sleep then the next awake hero is selected', async () => {
      const { user } = await setupApp()
      await putToSleep(user, 'Valeska')
      await clickHeroInHeroList(user, 'Sir Christian')

      await user.click(getSleepHeroButton())

      expect(readSelectedHeroInHeroList()).toEqual(['Orrin'])
    })

    test('given the game has just started when the player puts the first hero to sleep then the second is selected and the camera centres on them', async () => {
      const { user } = await setupApp(
        aScenario()
          .withSize(60, 40)
          .withEntities(CHRISTIAN().at(5, 5), VALESKA().at(40, 25))
          .withDefinitions(gameDefinitions),
        { viewportSize: { width: 1000, height: 700 } }
      )

      await user.click(getSleepHeroButton())

      expect(readHeroBoxName()).toBe('Valeska')
      expect(getMapViewCentreTile()).toEqual({ x: 40, y: 25 })
    })

    test('given a town is selected then the Sleep hero button is disabled', async () => {
      const { user } = await setupApp(
        aScenario()
          .withSize(30, 3)
          .withEntities(CHRISTIAN().at(0, 0), aTown().named('Whitemoon').ownedByPlayer().at(8, 2))
          .withDefinitions(gameDefinitions)
      )

      await user.click(getTownInTownList('Whitemoon'))

      expect(getSleepHeroButton().disabled).toBe(true)
    })
  })

  describe('Next hero', () => {
    test('given the second hero is asleep when the player clicks Next hero on the first then the third is selected', async () => {
      const { user } = await setupApp()
      await putToSleep(user, 'Valeska')
      await clickHeroInHeroList(user, 'Sir Christian')

      await user.click(getNextHeroButton())

      expect(readSelectedHeroInHeroList()).toEqual(['Orrin'])
    })

    test('given every hero is asleep then Next hero is disabled', async () => {
      const { user } = await setupApp()

      await user.click(getSleepHeroButton())
      await user.click(getSleepHeroButton())
      await user.click(getSleepHeroButton())

      expect(getNextHeroButton().disabled).toBe(true)
    })
  })

  describe('waking', () => {
    test('given a sleeping hero is selected when they walk then they wake up', async () => {
      const { user } = await setupApp(aOneHeroScenario())
      await user.click(getSleepHeroButton())

      await confirmMove(user, 3, 0)

      expectHeroAt(3, 0)
      expect(readSleepingHeroesInHeroList()).toEqual([])
    })

    test('given a sleeping hero is selected when the player plans a route then they stay asleep', async () => {
      const { user } = await setupApp(aOneHeroScenario())
      await user.click(getSleepHeroButton())

      dispatchTileClick(3, 0)

      expect(readSleepingHeroesInHeroList()).toEqual(['Sir Christian'])
    })
  })

  describe('over days and reloads', () => {
    test('given a hero is asleep when the game reloads then they are still asleep', async () => {
      const session = { eventLog: createMemoryEventLog() }
      const { user } = await setupApp(aThreeHeroScenario(), session)
      await putToSleep(user, 'Valeska')

      await setupApp(aThreeHeroScenario(), session)

      expect(readSleepingHeroesInHeroList()).toEqual(['Valeska'])
    })

    test('given a hero is asleep when the day ends then they are still asleep', async () => {
      const { user } = await setupApp()
      await putToSleep(user, 'Valeska')

      await clickEndTurn(user)

      expect(readSleepingHeroesInHeroList()).toEqual(['Valeska'])
    })

    test('given the first hero is asleep when a new day starts then the first awake hero is selected', async () => {
      const { user } = await setupApp()
      await user.click(getSleepHeroButton())
      await clickHeroInHeroList(user, 'Orrin')

      await clickEndTurn(user)

      expect(readSelectedHeroInHeroList()).toEqual(['Valeska'])
    })
  })
})
