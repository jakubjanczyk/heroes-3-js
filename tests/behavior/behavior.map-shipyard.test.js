// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  clickTile,
  confirmMove,
  dispatchTileClick,
  expectHeroAt,
  expectNoPreview,
  expectPreviewTargetAt,
  getShipyardEntity,
  readBoatTiles,
  readOwnerFlags
} from './adventure-map.utils.js'
import {
  endTurns,
  expectResourceTotal,
  getInteractionModal,
  getTownInTownList,
  readMessage,
  readMessageTitle
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  pressKey,
  readGameData,
  setupMovementBehaviorApp
} from './app.utils.js'
import { aBoat, aHero, aScenario, aShipyard, aTown } from './builders.js'
import { GRASS, ROCK, WATER } from './terrain-codes.js'
import {
  confirmShip,
  declineShip,
  getBuildShipButton,
  queryShipyardWindow,
  readShipyardCost
} from './town-screen.utils.js'

const gameDefinitions = {
  hero: readGameData('hero.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  towns: readGameData('towns.json'),
  buildings: readGameData('buildings.json'),
  shipyards: readGameData('shipyards.json')
}

const TERRAIN_BY_LETTER = { g: GRASS, r: ROCK, w: WATER }

const ENTRANCE = { x: 4, y: 2 }
const LEFT_SIDE = { x: 3, y: 2 }
const RIGHT_SIDE = { x: 5, y: 2 }
const BOAT_TILE = { x: 6, y: 2 }
const OPEN_WATER = { x: 8, y: 2 }
const HERO_START = { x: 4, y: 4 }

const LAKE_ON_THE_RIGHT = ['ggggggggg', 'ggggggwww', 'ggggggwww', 'ggggggwww', 'ggggggggg']
const NO_WATER = new Array(5).fill('ggggggggg')
const ENTRANCE_WALLED_IN = ['ggggggggg', 'gggrrrwww', 'ggggggwww', 'gggrrrwww', 'ggggggggg']
const LAND_FOR_A_TOWN = new Array(5).fill('ggggggggg')

const ABANDONED_ON_A_VISIT =
  'Christian encounters an abandoned shipyard.  Unfortunately the Ways are blocked, and it is not possible to build ships here.'
const ABANDONED =
  'This an abandoned shipyard.  Unfortunately the Ways are blocked, and it is not possible to build ships here.'

const aRedShipyard = () => aShipyard().ownedBy('red')

const aShipyardScenario = ({
  rows = LAKE_ON_THE_RIGHT,
  shipyard = aShipyard(),
  heroTile = HERO_START,
  resources = { GOLD_PILE: 5000, WOOD_PILE: 30 },
  others = []
} = {}) =>
  aScenario()
    .withSize(rows[0].length, rows.length)
    .withTiles(rows.flatMap((row) => [...row].map((letter) => TERRAIN_BY_LETTER[letter])))
    .withEntities(
      aHero().withName('Christian').at(heroTile.x, heroTile.y),
      shipyard.at(ENTRANCE.x, ENTRANCE.y),
      ...others
    )
    .withDefinitions(gameDefinitions)
    .withStartingResources(resources)

const setupApp = (scenario = aShipyardScenario(), { eventLog } = {}) =>
  setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { interactionModalTransitionMs: 0 },
    eventLog
  })

const visitShipyard = (user) => confirmMove(user, ENTRANCE.x, ENTRANCE.y)

async function setupVisiting(scenario) {
  const app = await setupApp(scenario)
  await visitShipyard(app.user)
  return app
}

const readShipyardFlags = () => readOwnerFlags(getShipyardEntity())

function expectNothingOpened() {
  expect(queryShipyardWindow()).toBeNull()
  expect(getInteractionModal()).toBeNull()
}

describe('the Shipyard on the map', () => {
  describe('a visit', () => {
    test("puts the player's flag on a Shipyard nobody owns", async () => {
      const { user } = await setupApp()

      await visitShipyard(user)

      expect(readShipyardFlags()).toEqual(['Red player flag'])
    })

    test("changes an enemy's flag to the player's", async () => {
      const { user } = await setupApp(aShipyardScenario({ shipyard: aShipyard().ownedBy('blue') }))

      await visitShipyard(user)

      expect(readShipyardFlags()).toEqual(['Red player flag'])
    })

    test('opens the window with the cost of a boat', async () => {
      const { user } = await setupApp()

      await visitShipyard(user)

      expect(readShipyardCost().sort()).toEqual(['10 Wood', '1000 Gold'])
    })

    test('Space, for a hero standing on it, opens the window again', async () => {
      const { user } = await setupVisiting()
      await declineShip(user)

      await pressKey(user, '[Space]')

      expect(queryShipyardWindow()).toBeTruthy()
    })

    test("leaves it the player's after a reload", async () => {
      const eventLog = createMemoryEventLog()
      const { user } = await setupApp(aShipyardScenario(), { eventLog })
      await visitShipyard(user)

      await setupApp(aShipyardScenario(), { eventLog })

      expect(readShipyardFlags()).toEqual(['Red player flag'])
    })
  })

  describe('buying a boat', () => {
    test('takes 1000 gold and 10 wood', async () => {
      const { user } = await setupVisiting(
        aShipyardScenario({ resources: { GOLD_PILE: 5000, WOOD_PILE: 30 } })
      )

      await confirmShip(user)

      expectResourceTotal('Gold', 4000)
      expectResourceTotal('Wood', 20)
    })

    test('closes the window', async () => {
      const { user } = await setupVisiting()

      await confirmShip(user)

      expect(queryShipyardWindow()).toBeNull()
    })

    test.each([
      { tile: { x: 2, y: 2 }, rows: ['ggggggg', 'ggwwwww', 'ggwgggw', 'ggwwwww'] },
      { tile: { x: 6, y: 2 }, rows: ['ggggggg', 'ggwwwww', 'ggggggw', 'ggwwwww'] },
      { tile: { x: 2, y: 3 }, rows: ['ggggggg', 'ggwwwww', 'ggggggg', 'ggwwwww'] },
      { tile: { x: 6, y: 3 }, rows: ['ggggggg', 'ggwwwww', 'ggggggg', 'gggwwww'] },
      { tile: { x: 3, y: 3 }, rows: ['ggggggg', 'ggwwwww', 'ggggggg', 'gggwwwg'] },
      { tile: { x: 5, y: 3 }, rows: ['ggggggg', 'ggwwwww', 'ggggggg', 'ggggwwg'] },
      { tile: { x: 4, y: 3 }, rows: ['ggggggg', 'ggwwwww', 'ggggggg', 'ggggwgg'] },
      { tile: { x: 2, y: 1 }, rows: ['ggggggg', 'ggwwwww', 'ggggggg', 'ggggggg'] },
      { tile: { x: 6, y: 1 }, rows: ['ggggggg', 'gggwwww', 'ggggggg', 'ggggggg'] },
      { tile: { x: 3, y: 1 }, rows: ['ggggggg', 'gggwwwg', 'ggggggg', 'ggggggg'] },
      { tile: { x: 5, y: 1 }, rows: ['ggggggg', 'ggggwwg', 'ggggggg', 'ggggggg'] },
      { tile: { x: 4, y: 1 }, rows: ['ggggggg', 'ggggwgg', 'ggggggg', 'ggggggg'] }
    ])('the boat appears at $tile.x, $tile.y when that is the first water tile', async ({
      tile,
      rows
    }) => {
      const { user } = await setupApp(
        aShipyardScenario({ rows, shipyard: aRedShipyard(), heroTile: { x: 0, y: 0 } })
      )
      await clickTile(user, LEFT_SIDE.x, LEFT_SIDE.y)

      await confirmShip(user)

      expect(readBoatTiles()).toEqual([tile])
    })

    test('the hero boards it and sails away', async () => {
      const { user } = await setupVisiting()
      await confirmShip(user)

      await confirmMove(user, BOAT_TILE.x, BOAT_TILE.y)
      await endTurns(user, 1)
      await confirmMove(user, OPEN_WATER.x, OPEN_WATER.y)

      expectHeroAt(OPEN_WATER.x, OPEN_WATER.y)
      expect(readBoatTiles()).toEqual([OPEN_WATER])
    })

    test.each([
      { short: 'gold', resources: { GOLD_PILE: 999, WOOD_PILE: 10 } },
      { short: 'wood', resources: { GOLD_PILE: 1000, WOOD_PILE: 9 } }
    ])('with too little $short the build button is disabled', async ({ resources }) => {
      const { user } = await setupApp(aShipyardScenario({ resources }))

      await visitShipyard(user)

      expect(getBuildShipButton().disabled).toBe(true)
    })

    test('cancelling builds no boat and costs nothing', async () => {
      const { user } = await setupVisiting(
        aShipyardScenario({ resources: { GOLD_PILE: 5000, WOOD_PILE: 30 } })
      )

      await declineShip(user)

      expect(queryShipyardWindow()).toBeNull()
      expect(readBoatTiles()).toEqual([])
      expectResourceTotal('Gold', 5000)
      expectResourceTotal('Wood', 30)
    })

    test('the hero can walk on after cancelling', async () => {
      const { user } = await setupVisiting()
      await declineShip(user)

      await confirmMove(user, HERO_START.x, HERO_START.y)

      expectHeroAt(HERO_START.x, HERO_START.y)
    })

    test('a click on the map while the window is open does nothing', async () => {
      await setupVisiting()

      dispatchTileClick(HERO_START.x, HERO_START.y)

      expect(queryShipyardWindow()).toBeTruthy()
      expectNoPreview()
    })
  })

  describe('when no boat can be built', () => {
    const aBoatWaiting = () => aBoat().at(BOAT_TILE.x, BOAT_TILE.y)

    test('with a boat waiting, a visit says another cannot be built, though another tile is free', async () => {
      const { user } = await setupApp(aShipyardScenario({ others: [aBoatWaiting()] }))

      await visitShipyard(user)

      expect(readMessage()).toBe('Cannot build another boat')
      expect(readMessageTitle()).toBeNull()
      expect(queryShipyardWindow()).toBeNull()
    })

    test('with no water around it, a visit says the hero encounters an abandoned shipyard', async () => {
      const { user } = await setupApp(aShipyardScenario({ rows: NO_WATER }))

      await visitShipyard(user)

      expect(readMessage()).toBe(ABANDONED_ON_A_VISIT)
    })

    test('a visit changes the flag even then', async () => {
      const { user } = await setupApp(aShipyardScenario({ rows: NO_WATER }))

      await visitShipyard(user)

      expect(readShipyardFlags()).toEqual(['Red player flag'])
    })

    test('with no water around it, a click without a visit says it is abandoned', async () => {
      const { user } = await setupApp(
        aShipyardScenario({ rows: NO_WATER, shipyard: aRedShipyard() })
      )

      await clickTile(user, LEFT_SIDE.x, LEFT_SIDE.y)

      expect(readMessage()).toBe(ABANDONED)
    })

    test('with a boat waiting, a click without a visit says another cannot be built', async () => {
      const { user } = await setupApp(
        aShipyardScenario({ shipyard: aRedShipyard(), others: [aBoatWaiting()] })
      )

      await clickTile(user, LEFT_SIDE.x, LEFT_SIDE.y)

      expect(readMessage()).toBe('Cannot build another boat')
    })
  })

  describe('without a visit', () => {
    test.each([
      { side: 'left', tile: LEFT_SIDE },
      { side: 'right', tile: RIGHT_SIDE }
    ])("a click on the $side side of the player's own opens the window and the hero stays", async ({
      tile
    }) => {
      const { user } = await setupApp(aShipyardScenario({ shipyard: aRedShipyard() }))

      await clickTile(user, tile.x, tile.y)

      expect(queryShipyardWindow()).toBeTruthy()
      expectHeroAt(HERO_START.x, HERO_START.y)
    })

    test.each([
      { why: 'the way is blocked', scenario: { rows: ENTRANCE_WALLED_IN } },
      {
        why: 'the hero is at sea',
        scenario: {
          heroTile: OPEN_WATER,
          others: [aBoat().at(OPEN_WATER.x, OPEN_WATER.y)]
        }
      }
    ])('a click on its entrance opens the window when $why', async ({ scenario }) => {
      const { user } = await setupApp(aShipyardScenario({ shipyard: aRedShipyard(), ...scenario }))

      await clickTile(user, ENTRANCE.x, ENTRANCE.y)

      expect(queryShipyardWindow()).toBeTruthy()
    })

    test('a click on its entrance shows the route when the hero can get there', async () => {
      const { user } = await setupApp(aShipyardScenario({ shipyard: aRedShipyard() }))

      await clickTile(user, ENTRANCE.x, ENTRANCE.y)

      expectPreviewTargetAt(ENTRANCE.x, ENTRANCE.y)
      expect(queryShipyardWindow()).toBeNull()
    })

    test('a boat bought this way costs the same and appears on the water', async () => {
      const { user } = await setupApp(
        aShipyardScenario({
          shipyard: aRedShipyard(),
          resources: { GOLD_PILE: 5000, WOOD_PILE: 30 }
        })
      )
      await clickTile(user, LEFT_SIDE.x, LEFT_SIDE.y)

      await confirmShip(user)

      expectResourceTotal('Gold', 4000)
      expectResourceTotal('Wood', 20)
      expect(readBoatTiles()).toEqual([BOAT_TILE])
    })

    test.each([
      { owner: 'an enemy', shipyard: aShipyard().ownedBy('blue') },
      { owner: 'nobody', shipyard: aShipyard() }
    ])('a click on the side of a Shipyard of $owner does nothing', async ({ shipyard }) => {
      const { user } = await setupApp(aShipyardScenario({ shipyard }))

      await clickTile(user, LEFT_SIDE.x, LEFT_SIDE.y)

      expectNothingOpened()
    })

    test("with a town selected, a click on the player's own does nothing", async () => {
      const { user } = await setupApp(
        aShipyardScenario({
          rows: [...LAKE_ON_THE_RIGHT, ...LAND_FOR_A_TOWN],
          shipyard: aRedShipyard(),
          others: [aTown().named('Whitemoon').ownedByPlayer().at(4, 8)]
        })
      )
      await user.click(getTownInTownList('Whitemoon'))

      await clickTile(user, LEFT_SIDE.x, LEFT_SIDE.y)

      expectNothingOpened()
    })
  })
})
