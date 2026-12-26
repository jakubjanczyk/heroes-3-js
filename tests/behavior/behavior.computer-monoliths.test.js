// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import {
  expectHeroAt,
  expectResourceNotPresent,
  expectResourcePresent,
  getHeroEntity,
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
import {
  createMemoryEventLog,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import { loadAppStyles } from './app-styles.js'
import { closeResultsAndWait, queryBattleScreen } from './battle.utils.js'
import { aHero, aMine, aMonolith, aResource, aScenario } from './builders.js'
import { endTurn, playWithAutoCombat, RIGGED_CREATURES } from './computer-attack.utils.js'
import { GRASS, ROCK } from './terrain-codes.js'

const definitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  monsters: RIGGED_CREATURES,
  mines: readGameData('mines.json'),
  resources: {
    GOLD_PILE: { name: 'Gold', amount: 100, price: 1 },
    WOOD_PILE: { name: 'Wood', amount: 5, price: 250 },
    GEMS_PILE: { name: 'Gems', amount: 5, price: 500 }
  },
  monoliths: {
    ENTRANCE: { name: 'Entrance', set: 'RED', isEntrance: true, isExit: false },
    EXIT: { name: 'Exit', set: 'RED', isEntrance: false, isExit: true },
    TWO_WAY: { name: 'Two Way', set: 'GREEN', isEntrance: true, isExit: true }
  }
}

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

const PICKS_THE_FIRST = () => 0
const PICKS_THE_LAST = () => 0.99

const NO_SKILLS = { attack: 0, defense: 0, power: 1, knowledge: 1 }
const KNIGHTS = (count) => [{ creature: 'KNIGHT', count }]
const WEAKLINGS = (count) => [{ creature: 'WEAKLING', count }]

const at = (entity, { x, y }) => entity.at(x, y)

const aRedHero = (tile = FAR_CORNER, army = WEAKLINGS(1)) =>
  at(aHero().withPrimarySkills(NO_SKILLS).withArmy(army), tile)
const anotherRedHero = (tile, army) => aRedHero(tile, army).withId('hero-4').ownedBy('red')
const aBlueHero = (tile = START, army = KNIGHTS(5)) =>
  aRedHero(tile, army).withId('hero-2').ownedBy('blue')

const monolith = (id, type, tile) => at(aMonolith().withId(id).withType(type), tile)
const aTwoWayPair = ({ gate = GATE, farGate = FAR_GATE } = {}) => [
  monolith('gate', 'TWO_WAY', gate),
  monolith('far-gate', 'TWO_WAY', farGate)
]
const aOneWayPair = () => [
  monolith('entrance', 'ENTRANCE', GATE),
  monolith('exit', 'EXIT', FAR_GATE)
]

const aPile = (id, x, type = 'WOOD_PILE') => aResource().withId(id).withType(type).at(x, 3)

const tilesWithWallsAt = (...columns) =>
  Array.from({ length: WIDTH * HEIGHT }, (_, index) =>
    columns.includes(index % WIDTH) ? ROCK : GRASS
  )

function aWalledMap(redHeroTile, ...entities) {
  return aScenario()
    .withSize(WIDTH, HEIGHT)
    .withTiles(tilesWithWallsAt(WALL_X, SECOND_WALL_X))
    .withRockAround(redHeroTile.x, redHeroTile.y)
    .withEntities(aRedHero(redHeroTile), ...entities)
    .withDefinitions(definitions)
}

const aMapWith = (...entities) => aWalledMap(FAR_CORNER, ...entities)
const aFoggyMapWith = (...entities) => aMapWith(...entities).withFogOfWar(true)

function setupApp(scenario, { random = PICKS_THE_FIRST, ...options } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { random },
    ...options
  })
}

async function startBlueTurn(scenario, options) {
  const app = await setupApp(scenario, options)
  await endTurn(app.user)
  return app
}

const expectBlueHeroAt = ({ x, y }) => expectHeroAt(x, y, 'hero-2')
const blueHeroX = () => Number(getHeroEntity('hero-2').dataset.tileX)

describe('computer heroes through monoliths behavior', () => {
  describe('going for what lies beyond', () => {
    test("blue's hero goes through a Two Way monolith to a mine it can only reach that way, and flags it the same day", async () => {
      await startBlueTurn(aMapWith(aBlueHero(), ...aTwoWayPair(), aMine().withId('mine').at(34, 2)))

      expect(readOwnerFlags(getMineEntity('mine'))).toEqual(['Blue player flag'])
    })

    test("blue's hero goes through a One Way Entrance to a pile beyond its Exit", async () => {
      await startBlueTurn(aMapWith(aBlueHero(), ...aOneWayPair(), aPile('pile', 33)))

      expectResourceNotPresent('pile')
    })

    test("blue's hero reaches a monolith too far for one day on the next day, and goes through", async () => {
      const farFromBlue = { x: 2, y: 2 }
      const { user } = await startBlueTurn(
        aMapWith(
          aBlueHero(NEXT_TO_THE_WALL),
          ...aTwoWayPair({ gate: farFromBlue }),
          aPile('pile', 33)
        )
      )
      expect(blueHeroX()).toBeLessThan(WALL_X)

      await endTurn(user)

      expectResourceNotPresent('pile')
    })

    test("blue's hero takes a pile on its own side before one of the same worth farther away through the monolith", async () => {
      await startBlueTurn(
        aMapWith(aBlueHero(), ...aTwoWayPair(), aPile('near-pile', 19), aPile('far-pile', 37))
      )

      expectResourceNotPresent('near-pile')
      expectResourcePresent('far-pile')
    })

    test("with several exits, blue's hero takes a pile on its own side worth more than the exits' average, though less than the best of them", async () => {
      await startBlueTurn(
        aMapWith(
          aBlueHero(),
          ...aOneWayPair(),
          monolith('exit-to-nothing', 'EXIT', BEYOND_THE_SECOND_WALL),
          aPile('near-wood', 19),
          aPile('far-gems', 33, 'GEMS_PILE')
        ),
        { random: PICKS_THE_LAST }
      )

      expectResourceNotPresent('near-wood')
    })

    test("blue's hero leaves the monolith alone when there is nothing to go to beyond it", async () => {
      await startBlueTurn(aMapWith(aBlueHero(), ...aTwoWayPair()))

      expectBlueHeroAt(START)
    })

    test("blue's hero leaves the monolith alone when a stronger red hero could reach the pile beyond it next turn", async () => {
      await startBlueTurn(
        aMapWith(
          aBlueHero(),
          ...aTwoWayPair(),
          aPile('pile', 33),
          anotherRedHero({ x: 36, y: 3 }, KNIGHTS(50))
        )
      )

      expectBlueHeroAt(START)
    })

    test("blue's hero leaves the monolith alone when blue's other hero stands on its only exit", async () => {
      await startBlueTurn(
        aMapWith(
          aBlueHero(),
          aBlueHero(FAR_GATE, WEAKLINGS(1)).withId('hero-3'),
          ...aTwoWayPair(),
          aPile('pile', 33)
        )
      )

      expectBlueHeroAt(START)
    })
  })

  describe("an exit blue hasn't explored", () => {
    test("with nothing to go to, blue's hero goes through to see what is there", async () => {
      await startBlueTurn(aFoggyMapWith(aBlueHero(), ...aTwoWayPair()))

      expect(blueHeroX()).toBeGreaterThan(WALL_X)
    })

    test("blue's hero picks up the pile it finds on the other side", async () => {
      await startBlueTurn(aFoggyMapWith(aBlueHero(), ...aTwoWayPair(), aPile('pile', 33)))

      expectResourceNotPresent('pile')
    })

    test("blue's hero goes to a pile it knows of before trying the monolith", async () => {
      await startBlueTurn(aFoggyMapWith(aBlueHero(), ...aOneWayPair(), aPile('near-pile', 19)))

      expectResourceNotPresent('near-pile')
    })

    test("once through, blue's hero explores on from there instead of going back", async () => {
      await startBlueTurn(aFoggyMapWith(aBlueHero(), ...aTwoWayPair()))

      expect(blueHeroX()).toBeGreaterThan(WALL_X)
      expect(blueHeroX()).not.toBe(FAR_GATE.x)
    })
  })

  describe('an enemy hero on the exit', () => {
    test("blue's hero attacks a weaker red hero on the exit: the battle screen opens", async () => {
      await startBlueTurn(
        aMapWith(aBlueHero(), ...aTwoWayPair(), anotherRedHero(FAR_GATE, WEAKLINGS(1)))
      )

      expect(queryBattleScreen()).toBeTruthy()
    })

    test("after winning, blue's hero is still at the entrance, and the player's turn comes", async () => {
      const { user } = await startBlueTurn(
        aMapWith(aBlueHero(), ...aTwoWayPair(), anotherRedHero(FAR_GATE, WEAKLINGS(1)))
      )

      await playWithAutoCombat(user)
      await closeResultsAndWait(user)

      expectBlueHeroAt(GATE)
      expectCalendarDate({ month: 1, week: 1, day: 2 })
    })

    test("blue's hero leaves the monolith alone when the red hero on the exit is too strong for it", async () => {
      await startBlueTurn(
        aMapWith(
          aBlueHero(),
          ...aTwoWayPair(),
          aPile('pile', 33),
          anotherRedHero(FAR_GATE, KNIGHTS(50))
        )
      )

      expect(queryBattleScreen()).toBeNull()
      expectBlueHeroAt(START)
    })

    test("blue's hero runs into a red hero on an exit blue hasn't explored, however strong", async () => {
      await startBlueTurn(
        aFoggyMapWith(aBlueHero(), ...aTwoWayPair(), anotherRedHero(FAR_GATE, KNIGHTS(50)))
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
      aWalledMap(redHeroTile, aBlueHero(), ...aTwoWayPair(), aPile('pile', 27)).withFogOfWar(true)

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
