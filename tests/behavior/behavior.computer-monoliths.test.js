// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import {
  expectResourceNotPresent,
  expectResourcePresent,
  getMapViewCentreTile,
  getMineEntity,
  isTileExplored,
  readOwnerFlags
} from './adventure-map.utils.js'
import {
  clickEndTurn,
  expectCalendarDate,
  expectInteractionModalClosed
} from './adventure-panels.utils.js'
import { createMemoryEventLog, waitMs } from './app.utils.js'
import { loadAppStyles } from './app-styles.js'
import { closeResultsAndWait, queryBattleScreen } from './battle.utils.js'
import { aMine } from './builders.js'
import { endTurn, playWithAutoCombat } from './computer-attack.utils.js'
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
  setupApp,
  startBlueTurn,
  WEAKLINGS
} from './computer-monoliths.utils.js'

const WIDTH = 50
const HEIGHT = 4
const WALL_X = 20
const SECOND_WALL_X = 38

const START = { x: 15, y: 3 }
const GATE = { x: 12, y: 2 }
const FAR_GATE = { x: 30, y: 2 }
const BEYOND_THE_SECOND_WALL = { x: 44, y: 2 }
const NEXT_TO_THE_WALL = { x: 19, y: 3 }
const FAR_CORNER = { x: 0, y: 3 }

const PICKS_THE_LAST = () => 0.99

const aTwoWayPair = ({ gate = GATE } = {}) => aTwoWayPairAt(gate, FAR_GATE)
const aOneWayPair = () => aOneWayPairAt(GATE, FAR_GATE)

const aWalledMap = (redHeroTile, ...entities) =>
  aMapWithWalls({
    width: WIDTH,
    height: HEIGHT,
    walls: [WALL_X, SECOND_WALL_X],
    redHeroTile
  }).withEntities(aRedHero(redHeroTile, WEAKLINGS(1)), ...entities)

const aMapWith = (...entities) => aWalledMap(FAR_CORNER, ...entities)
const aFoggyMapWith = (...entities) => aMapWith(...entities).withFogOfWar(true)

describe('computer heroes through monoliths behavior', () => {
  describe('going for what lies beyond', () => {
    test("blue's hero goes through a Two Way monolith to a mine it can only reach that way, and flags it the same day", async () => {
      await startBlueTurn(
        aMapWith(aBlueHero(START), ...aTwoWayPair(), aMine().withId('mine').at(34, 2))
      )

      expect(readOwnerFlags(getMineEntity('mine'))).toEqual(['Blue player flag'])
    })

    test("blue's hero goes through a One Way Entrance to a pile beyond its Exit", async () => {
      await startBlueTurn(
        aMapWith(aBlueHero(START), ...aOneWayPair(), aPile('pile', { x: 33, y: 3 }))
      )

      expectResourceNotPresent('pile')
    })

    test("blue's hero reaches a monolith too far for one day on the next day, and goes through", async () => {
      const farFromBlue = { x: 2, y: 2 }
      const { user } = await startBlueTurn(
        aMapWith(
          aBlueHero(NEXT_TO_THE_WALL),
          ...aTwoWayPair({ gate: farFromBlue }),
          aPile('pile', { x: 33, y: 3 })
        )
      )
      expect(blueHeroX()).toBeLessThan(WALL_X)

      await endTurn(user)

      expectResourceNotPresent('pile')
    })

    test("blue's hero takes a pile on its own side before one of the same worth farther away through the monolith", async () => {
      await startBlueTurn(
        aMapWith(
          aBlueHero(START),
          ...aTwoWayPair(),
          aPile('near-pile', { x: 19, y: 3 }),
          aPile('far-pile', { x: 37, y: 3 })
        )
      )

      expectResourceNotPresent('near-pile')
      expectResourcePresent('far-pile')
    })

    test("with several exits, blue's hero takes a pile on its own side worth more than the exits' average, though less than the best of them", async () => {
      await startBlueTurn(
        aMapWith(
          aBlueHero(START),
          ...aOneWayPair(),
          monolith('exit-to-nothing', 'EXIT', BEYOND_THE_SECOND_WALL),
          aPile('near-wood', { x: 19, y: 3 }),
          aPile('far-gems', { x: 33, y: 3 }, 'GEMS_PILE')
        ),
        { random: PICKS_THE_LAST }
      )

      expectResourceNotPresent('near-wood')
    })

    test("blue's hero leaves the monolith alone when there is nothing to go to beyond it", async () => {
      await startBlueTurn(aMapWith(aBlueHero(START), ...aTwoWayPair()))

      expectBlueHeroAt(START)
    })

    test("blue's hero leaves the monolith alone when a stronger red hero could reach the pile beyond it next turn", async () => {
      await startBlueTurn(
        aMapWith(
          aBlueHero(START),
          ...aOneWayPair(),
          aPile('pile', { x: 33, y: 3 }),
          anotherRedHero({ x: 36, y: 3 }, KNIGHTS(50))
        )
      )

      expectBlueHeroAt(START)
    })

    test("blue's hero leaves the monolith alone when blue's other hero stands on its only exit", async () => {
      await startBlueTurn(
        aMapWith(
          aBlueHero(START),
          aBlueHero(FAR_GATE, WEAKLINGS(1)).withId('hero-3'),
          ...aTwoWayPair(),
          aPile('pile', { x: 33, y: 3 })
        )
      )

      expectBlueHeroAt(START)
    })
  })

  describe("an exit blue hasn't explored", () => {
    test("with nothing to go to, blue's hero goes through to see what is there", async () => {
      await startBlueTurn(aFoggyMapWith(aBlueHero(START), ...aTwoWayPair()))

      expect(blueHeroX()).toBeGreaterThan(WALL_X)
    })

    test("blue's hero picks up the pile it finds on the other side", async () => {
      await startBlueTurn(
        aFoggyMapWith(aBlueHero(START), ...aTwoWayPair(), aPile('pile', { x: 33, y: 3 }))
      )

      expectResourceNotPresent('pile')
    })

    test("blue's hero goes to a pile it knows of before trying the monolith", async () => {
      await startBlueTurn(
        aFoggyMapWith(aBlueHero(START), ...aOneWayPair(), aPile('near-pile', { x: 19, y: 3 }))
      )

      expectResourceNotPresent('near-pile')
    })

    test("once through, blue's hero explores on from there instead of going back", async () => {
      await startBlueTurn(aFoggyMapWith(aBlueHero(START), ...aTwoWayPair()))

      expect(blueHeroX()).toBeGreaterThan(WALL_X)
      expect(blueHeroX()).not.toBe(FAR_GATE.x)
    })
  })

  describe('an enemy hero on the exit', () => {
    test("blue's hero attacks a weaker red hero on the exit: the battle screen opens", async () => {
      await startBlueTurn(
        aMapWith(aBlueHero(START), ...aTwoWayPair(), anotherRedHero(FAR_GATE, WEAKLINGS(1)))
      )

      expect(queryBattleScreen()).toBeTruthy()
    })

    test("after winning, blue's hero is still at the entrance, and the player's turn comes", async () => {
      const { user } = await startBlueTurn(
        aMapWith(aBlueHero(START), ...aTwoWayPair(), anotherRedHero(FAR_GATE, WEAKLINGS(1)))
      )

      await playWithAutoCombat(user)
      await closeResultsAndWait(user)

      expectBlueHeroAt(GATE)
      expectCalendarDate({ month: 1, week: 1, day: 2 })
    })

    test("blue's hero leaves the monolith alone when the red hero on the exit is too strong for it", async () => {
      await startBlueTurn(
        aMapWith(
          aBlueHero(START),
          ...aOneWayPair(),
          aPile('pile', { x: 33, y: 3 }),
          anotherRedHero(FAR_GATE, KNIGHTS(50))
        )
      )

      expect(queryBattleScreen()).toBeNull()
      expectBlueHeroAt(START)
    })

    test("blue's hero runs into a red hero on an exit blue hasn't explored, however strong", async () => {
      await startBlueTurn(
        aFoggyMapWith(aBlueHero(START), ...aTwoWayPair(), anotherRedHero(FAR_GATE, KNIGHTS(50)))
      )

      expect(queryBattleScreen()).toBeTruthy()
    })
  })

  describe('what the player sees', () => {
    const STEP_MS = 100
    const JUST_OUT_MS = 2 * STEP_MS + STEP_MS / 2
    const STILL_RESTING_MS = 300
    const REST_OVER_MS = 400
    const BLUE_TURN_MS = 2000
    const FIVE_TILES_WIDE = { width: 160, height: 160 }

    const SEES_THE_GATE = { x: 7, y: 3 }
    const SEES_THE_FAR_GATE = { x: 35, y: 3 }
    const SEES_NEITHER = { x: 2, y: 3 }

    const aWatchedMap = (redHeroTile) =>
      aWalledMap(
        redHeroTile,
        aBlueHero(START),
        ...aTwoWayPair(),
        aPile('pile', { x: 27, y: 3 })
      ).withFogOfWar(true)

    const setupWatchedApp = (scenario, options) =>
      setupApp(scenario, {
        movementStepDelayMs: STEP_MS,
        viewportSize: FIVE_TILES_WIDE,
        ...options
      })

    async function watchBlueGoThrough(redHeroTile, options) {
      const app = await setupWatchedApp(aWatchedMap(redHeroTile), options)
      await loadAppStyles()
      await clickEndTurn(app.user)
      await waitMs(JUST_OUT_MS)
      return app
    }

    test("the player sees blue's hero go in: the map view moves to the exit, and the fog stays over it", async () => {
      await watchBlueGoThrough(SEES_THE_GATE)

      expect(getMapViewCentreTile().x).toBe(FAR_GATE.x)
      expect(isTileExplored(FAR_GATE.x, FAR_GATE.y)).toBe(false)
    })

    test('the map view rests at the exit before blue goes on', async () => {
      await watchBlueGoThrough(SEES_THE_GATE)

      await waitMs(STILL_RESTING_MS)
      expect(getMapViewCentreTile().x).toBe(FAR_GATE.x)
      expectBlueHeroAt(FAR_GATE)

      await waitMs(REST_OVER_MS)
      expect(getMapViewCentreTile().x).toBe(SEES_THE_GATE.x)
    })

    test("blue's hero coming out of the fog onto ground the player has explored is shown there", async () => {
      await watchBlueGoThrough(SEES_THE_FAR_GATE)

      expect(getMapViewCentreTile().x).toBe(FAR_GATE.x)
      expectBlueHeroAt(FAR_GATE)
    })

    test('when the player can see neither end, the map view stays where it was', async () => {
      await watchBlueGoThrough(SEES_NEITHER)

      expect(blueHeroX()).toBeGreaterThan(WALL_X)
      expect(getMapViewCentreTile().x).toBe(SEES_NEITHER.x)
    })

    test("no window opens for the player when blue's hero goes through", async () => {
      await watchBlueGoThrough(SEES_THE_GATE)

      expectBlueHeroAt(FAR_GATE)
      expectInteractionModalClosed()
    })

    test("after a reload during blue's turn, blue's hero goes on from where it came out", async () => {
      const eventLog = createMemoryEventLog()
      await watchBlueGoThrough(SEES_THE_GATE, { eventLog })
      expectBlueHeroAt(FAR_GATE)

      await setupWatchedApp(aWatchedMap(SEES_THE_GATE), { eventLog })
      await waitMs(BLUE_TURN_MS)

      expectResourceNotPresent('pile')
      expectCalendarDate({ month: 1, week: 1, day: 2 })
    })
  })
})
