// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import {
  getLighthouseEntity,
  getShipyardEntity,
  readBoatTiles,
  readOwnerFlags
} from './adventure-map.utils.js'
import { createMemoryEventLog } from './app.utils.js'
import { aLighthouse, aShipyard, aTown } from './builders.js'
import { endTurn } from './computer-attack.utils.js'
import {
  aBlueHeroAtSea,
  aMapWith,
  aSeaMapWith,
  boatAt,
  expectMineOfBlue,
  INLAND,
  inTheFog,
  land,
  mineAt,
  playBlueTurns,
  START,
  water
} from './computer-boats.utils.js'
import {
  aBlueHero,
  aMapDrawnAs,
  anotherRedHero,
  aPile,
  aRedHero,
  blueHeroX,
  expectBlueHeroAt,
  KNIGHTS,
  setupApp,
  startBlueTurn,
  TOWN_BUILDING_WITH_WOOD,
  TOWN_WITH_NOTHING_TO_BUILD,
  WEAKLINGS
} from './computer-monoliths.utils.js'

const BLUE_FLAG = ['Blue player flag']

const AT_THE_SHORE = { x: 20, y: 1 }
const NEW_BOAT = { x: 22, y: 1 }

const shipyardAt = ({ x, y }) => aShipyard().at(x, y)
const aBlueShipyard = (tile) => shipyardAt(tile).ownedBy('blue')
const lighthouseAt = ({ x, y }) => aLighthouse().at(x, y)

const TOWN_ABOVE_THE_SHORE = { x: 10, y: 3 }
const TOWNS_NEW_BOAT = { x: 9, y: 5 }
const aTownMapWith = (townType, ...entities) =>
  aMapWith(
    [
      ...new Array(5).fill(land(24)),
      ...new Array(3).fill(water(24)),
      ...new Array(3).fill(land(24))
    ],
    aBlueHero({ x: 12, y: 4 }),
    aTown()
      .withType(townType)
      .ownedBy('blue')
      .withBuildings(['SHIPYARD'])
      .at(TOWN_ABOVE_THE_SHORE.x, TOWN_ABOVE_THE_SHORE.y),
    mineAt({ x: 10, y: 9 }),
    ...entities
  )

const EXPLORED_SIDE = 6
const aFoggyShore = (...entities) =>
  inTheFog(
    land(EXPLORED_SIDE) + water(20) + land(4),
    aBlueHero({ x: 3, y: 2 }),
    aBlueShipyard({ x: 4, y: 1 }),
    ...entities
  )
const NEW_BOAT_IN_THE_FOG = { x: EXPLORED_SIDE, y: 1 }

describe('computer heroes at Shipyards and Lighthouses behavior', () => {
  describe('flagging', () => {
    test.each([
      { whose: 'a Shipyard nobody owns', shipyard: shipyardAt(AT_THE_SHORE) },
      { whose: 'a red Shipyard', shipyard: shipyardAt(AT_THE_SHORE).ownedBy('red') }
    ])("given $whose when blue's turn comes then its hero flags it", async ({ shipyard }) => {
      await startBlueTurn(aSeaMapWith(aBlueHero(START), shipyard))

      expect(readOwnerFlags(getShipyardEntity())).toEqual(BLUE_FLAG)
    })

    test("given a Lighthouse nobody owns when blue's turn comes then its hero flags it", async () => {
      await startBlueTurn(aSeaMapWith(aBlueHero(START), lighthouseAt({ x: 12, y: 1 })))

      expect(readOwnerFlags(getLighthouseEntity())).toEqual(BLUE_FLAG)
    })

    test("given a Lighthouse on the water and a hero at sea when blue's turn comes then its hero flags it", async () => {
      await startBlueTurn(
        aSeaMapWith(...aBlueHeroAtSea({ x: 23, y: 2 }), lighthouseAt({ x: 26, y: 1 }))
      )

      expect(readOwnerFlags(getLighthouseEntity())).toEqual(BLUE_FLAG)
    })

    test("given a Shipyard with no water around it when blue's turn comes then its hero stays where it is", async () => {
      await startBlueTurn(aSeaMapWith(aBlueHero(START), shipyardAt({ x: 10, y: 1 })))

      expectBlueHeroAt(START)
    })
  })

  describe('buying a boat', () => {
    test("given a mine across the water and blue's own Shipyard when blue's turns pass then its hero sails over in a new boat and flags the mine", async () => {
      const { user } = await startBlueTurn(
        aSeaMapWith(aBlueHero(START), aBlueShipyard(AT_THE_SHORE), mineAt(INLAND))
      )
      expect(readBoatTiles()).toEqual([NEW_BOAT])
      expectBlueHeroAt(NEW_BOAT)

      await endTurn(user)
      await endTurn(user)

      expectMineOfBlue()
    })

    test("given a mine across the water and a Shipyard nobody owns when blue's turns pass then its hero flags the Shipyard and sails to the mine", async () => {
      await playBlueTurns(
        aSeaMapWith(aBlueHero(START), shipyardAt(AT_THE_SHORE), mineAt(INLAND)),
        4
      )

      expect(readOwnerFlags(getShipyardEntity())).toEqual(BLUE_FLAG)
      expectMineOfBlue()
    })

    test("given a mine across the water and a Shipyard in blue's town when blue's turns pass then its hero sails to the mine", async () => {
      const { user } = await startBlueTurn(aTownMapWith(TOWN_WITH_NOTHING_TO_BUILD))
      expectBlueHeroAt(TOWNS_NEW_BOAT)

      await endTurn(user)
      await endTurn(user)

      expectMineOfBlue()
    })

    test("given a Shipyard too far to board at today when blue's turns pass then the boat appears only on the day its hero boards it", async () => {
      const farFromTheShipyard = { x: 3, y: 2 }
      const { user } = await startBlueTurn(
        aSeaMapWith(aBlueHero(farFromTheShipyard), aBlueShipyard(AT_THE_SHORE), mineAt(INLAND))
      )
      expect(blueHeroX()).toBeGreaterThan(farFromTheShipyard.x)
      expect(readBoatTiles()).toEqual([])

      await endTurn(user)

      expect(readBoatTiles()).toEqual([NEW_BOAT])
      expectBlueHeroAt(NEW_BOAT)
    })

    test("given piles across the water worth more together than a boat when blue's turn comes then its hero buys one", async () => {
      await startBlueTurn(
        aSeaMapWith(
          aBlueHero(START),
          aBlueShipyard(AT_THE_SHORE),
          aPile('pile', INLAND, 'GEMS_PILE'),
          aPile('other-pile', { x: 35, y: 1 }, 'GEMS_PILE')
        )
      )

      expect(readBoatTiles()).toEqual([NEW_BOAT])
    })

    test("given its own side explored and nothing it knows of across when blue's turn comes then its hero buys a boat to explore", async () => {
      await startBlueTurn(aFoggyShore())

      expect(readBoatTiles()).toEqual([NEW_BOAT_IN_THE_FOG])
      expectBlueHeroAt(NEW_BOAT_IN_THE_FOG)
    })

    test('given a hero who has just bought a boat when the page reloads then they still sail to the mine', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aSeaMapWith(aBlueHero(START), aBlueShipyard(AT_THE_SHORE), mineAt(INLAND))
      await startBlueTurn(scenario, { eventLog })

      const { user } = await setupApp(scenario, { eventLog })
      expect(readBoatTiles()).toEqual([NEW_BOAT])
      await endTurn(user)
      await endTurn(user)

      expectMineOfBlue()
    })
  })

  describe('not buying', () => {
    test("given a single pile across the water when blue's turn comes then no boat is bought", async () => {
      await startBlueTurn(
        aSeaMapWith(
          aBlueHero(START),
          aBlueShipyard(AT_THE_SHORE),
          aPile('pile', INLAND, 'GEMS_PILE')
        )
      )

      expect(readBoatTiles()).toEqual([])
      expectBlueHeroAt(START)
    })

    test("given an empty boat its hero can board when blue's turn comes then no boat is bought", async () => {
      const emptyBoat = { x: 22, y: 3 }
      await startBlueTurn(
        aSeaMapWith(
          aBlueHero(START),
          aBlueShipyard(AT_THE_SHORE),
          boatAt(emptyBoat),
          mineAt(INLAND)
        )
      )

      expect(readBoatTiles()).toEqual([emptyBoat])
      expectBlueHeroAt(emptyBoat)
    })

    test("given two heroes and wood for one boat when blue's turns pass then only one boat is bought", async () => {
      await playBlueTurns(
        aSeaMapWith(
          aBlueHero(START),
          aBlueHero({ x: 17, y: 2 }).withId('hero-3'),
          aBlueShipyard(AT_THE_SHORE),
          mineAt({ x: 38, y: 2 })
        ),
        2
      )

      expect(readBoatTiles()).toHaveLength(1)
    })

    test("given a town that spends blue's wood on a building when blue's turn comes then no boat is bought", async () => {
      await startBlueTurn(aTownMapWith(TOWN_BUILDING_WITH_WOOD))

      expect(readBoatTiles()).toEqual([])
    })

    test("given unexplored land on its own side when blue's turn comes then its hero explores it and buys no boat", async () => {
      const start = { x: 27, y: 2 }
      await startBlueTurn(
        inTheFog(land(30) + water(20) + land(4), aBlueHero(start), aBlueShipyard({ x: 28, y: 1 }))
      )

      expect(blueHeroX()).toBeLessThan(start.x)
      expect(readBoatTiles()).toEqual([])
    })

    test("given another blue hero at sea and nothing known across when blue's turn comes then no boat is bought to explore", async () => {
      const farOut = { x: 14, y: 1 }
      await startBlueTurn(aFoggyShore(aBlueHero(farOut).withId('hero-3'), boatAt(farOut)))

      expect(readBoatTiles()).toHaveLength(1)
    })

    test("given a stronger red hero who could reach the new boat next turn when blue's turn comes then no boat is bought", async () => {
      const outOfRedsReach = { x: 6, y: 0 }
      const redCorner = { x: 39, y: 5 }
      await startBlueTurn(
        aMapDrawnAs(
          [land(40), land(40), water(40), water(40), land(40), land(40)],
          redCorner
        ).withEntities(
          aRedHero(redCorner, WEAKLINGS(1)),
          aBlueHero(outOfRedsReach),
          aBlueShipyard({ x: 16, y: 1 }),
          aPile('pile', { x: 14, y: 5 }, 'GEMS_PILE'),
          aPile('other-pile', { x: 16, y: 5 }, 'GEMS_PILE'),
          anotherRedHero({ x: 28, y: 0 }, KNIGHTS(50))
        )
      )

      expect(readBoatTiles()).toEqual([])
      expectBlueHeroAt(outOfRedsReach)
    })
  })
})
