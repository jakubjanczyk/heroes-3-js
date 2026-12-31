// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { confirmMove, expectHeroAt, readBoatTiles } from './adventure-map.utils.js'
import { endTurns, expectResourceTotal, getTownInTownList } from './adventure-panels.utils.js'
import { createMemoryEventLog, readGameData, setupMovementBehaviorApp } from './app.utils.js'
import { aBoat, aHero, aScenario, aTown } from './builders.js'
import { clickHeroInHeroList } from './hero-screen.utils.js'
import { GRASS, WATER } from './terrain-codes.js'
import {
  buildShip,
  clickBuildingOnPicture,
  declineShip,
  getBuildShipButton,
  getVisitingHero,
  leaveTown,
  openShipyard,
  queryShipyardWindow,
  readShipyardCost,
  readTownMessage
} from './town-screen.utils.js'

const gameDefinitions = {
  hero: readGameData('hero.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  towns: readGameData('towns.json'),
  buildings: readGameData('buildings.json')
}

const TERRAIN_BY_LETTER = { g: GRASS, w: WATER }

const TOWN_ENTRANCE = { x: 4, y: 3 }
const LEFT_BOAT_TILE = { x: 3, y: 5 }
const OPEN_WATER = { x: 3, y: 6 }

const LAND_ABOVE_THE_SHORE = new Array(5).fill('ggggggggg')
const WATER_ON_BOTH_BOAT_TILES = ['gggwgwggg', 'gggwwwggg']
const WATER_ON_THE_RIGHT_BOAT_TILE = ['gggggwggg', 'gggwwwggg']
const NO_WATER = ['ggggggggg', 'ggggggggg']

const aHeroOnTheShore = () => aHero().withName('Christian').at(2, 5)

const aShipyardScenario = ({
  shore = WATER_ON_BOTH_BOAT_TILES,
  hero = aHeroOnTheShore(),
  resources = { GOLD_PILE: 5000, WOOD_PILE: 30 },
  others = []
} = {}) => {
  const rows = [...LAND_ABOVE_THE_SHORE, ...shore]
  return aScenario()
    .withSize(rows[0].length, rows.length)
    .withTiles(rows.flatMap((row) => [...row].map((letter) => TERRAIN_BY_LETTER[letter])))
    .withEntities(
      hero,
      aTown()
        .named('Whitemoon')
        .ownedByPlayer()
        .withBuildings(['SHIPYARD'])
        .at(TOWN_ENTRANCE.x, TOWN_ENTRANCE.y),
      ...others
    )
    .withDefinitions(gameDefinitions)
    .withStartingResources(resources)
}

const setupApp = (scenario, { eventLog } = {}) =>
  setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { interactionModalTransitionMs: 0 },
    eventLog
  })

async function enterWhitemoon(user) {
  await user.dblClick(getTownInTownList('Whitemoon'))
}

async function setupInTown(scenario = aShipyardScenario(), options) {
  const app = await setupApp(scenario, options)
  await enterWhitemoon(app.user)
  return app
}

async function buildShipAndSailAway(user) {
  await buildShip(user)
  await leaveTown(user)
  await clickHeroInHeroList(user, 'Christian')
  await confirmMove(user, LEFT_BOAT_TILE.x, LEFT_BOAT_TILE.y)
  await endTurns(user, 1)
  await confirmMove(user, OPEN_WATER.x, OPEN_WATER.y)
}

describe("the town's Shipyard", () => {
  test('a click on the Shipyard opens its window with the cost of a boat', async () => {
    const { user } = await setupInTown(
      aShipyardScenario({
        hero: aHero().withName('Christian').at(TOWN_ENTRANCE.x, TOWN_ENTRANCE.y)
      })
    )
    expect(getVisitingHero('Christian')).toBeTruthy()

    await clickBuildingOnPicture(user, 'Shipyard')

    expect(readShipyardCost().sort()).toEqual(['10 Wood', '1000 Gold'])
  })

  test('the window opens in a town no hero is visiting', async () => {
    const { user } = await setupInTown()

    await clickBuildingOnPicture(user, 'Shipyard')

    expect(queryShipyardWindow()).toBeTruthy()
  })

  test('building a boat takes 1000 gold and 10 wood', async () => {
    const { user } = await setupInTown(
      aShipyardScenario({ resources: { GOLD_PILE: 5000, WOOD_PILE: 30 } })
    )

    await buildShip(user)

    expectResourceTotal('Gold', 4000)
    expectResourceTotal('Wood', 20)
  })

  test('building a boat closes the window', async () => {
    const { user } = await setupInTown()

    await buildShip(user)

    expect(queryShipyardWindow()).toBeNull()
  })

  test('the boat appears two rows below the entrance, a column to the left', async () => {
    const { user } = await setupInTown()

    await buildShip(user)

    expect(readBoatTiles()).toEqual([{ x: 3, y: 5 }])
  })

  test('with land there, it appears a column to the right', async () => {
    const { user } = await setupInTown(aShipyardScenario({ shore: WATER_ON_THE_RIGHT_BOAT_TILE }))

    await buildShip(user)

    expect(readBoatTiles()).toEqual([{ x: 5, y: 5 }])
  })

  test.each([
    { short: 'gold', resources: { GOLD_PILE: 999, WOOD_PILE: 10 } },
    { short: 'wood', resources: { GOLD_PILE: 1000, WOOD_PILE: 9 } }
  ])('with too little $short the build button is disabled', async ({ resources }) => {
    const { user } = await setupInTown(aShipyardScenario({ resources }))

    await openShipyard(user)

    expect(getBuildShipButton().disabled).toBe(true)
  })

  test('cancelling builds no boat and costs nothing', async () => {
    const { user } = await setupInTown(
      aShipyardScenario({ resources: { GOLD_PILE: 5000, WOOD_PILE: 30 } })
    )
    await openShipyard(user)

    await declineShip(user)

    expect(queryShipyardWindow()).toBeNull()
    expect(readBoatTiles()).toEqual([])
    expectResourceTotal('Gold', 5000)
    expectResourceTotal('Wood', 30)
  })

  test.each([
    { boat: 'an empty boat', aboard: [] },
    {
      boat: 'a boat with a hero aboard',
      aboard: [aHero().withId('hero-2').withName('Edric').at(LEFT_BOAT_TILE.x, LEFT_BOAT_TILE.y)]
    }
  ])('with $boat on the first tile no other can be built, though the second tile is free', async ({
    aboard
  }) => {
    const { user } = await setupInTown(
      aShipyardScenario({
        others: [aBoat().at(LEFT_BOAT_TILE.x, LEFT_BOAT_TILE.y), ...aboard]
      })
    )

    await clickBuildingOnPicture(user, 'Shipyard')

    expect(readTownMessage()).toBe('Cannot build another boat')
    expect(queryShipyardWindow()).toBeNull()
  })

  test('a hero boards the built boat and sails away in it', async () => {
    const { user } = await setupInTown()

    await buildShipAndSailAway(user)

    expectHeroAt(OPEN_WATER.x, OPEN_WATER.y)
    expect(readBoatTiles()).toEqual([OPEN_WATER])
  })

  test('once the boat has sailed away, it can sail back to where it was built', async () => {
    const { user } = await setupInTown()
    await buildShipAndSailAway(user)

    await confirmMove(user, LEFT_BOAT_TILE.x, LEFT_BOAT_TILE.y)

    expect(readBoatTiles()).toEqual([LEFT_BOAT_TILE])
  })

  test('once the boat has sailed away, a second one can be built', async () => {
    const { user } = await setupInTown()
    await buildShipAndSailAway(user)
    await enterWhitemoon(user)

    await buildShip(user)

    expect(readBoatTiles()).toEqual([OPEN_WATER, LEFT_BOAT_TILE])
  })

  test('a built boat is still there after a reload', async () => {
    const eventLog = createMemoryEventLog()
    const { user } = await setupInTown(aShipyardScenario(), { eventLog })
    await buildShip(user)

    await setupApp(aShipyardScenario(), { eventLog })

    expect(readBoatTiles()).toEqual([LEFT_BOAT_TILE])
  })

  test('given a boat built in the town when the page reloads then the gold and wood are what was left after paying for it', async () => {
    const eventLog = createMemoryEventLog()
    const scenario = aShipyardScenario({ resources: { GOLD_PILE: 5000, WOOD_PILE: 30 } })
    const { user } = await setupInTown(scenario, { eventLog })
    await buildShip(user)

    await setupApp(scenario, { eventLog })

    expectResourceTotal('Gold', 4000)
    expectResourceTotal('Wood', 20)
  })

  test('a built boat that has sailed is where it sailed to after a reload', async () => {
    const eventLog = createMemoryEventLog()
    const { user } = await setupInTown(aShipyardScenario(), { eventLog })
    await buildShipAndSailAway(user)

    await setupApp(aShipyardScenario(), { eventLog })

    expectHeroAt(OPEN_WATER.x, OPEN_WATER.y)
    expect(readBoatTiles()).toEqual([OPEN_WATER])
  })

  test('with no water for its boats, the message says it is abandoned', async () => {
    const { user } = await setupInTown(aShipyardScenario({ shore: NO_WATER }))

    await clickBuildingOnPicture(user, 'Shipyard')

    expect(readTownMessage()).toBe(
      'This an abandoned shipyard.  Unfortunately the Ways are blocked, and it is not possible to build ships here.'
    )
  })
})
