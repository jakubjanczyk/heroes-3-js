// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { expectResourcePresent } from './adventure-map.utils.js'
import {
  aBlueHeroAtSea,
  aMapWith,
  aSeaMapWith,
  boatAt,
  INLAND,
  land,
  mineAt,
  water
} from './computer-boats.utils.js'
import {
  aBlueHero,
  anotherRedHero,
  aPile,
  aTwoWayPairAt,
  blueHeroX,
  expectBlueHeroAt,
  KNIGHTS,
  startBlueTurn
} from './computer-monoliths.utils.js'

const TILES_SAILED_A_DAY = 15
const NEAR_SHORE_WATER_X = 22
const FAR_SHORE_X = 28

const aStrongerRedHero = (tile) => anotherRedHero(tile, KNIGHTS(20))
const aStrongerRedHeroAtSea = (tile) => [aStrongerRedHero(tile), boatAt(tile).withId('red-boat')]
const fourRowsOf = (row) => new Array(4).fill(row)

describe('computer heroes and danger at sea behavior', () => {
  describe('an enemy in a boat', () => {
    test("given a stronger red hero in a boat who could land beside blue's hero when blue's turn comes then its hero stays on the shore", async () => {
      const onTheShore = { x: NEAR_SHORE_WATER_X - 1, y: 2 }

      await startBlueTurn(
        aSeaMapWith(aBlueHero(onTheShore), ...aStrongerRedHeroAtSea({ x: 25, y: 2 }))
      )

      expectBlueHeroAt(onTheShore)
    })

    test("given a mine across the water and a stronger red hero who could land on the far shore when blue's turn comes then its hero boards its boat", async () => {
      const boat = { x: 8, y: 2 }
      const besideTheFarShore = { x: 30, y: 2 }

      await startBlueTurn(
        aMapWith(
          fourRowsOf(land(8) + water(24) + land(8)),
          aBlueHero({ x: 5, y: 2 }),
          boatAt(boat),
          mineAt({ x: 36, y: 2 }),
          ...aStrongerRedHeroAtSea(besideTheFarShore)
        )
      )

      expectBlueHeroAt(boat)
    })
  })

  describe('an enemy ashore', () => {
    test("given a pile on the water beside a shore a stronger red hero can walk to when blue's turn comes then its hero at sea leaves the pile", async () => {
      await startBlueTurn(
        aSeaMapWith(
          ...aBlueHeroAtSea({ x: 25, y: 2 }),
          aPile('pile', { x: FAR_SHORE_X - 1, y: 2 }),
          aStrongerRedHero(INLAND)
        )
      )

      expectResourcePresent('pile')
    })

    test("given a stronger red hero who could come through a monolith to the shore beside blue's boat when blue's turn comes then its hero sails out of reach", async () => {
      const besideTheShore = { x: 18, y: 2 }

      await startBlueTurn(
        aMapWith(
          fourRowsOf(`${land(8)}xx${land(8)}${water(22)}`),
          ...aBlueHeroAtSea(besideTheShore),
          aStrongerRedHero({ x: 3, y: 2 }),
          ...aTwoWayPairAt({ x: 5, y: 1 }, { x: 14, y: 1 })
        )
      )

      expect(blueHeroX()).toBe(besideTheShore.x + 1)
    })
  })

  describe('fleeing by boat', () => {
    test("given a stronger red hero ashore beside blue's boat when blue's turn comes then its hero sails out of reach", async () => {
      await startBlueTurn(
        aSeaMapWith(
          ...aBlueHeroAtSea({ x: NEAR_SHORE_WATER_X, y: 2 }),
          aStrongerRedHero({ x: 19, y: 2 })
        )
      )

      expect(blueHeroX()).toBe(NEAR_SHORE_WATER_X + 1)
    })

    test("given a stronger red hero in a boat and open water behind when blue's turn comes then its hero sails out of reach", async () => {
      const CLIFFS = land(4) + 'x'.repeat(36)
      const red = { x: 10, y: 2 }

      await startBlueTurn(
        aMapWith(
          [CLIFFS, CLIFFS, land(4) + water(36), CLIFFS],
          ...aBlueHeroAtSea({ x: 15, y: 2 }),
          ...aStrongerRedHeroAtSea(red)
        )
      )

      expect(blueHeroX()).toBe(red.x + TILES_SAILED_A_DAY + 1)
    })

    test("given a stronger red hero in a boat and no safe water when blue's turn comes then its hero lands", async () => {
      const shoreX = 16

      await startBlueTurn(
        aMapWith(
          fourRowsOf(`${land(4)}xx${water(10)}${land(24)}`),
          ...aBlueHeroAtSea({ x: 14, y: 2 }),
          ...aStrongerRedHeroAtSea({ x: 8, y: 2 })
        )
      )

      expect(blueHeroX()).toBe(shoreX)
    })

    describe('from the end of a headland', () => {
      const LAST_LAND = { x: 21, y: 2 }
      const BOAT = { x: 22, y: 2 }
      const BLUE = { x: 17, y: 2 }
      const BESIDE_THE_HEADLAND = `${land(18)}xxxx${water(18)}`
      const HEADLAND = [
        BESIDE_THE_HEADLAND,
        BESIDE_THE_HEADLAND,
        land(22) + water(18),
        BESIDE_THE_HEADLAND
      ]
      const WHERE_RED_REACHES = {
        THE_BOAT: { x: 6, y: 2 },
        THE_LAST_LAND: { x: 5, y: 2 },
        ONE_TILE_SHORT_OF_THE_LAST_LAND: { x: 4, y: 2 }
      }

      const blueTurnWithRedAt = (red) =>
        startBlueTurn(aMapWith(HEADLAND, aBlueHero(BLUE), boatAt(BOAT), aStrongerRedHero(red)))

      test("given no safe land and a boat out of red's reach when blue's turn comes then its hero boards it", async () => {
        await blueTurnWithRedAt(WHERE_RED_REACHES.THE_LAST_LAND)

        expectBlueHeroAt(BOAT)
      })

      test("given a safe tile on land nearer than a boat when blue's turn comes then its hero walks there", async () => {
        await blueTurnWithRedAt(WHERE_RED_REACHES.ONE_TILE_SHORT_OF_THE_LAST_LAND)

        expectBlueHeroAt(LAST_LAND)
      })

      test("given no safe land and a boat in red's reach when blue's turn comes then its hero doesn't board it", async () => {
        await blueTurnWithRedAt(WHERE_RED_REACHES.THE_BOAT)

        expectBlueHeroAt(BLUE)
      })
    })
  })
})
