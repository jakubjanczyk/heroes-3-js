// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import {
  expectBoatAt,
  expectHeroAt,
  expectMonsterPresent,
  expectResourceNotPresent,
  expectResourcePresent,
  getMineEntity,
  readOwnerFlags
} from './adventure-map.utils.js'
import { createMemoryEventLog } from './app.utils.js'
import { queryBattleScreen } from './battle.utils.js'
import { aBoat, aMine, aMonster } from './builders.js'
import { endTurn } from './computer-attack.utils.js'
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
  WEAKLINGS
} from './computer-monoliths.utils.js'

const TWO_SHORES = new Array(4).fill('ggggggggggggggggggggggwwwwwwgggggggggggg')
const WALL_X = 30
const WALL_BEHIND_THE_FAR_SHORE = TWO_SHORES.map(
  (row) => `${row.slice(0, WALL_X)}x${row.slice(WALL_X + 1)}`
)

const RED_CORNER = { x: 0, y: 3 }
const START = { x: 18, y: 2 }
const BOAT = { x: 22, y: 2 }
const AT_SEA = { x: 25, y: 2 }
const FAR_SHORE_X = 28
const INLAND = { x: 33, y: 2 }

const boatAt = ({ x, y }) => aBoat().at(x, y)
const mineAt = ({ x, y }) => aMine().withId('mine').at(x, y)
const aBlueHeroAtSea = (tile) => [aBlueHero(tile), boatAt(tile)]

const aMapWith = (rows, ...entities) =>
  aMapDrawnAs(rows, RED_CORNER).withEntities(aRedHero(RED_CORNER, WEAKLINGS(1)), ...entities)

const aSeaMapWith = (...entities) => aMapWith(TWO_SHORES, ...entities)

async function playBlueTurns(scenario, turns, options) {
  const app = await startBlueTurn(scenario, options)
  for (let turn = 2; turn <= turns; turn += 1) {
    await endTurn(app.user)
  }
  return app
}

const expectMineOfBlue = () =>
  expect(readOwnerFlags(getMineEntity('mine'))).toEqual(['Blue player flag'])

describe('computer heroes in boats behavior', () => {
  describe('going across', () => {
    test("given a mine across the water and an empty boat at the shore when blue's turns pass then its hero sails there, lands and flags the mine", async () => {
      await playBlueTurns(aSeaMapWith(aBlueHero(START), boatAt(BOAT), mineAt(INLAND)), 3)

      expectMineOfBlue()
    })

    test("given a boat too far to reach in one day when blue's turns pass then its hero gets to it on the next day and boards it", async () => {
      const farFromTheBoat = { x: 3, y: 2 }
      const { user } = await startBlueTurn(
        aSeaMapWith(aBlueHero(farFromTheBoat), boatAt(BOAT), mineAt(INLAND))
      )
      expect(blueHeroX()).toBeGreaterThan(farFromTheBoat.x)
      expect(blueHeroX()).toBeLessThan(BOAT.x)

      await endTurn(user)

      expectBlueHeroAt(BOAT)
    })

    test("given a pickup on the water when blue's turns pass then its hero boards the boat and takes it", async () => {
      await playBlueTurns(aSeaMapWith(aBlueHero(START), boatAt(BOAT), aPile('pile', AT_SEA)), 2)

      expectResourceNotPresent('pile')
    })

    test("given a weaker red hero across the water when blue's turns pass then its hero lands and attacks them", async () => {
      await playBlueTurns(
        aSeaMapWith(aBlueHero(START), boatAt(BOAT), anotherRedHero(INLAND, WEAKLINGS(1))),
        3
      )

      expect(queryBattleScreen()).toBeTruthy()
    })

    test("given a pile on its own side and one of the same worth across when blue's turn comes then its hero takes the one on its own side", async () => {
      await startBlueTurn(
        aSeaMapWith(
          aBlueHero(START),
          boatAt(BOAT),
          aPile('near-pile', { x: 8, y: 2 }),
          aPile('far-pile', INLAND)
        )
      )

      expectResourceNotPresent('near-pile')
      expectResourcePresent('far-pile')
    })

    test("given mountains between the near shore and the mine when blue's turns pass then its hero lands on the shore the mine can be reached from", async () => {
      const beyondTheMountains = 31
      const { user } = await playBlueTurns(
        aMapWith(
          [
            'ggggggggggggggggggggggwwwwwwwwwwwwwwwwww',
            'ggggggggggggggggggggggwwwwwwggxggggggggg',
            'ggggggggggggggggggggggwwwwwwggxggggggggg',
            'ggggggggggggggggggggggwwwwwwggxggggggggg'
          ],
          aBlueHero(START),
          boatAt(BOAT),
          mineAt({ x: 35, y: 2 })
        ),
        2
      )
      expect(blueHeroX()).toBeGreaterThanOrEqual(beyondTheMountains)

      await endTurn(user)

      expectMineOfBlue()
    })
  })

  describe('staying ashore', () => {
    test("given nothing to go to across the water when blue's turn comes then its hero leaves the boat alone", async () => {
      await startBlueTurn(aSeaMapWith(aBlueHero(START), boatAt(BOAT)))

      expectBlueHeroAt(START)
    })

    test("given a mine across the water that no shore leads to when blue's turn comes then its hero leaves the boat alone", async () => {
      await startBlueTurn(
        aMapWith(WALL_BEHIND_THE_FAR_SHORE, aBlueHero(START), boatAt(BOAT), mineAt(INLAND))
      )

      expectBlueHeroAt(START)
    })

    test("given a stronger red hero who could reach the boat next turn when blue's turn comes then its hero doesn't board it", async () => {
      const northShore = 'gggggggggggggggggggggggggggggggggggggggg'
      const channel = 'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww'
      const southShore = northShore
      const outOfRedsReach = { x: 6, y: 0 }
      const inRedsReach = { x: 14, y: 2 }
      const red = { x: 28, y: 0 }
      const redCorner = { x: 39, y: 5 }

      await startBlueTurn(
        aMapDrawnAs(
          [northShore, northShore, channel, channel, southShore, southShore],
          redCorner
        ).withEntities(
          aRedHero(redCorner, WEAKLINGS(1)),
          aBlueHero(outOfRedsReach),
          boatAt(inRedsReach),
          aPile('pile', { x: 14, y: 5 }),
          anotherRedHero(red, KNIGHTS(50))
        )
      )

      expectBlueHeroAt(outOfRedsReach)
    })

    test("given two blue heroes and one boat when blue's turn comes then only one of them boards it", async () => {
      const otherStart = { x: 17, y: 1 }
      await startBlueTurn(
        aSeaMapWith(
          aBlueHero(START),
          aBlueHero(otherStart).withId('hero-3'),
          boatAt(BOAT),
          mineAt(INLAND)
        )
      )

      expectBlueHeroAt(BOAT)
      expectHeroAt(otherStart.x, otherStart.y, 'hero-3')
    })
  })

  describe('at sea', () => {
    test("given a hero who starts at sea and a pile inland when blue's turns pass then they land and take it", async () => {
      await playBlueTurns(aSeaMapWith(...aBlueHeroAtSea(AT_SEA), aPile('pile', INLAND)), 2)

      expectResourceNotPresent('pile')
    })

    test("given a monster too strong for the hero beside the nearest shore tile when blue's turns pass then they land out of its reach", async () => {
      const outOfItsReach = { x: FAR_SHORE_X, y: 0 }
      await startBlueTurn(
        aSeaMapWith(
          ...aBlueHeroAtSea(AT_SEA),
          aMonster()
            .withType('KNIGHT')
            .withCount(50)
            .at(FAR_SHORE_X + 1, AT_SEA.y),
          aPile('pile', INLAND)
        )
      )

      expectBlueHeroAt(outOfItsReach)
      expectMonsterPresent()
    })

    test("given a hero at sea with unexplored land on both shores when blue's turn comes then they land where they see the most", async () => {
      const midway = { x: 6, y: 1 }
      const shoreOfTheWideLand = 9
      const redTile = { x: 29, y: 3 }
      const narrowLandWideLand = new Array(4).fill('ggggwwwwwggggggggggggggggggggg')

      await startBlueTurn(
        aMapDrawnAs(narrowLandWideLand, redTile)
          .withFogOfWar(true)
          .withEntities(aRedHero(redTile, WEAKLINGS(1)), ...aBlueHeroAtSea(midway))
      )

      expect(blueHeroX()).toBe(shoreOfTheWideLand)
    })

    test('given a hero at sea when the page reloads then they still land and take the pile', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aSeaMapWith(aBlueHero(START), boatAt(BOAT), aPile('pile', INLAND))
      await startBlueTurn(scenario, { eventLog })
      expectBlueHeroAt(BOAT)
      expectBoatAt(BOAT.x, BOAT.y)

      const { user } = await setupApp(scenario, { eventLog })
      await endTurn(user)
      await endTurn(user)

      expectResourceNotPresent('pile')
    })
  })
})
