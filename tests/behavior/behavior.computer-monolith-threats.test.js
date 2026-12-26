// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { expectResourceNotPresent, expectResourcePresent } from './adventure-map.utils.js'
import { aTown } from './builders.js'
import {
  aBlueHero,
  aMapWithWalls,
  anotherRedHero,
  aOneWayPairAt,
  aPile,
  aRedHero,
  aTwoWayPairAt,
  blueHeroX,
  expectBlueHeroAt,
  KNIGHTS,
  monolith,
  startBlueTurn,
  WEAKLINGS
} from './computer-monoliths.utils.js'

const WIDTH = 60
const DAY_IN_TILES = 16
const WALL_X = 21
const SECOND_WALL_X = 38

const inRow = (x, y = 0) => ({ x, y })
const GATE = inRow(2)
const FAR_GATE = inRow(22)

const aStrongRedHero = (tile) => anotherRedHero(tile, KNIGHTS(50))
const aWeakRedHero = (tile) => anotherRedHero(tile, KNIGHTS(2))

const aMap = ({ height, walls, redHeroTile }, entities) =>
  aMapWithWalls({ width: WIDTH, height, walls, redHeroTile }).withEntities(
    aRedHero(redHeroTile, WEAKLINGS(1)),
    ...entities
  )

const aRowWith = (...entities) =>
  aMap({ height: 1, walls: [WALL_X, SECOND_WALL_X], redHeroTile: inRow(0) }, entities)

describe('computer heroes and the threats through monoliths behavior', () => {
  describe("a red hero's reach", () => {
    const RED_SIX_STEPS_FROM_THE_FAR_GATE = inRow(28)
    const LAST_TILE_IN_REACH = GATE.x + DAY_IN_TILES - 6

    test("blue's hero keeps away from a stronger red hero that could reach it next turn through a Two Way monolith", async () => {
      await startBlueTurn(
        aRowWith(
          aBlueHero(inRow(10)),
          ...aTwoWayPairAt(GATE, FAR_GATE),
          aStrongRedHero(RED_SIX_STEPS_FROM_THE_FAR_GATE)
        )
      )

      expect(blueHeroX()).toBe(LAST_TILE_IN_REACH + 1)
    })

    test("blue's hero keeps away from a stronger red hero that could reach it through a One Way Entrance", async () => {
      await startBlueTurn(
        aRowWith(
          aBlueHero(inRow(10)),
          ...aOneWayPairAt(FAR_GATE, GATE),
          aStrongRedHero(RED_SIX_STEPS_FROM_THE_FAR_GATE)
        )
      )

      expect(blueHeroX()).toBe(LAST_TILE_IN_REACH + 1)
    })

    test("blue's hero keeps away from a stronger red hero standing on a monolith, though stepping off and on again would leave red too few movement points", async () => {
      const wholeDayFromTheGate = GATE.x + DAY_IN_TILES
      await startBlueTurn(
        aRowWith(
          aBlueHero(inRow(wholeDayFromTheGate - 1)),
          ...aTwoWayPairAt(GATE, FAR_GATE),
          aStrongRedHero(FAR_GATE)
        )
      )

      expect(blueHeroX()).toBe(wholeDayFromTheGate + 1)
    })

    test("with several exits, blue's hero keeps away from one red might come out at", async () => {
      await startBlueTurn(
        aRowWith(
          aBlueHero(inRow(10)),
          monolith('entrance', 'ENTRANCE', FAR_GATE),
          monolith('exit-far-from-blue', 'EXIT', inRow(45)),
          monolith('exit-near-blue', 'EXIT', GATE),
          monolith('other-exit-far-from-blue', 'EXIT', inRow(50)),
          aStrongRedHero(RED_SIX_STEPS_FROM_THE_FAR_GATE)
        )
      )

      expect(blueHeroX()).toBe(LAST_TILE_IN_REACH + 1)
    })

    test("blue's hero leaves alone a pile on its own side that a stronger red hero could reach through a monolith", async () => {
      await startBlueTurn(
        aRowWith(
          aBlueHero(inRow(14)),
          ...aTwoWayPairAt(GATE, FAR_GATE),
          aPile('pile', inRow(8)),
          aStrongRedHero(RED_SIX_STEPS_FROM_THE_FAR_GATE)
        )
      )

      expectResourcePresent('pile')
    })

    test("blue's hero takes a pile too far from the exit for what red's day has left", async () => {
      await startBlueTurn(
        aRowWith(
          aBlueHero(inRow(14)),
          ...aTwoWayPairAt(GATE, FAR_GATE),
          aPile('pile', inRow(LAST_TILE_IN_REACH + 1)),
          aStrongRedHero(RED_SIX_STEPS_FROM_THE_FAR_GATE)
        )
      )

      expectResourceNotPresent('pile')
    })

    test("blue's hero takes its pile when red hasn't explored the monolith's exit", async () => {
      const redPlayersHero = inRow(0)
      const pileRedSees = inRow(5, 1)
      const exitRedDoesNotSee = inRow(6)
      const blueLookout = aBlueHero(inRow(31), WEAKLINGS(1)).withId('hero-3')
      await startBlueTurn(
        aMap({ height: 2, walls: [WALL_X, 30, 32], redHeroTile: redPlayersHero }, [
          aBlueHero(inRow(8, 1)),
          blueLookout,
          ...aTwoWayPairAt(exitRedDoesNotSee, inRow(24)),
          aPile('pile', pileRedSees),
          aStrongRedHero(inRow(26))
        ]).withFogOfWar(true)
      )

      expectResourceNotPresent('pile')
    })

    test("blue's hero takes its pile when blue's other hero stands on the only exit", async () => {
      const nextToThePile = inRow(9)
      await startBlueTurn(
        aRowWith(
          aBlueHero(inRow(14)),
          aBlueHero(GATE, WEAKLINGS(1)).withId('hero-3'),
          ...aTwoWayPairAt(GATE, FAR_GATE),
          aPile('pile', inRow(8)),
          aStrongRedHero(RED_SIX_STEPS_FROM_THE_FAR_GATE)
        )
      )

      expectBlueHeroAt(nextToThePile)
    })
  })

  describe('keeping away through a monolith', () => {
    const NEXT_TO_THE_WALL = inRow(WALL_X - 1)
    const BLUE = inRow(17)
    const RED_REACHING_THE_WHOLE_SIDE = inRow(8)
    const RED_STEPS_LEFT_AT_THE_EXIT = 4

    test("with no safe tile on its own side, blue's hero goes through and stops out of red's reach", async () => {
      await startBlueTurn(
        aRowWith(
          aBlueHero(BLUE),
          ...aTwoWayPairAt(NEXT_TO_THE_WALL, FAR_GATE),
          aStrongRedHero(RED_REACHING_THE_WHOLE_SIDE)
        )
      )

      expect(blueHeroX()).toBe(FAR_GATE.x + RED_STEPS_LEFT_AT_THE_EXIT + 1)
    })

    test("blue's hero walks to a safe tile nearer than the way through", async () => {
      const red = inRow(2)
      await startBlueTurn(
        aRowWith(
          aBlueHero(inRow(14)),
          ...aTwoWayPairAt(NEXT_TO_THE_WALL, FAR_GATE),
          aStrongRedHero(red)
        )
      )

      expect(blueHeroX()).toBe(red.x + DAY_IN_TILES + 1)
    })

    test("blue's hero doesn't go through when one of the exits leaves it in red's reach", async () => {
      const smallRoom = { from: SECOND_WALL_X, exit: inRow(40), to: 43 }
      await startBlueTurn(
        aMap({ height: 1, walls: [WALL_X, smallRoom.from, smallRoom.to], redHeroTile: inRow(0) }, [
          aBlueHero(BLUE),
          ...aOneWayPairAt(NEXT_TO_THE_WALL, FAR_GATE),
          monolith('exit-to-small-room', 'EXIT', smallRoom.exit),
          aStrongRedHero(RED_REACHING_THE_WHOLE_SIDE)
        ])
      )

      expectBlueHeroAt(BLUE)
    })

    test("blue's hero doesn't go through to an exit blue hasn't explored", async () => {
      const wall = 16
      const tileRedDoesNotSee = inRow(wall - 1, 1)
      await startBlueTurn(
        aMap({ height: 2, walls: [wall], redHeroTile: inRow(0) }, [
          aBlueHero(inRow(12, 1)),
          ...aTwoWayPairAt(inRow(13), inRow(40)),
          aStrongRedHero(inRow(9, 1))
        ]).withFogOfWar(true)
      )

      expectBlueHeroAt(tileRedDoesNotSee)
    })
  })

  describe('going back to defend a town', () => {
    const START = { x: 15, y: 3 }
    const TOWN_BEYOND = { x: 36, y: 2 }
    const RED_NEAR_THE_TOWN_BEYOND = { x: 44, y: 2 }
    const ENTRANCE = { x: 12, y: 2 }
    const EXIT = { x: 30, y: 2 }

    const aBlueTown = ({ x, y }) => aTown().withId('town-1').ownedBy('blue').at(x, y)
    const aTownMapWith = (...entities) =>
      aMap({ height: 4, walls: [WALL_X, 50], redHeroTile: { x: 0, y: 3 } }, entities)

    test("blue's hero goes through a monolith into its town that a red hero could take next turn", async () => {
      await startBlueTurn(
        aTownMapWith(
          aBlueHero(START),
          aBlueTown(TOWN_BEYOND),
          ...aTwoWayPairAt(ENTRANCE, EXIT),
          aPile('pile', { x: 17, y: 3 }),
          aWeakRedHero(RED_NEAR_THE_TOWN_BEYOND)
        )
      )

      expectBlueHeroAt(TOWN_BEYOND)
      expectResourcePresent('pile')
    })

    test("blue's hero goes back to its town that a red hero could reach only through a monolith", async () => {
      const town = { x: 7, y: 2 }
      await startBlueTurn(
        aTownMapWith(
          aBlueHero({ x: 17, y: 3 }),
          aBlueTown(town),
          ...aTwoWayPairAt(ENTRANCE, EXIT),
          aPile('pile', { x: 19, y: 3 }),
          aWeakRedHero({ x: 33, y: 2 })
        )
      )

      expectBlueHeroAt(town)
      expectResourcePresent('pile')
    })

    test("blue's hero goes on to its pile when its town is too far for today even through the monolith", async () => {
      await startBlueTurn(
        aTownMapWith(
          aBlueHero({ x: 5, y: 3 }),
          aBlueTown({ x: 40, y: 2 }),
          ...aTwoWayPairAt(ENTRANCE, EXIT),
          aPile('pile', { x: 3, y: 3 }),
          aWeakRedHero({ x: 47, y: 2 })
        )
      )

      expectResourceNotPresent('pile')
    })

    test("blue's hero goes on to its pile when only one of the exits is near enough to its town", async () => {
      await startBlueTurn(
        aTownMapWith(
          aBlueHero(START),
          aBlueTown(TOWN_BEYOND),
          ...aOneWayPairAt(ENTRANCE, EXIT),
          monolith('exit-behind-the-wall', 'EXIT', { x: 55, y: 2 }),
          aPile('pile', { x: 17, y: 3 }),
          aWeakRedHero(RED_NEAR_THE_TOWN_BEYOND)
        )
      )

      expectResourceNotPresent('pile')
    })
  })
})
