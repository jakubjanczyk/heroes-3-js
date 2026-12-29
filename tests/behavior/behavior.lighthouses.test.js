// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  confirmMove,
  expectHeroAt,
  getLighthouseEntity,
  readOwnerFlags
} from './adventure-map.utils.js'
import {
  closeInteractionModal,
  endTurns,
  expectMovementPoints,
  getInteractionModal,
  readMessage,
  readMovementPointsOf
} from './adventure-panels.utils.js'
import { createMemoryEventLog, readGameData, setupMovementBehaviorApp } from './app.utils.js'
import { aBoat, aHero, aLighthouse, aScenario, aTown } from './builders.js'
import { clickHeroInHeroList } from './hero-screen.utils.js'
import { GRASS, WATER } from './terrain-codes.js'

const SAILOR = 'Christian'
const WALKER = 'Edric'

const POINTS_ON_LAND = 1500
const POINTS_AT_SEA = 1500
const POINTS_WITH_BASIC_NAVIGATION = 2250
const LIGHTHOUSE_POINTS = 500

const UNDER_CONTROL =
  'This lighthouse is now under your control, and all of your ships will now move further each turn.'

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  buildings: readGameData('buildings.json'),
  towns: { CASTLE: readGameData('towns.json').CASTLE },
  lighthouses: readGameData('lighthouses.json')
}

const TERRAIN_BY_LETTER = { g: GRASS, w: WATER }
const SHORE = ['gwgggggg', 'gwgggggg', 'gwgggggg', 'gwgggggg']
const ON_LAND = { x: 0, y: 0 }
const IN_THE_BOAT = { x: 1, y: 0 }
const BESIDE_THE_LIGHTHOUSE = { x: 3, y: 1 }
const LIGHTHOUSE = { x: 3, y: 0 }

const aSailor = () => aHero().withName(SAILOR).at(ON_LAND.x, ON_LAND.y)
const aVisitor = () => aHero().at(BESIDE_THE_LIGHTHOUSE.x, BESIDE_THE_LIGHTHOUSE.y)
const aMapLighthouse = () => aLighthouse().at(LIGHTHOUSE.x, LIGHTHOUSE.y)
const aCastleWithLighthouse = () =>
  aTown().ownedBy('red').withBuildings(['SHIPYARD', 'LIGHTHOUSE']).at(6, 3)

const aShoreScenario = (...entities) =>
  aScenario()
    .withSize(SHORE[0].length, SHORE.length)
    .withTiles(SHORE.flatMap((row) => [...row].map((letter) => TERRAIN_BY_LETTER[letter])))
    .withEntities(aBoat().at(IN_THE_BOAT.x, IN_THE_BOAT.y), ...entities)
    .withDefinitions(gameDefinitions)

const setupApp = (scenario, { eventLog } = {}) =>
  setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { interactionModalTransitionMs: 0 },
    eventLog
  })

async function startDayAtSea(scenario) {
  const app = await setupApp(scenario)
  await confirmMove(app.user, IN_THE_BOAT.x, IN_THE_BOAT.y)
  await endTurns(app.user, 1)
  return app
}

const visitLighthouse = (user) => confirmMove(user, LIGHTHOUSE.x, LIGHTHOUSE.y)

const readLighthouseFlags = () => readOwnerFlags(getLighthouseEntity())

describe('Lighthouses', () => {
  describe('visiting one on the map', () => {
    test("a hero who visits a Lighthouse nobody owns puts the player's flag on it", async () => {
      const { user } = await setupApp(aShoreScenario(aVisitor(), aMapLighthouse()))

      await visitLighthouse(user)

      expect(readLighthouseFlags()).toEqual(['Red player flag'])
    })

    test("a hero who visits an enemy's Lighthouse changes its flag to the player's", async () => {
      const { user } = await setupApp(aShoreScenario(aVisitor(), aMapLighthouse().ownedBy('blue')))

      await visitLighthouse(user)

      expect(readLighthouseFlags()).toEqual(['Red player flag'])
    })

    test('the visit says the lighthouse is under the control of the player', async () => {
      const { user } = await setupApp(aShoreScenario(aVisitor(), aMapLighthouse()))

      await visitLighthouse(user)

      expect(readMessage()).toBe(UNDER_CONTROL)
    })

    test("visiting the player's own again shows no message", async () => {
      const { user } = await setupApp(aShoreScenario(aVisitor(), aMapLighthouse().ownedBy('red')))

      await visitLighthouse(user)

      expectHeroAt(LIGHTHOUSE.x, LIGHTHOUSE.y)
      expect(getInteractionModal()).toBeNull()
    })

    test("it is still the player's after a reload", async () => {
      const eventLog = createMemoryEventLog()
      const scenario = () => aShoreScenario(aVisitor(), aMapLighthouse())
      const { user } = await setupApp(scenario(), { eventLog })
      await visitLighthouse(user)

      await setupApp(scenario(), { eventLog })

      expect(readLighthouseFlags()).toEqual(['Red player flag'])
    })
  })

  describe('movement points at sea', () => {
    test('a hero at sea starts the day with 500 more for a Lighthouse the player owns on the map', async () => {
      await startDayAtSea(aShoreScenario(aSailor(), aMapLighthouse().ownedBy('red')))

      expectMovementPoints(POINTS_AT_SEA + LIGHTHOUSE_POINTS, POINTS_AT_SEA)
    })

    test("a hero at sea starts the day with 500 more for a Castle's Lighthouse", async () => {
      await startDayAtSea(aShoreScenario(aSailor(), aCastleWithLighthouse()))

      expectMovementPoints(POINTS_AT_SEA + LIGHTHOUSE_POINTS, POINTS_AT_SEA)
    })

    test('two Lighthouses, one on the map and one in a Castle, give 1000', async () => {
      await startDayAtSea(
        aShoreScenario(aSailor(), aMapLighthouse().ownedBy('red'), aCastleWithLighthouse())
      )

      expectMovementPoints(POINTS_AT_SEA + 2 * LIGHTHOUSE_POINTS, POINTS_AT_SEA)
    })

    test('with Basic Navigation a Lighthouse adds its 500 alone', async () => {
      const navigator = aSailor().withSecondarySkills([{ skill: 'NAVIGATION', level: 'BASIC' }])

      await startDayAtSea(aShoreScenario(navigator, aMapLighthouse().ownedBy('red')))

      expectMovementPoints(
        POINTS_WITH_BASIC_NAVIGATION + LIGHTHOUSE_POINTS,
        POINTS_WITH_BASIC_NAVIGATION
      )
    })

    test('a hero on land gets nothing from it', async () => {
      const { user } = await setupApp(aShoreScenario(aSailor(), aMapLighthouse().ownedBy('red')))

      await endTurns(user, 1)

      expectMovementPoints(POINTS_ON_LAND, POINTS_ON_LAND)
    })

    test("an enemy's Lighthouses, on the map and in a Castle, give the player's hero nothing", async () => {
      await startDayAtSea(
        aShoreScenario(
          aSailor(),
          aMapLighthouse().ownedBy('blue'),
          aCastleWithLighthouse().ownedBy('blue')
        )
      )

      expectMovementPoints(POINTS_AT_SEA, POINTS_AT_SEA)
    })

    test("when another hero flags a Lighthouse, a hero at sea keeps today's points and has 500 more the next day", async () => {
      const { user } = await startDayAtSea(
        aShoreScenario(aSailor(), aVisitor().withId('hero-2').withName(WALKER), aMapLighthouse())
      )
      await clickHeroInHeroList(user, WALKER)
      await visitLighthouse(user)
      await closeInteractionModal(user)

      expect(readMovementPointsOf(SAILOR).value).toBe(String(POINTS_AT_SEA))
      await endTurns(user, 1)

      expect(readMovementPointsOf(SAILOR).value).toBe(String(POINTS_AT_SEA + LIGHTHOUSE_POINTS))
    })

    test.each([
      { where: 'on the map', lighthouse: () => aMapLighthouse().ownedBy('red') },
      { where: 'in a Castle', lighthouse: aCastleWithLighthouse }
    ])('a hero who starts the game in a boat has the 500 of a Lighthouse $where on day 1', async ({
      lighthouse
    }) => {
      const hero = aSailor().at(IN_THE_BOAT.x, IN_THE_BOAT.y)

      await setupApp(aShoreScenario(hero, lighthouse()))

      expectMovementPoints(POINTS_AT_SEA + LIGHTHOUSE_POINTS, POINTS_AT_SEA)
    })
  })
})
