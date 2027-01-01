// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import {
  expectResourceNotPresent,
  expectResourcePresent,
  getHeroEntity,
  getMineEntity,
  readBoatTiles,
  readOwnerFlags
} from './adventure-map.utils.js'
import { expectInteractionModalClosed } from './adventure-panels.utils.js'
import { createMemoryEventLog } from './app.utils.js'
import { aGarrison, aShipyard } from './builders.js'
import { endTurn } from './computer-attack.utils.js'
import {
  aBlueCaster,
  aMapWith,
  boatAt,
  expectMineOfBlue,
  inTheFog,
  land,
  mineAt,
  playBlueTurns,
  water
} from './computer-boats.utils.js'
import {
  anotherRedHero,
  aPile,
  blueHeroX,
  expectBlueHeroAt,
  KNIGHTS,
  setupApp,
  startBlueTurn
} from './computer-monoliths.utils.js'

const MAP_ROWS = 4
const ONE_CAST = 12

const NEAR_SHORE = { x: 9, y: 1 }
const FAR_SHORE_X = 14
const MINE_ACROSS = { x: 16, y: 1 }
const NARROW_WATER = land(10) + water(4) + land(26)

const WIDE_WATER = land(10) + water(18) + land(12)
const MINE_ACROSS_WIDE_WATER = { x: 32, y: 1 }

const aWaterWalker = (tile, options) => aBlueCaster(tile, { spells: ['WATER_WALK'], ...options })
const aWalkerWhoSummonsBoats = (tile) =>
  aWaterWalker(tile, { water: 'EXPERT', spells: ['WATER_WALK', 'SUMMON_BOAT'] })

const aMapOf = (row, ...entities) => aMapWith(new Array(MAP_ROWS).fill(row), ...entities)

const blueHeroY = () => Number(getHeroEntity('hero-2').dataset.tileY)
const expectMineOfNobody = () => expect(readOwnerFlags(getMineEntity('mine'))).toEqual([])

describe('computer heroes walking on water behavior', () => {
  describe('casting it', () => {
    test("given a mine across narrow water when blue's turn comes then its hero crosses on foot and flags it the same day", async () => {
      await startBlueTurn(aMapOf(NARROW_WATER, aWaterWalker(NEAR_SHORE), mineAt(MINE_ACROSS)))

      expectMineOfBlue()
    })

    test("given a shore too far to cross from today when blue's turns pass then its hero walks to the shore and crosses the next day", async () => {
      const shoreX = 15
      const { user } = await startBlueTurn(
        aMapOf(
          land(shoreX + 1) + water(4) + land(20),
          aWaterWalker({ x: 2, y: 1 }),
          mineAt({ x: 22, y: 1 })
        )
      )
      expect(blueHeroX()).toBe(shoreX)

      await endTurn(user)

      expectMineOfBlue()
    })

    test("given a mine more than a day's walk past the far shore when blue's turns pass then its hero crosses on the first day and flags it on the next", async () => {
      const { user } = await startBlueTurn(
        aMapOf(NARROW_WATER, aWaterWalker(NEAR_SHORE), mineAt({ x: 35, y: 1 }))
      )
      expect(blueHeroX()).toBeGreaterThanOrEqual(FAR_SHORE_X)
      expectMineOfNobody()

      await endTurn(user)

      expectMineOfBlue()
    })

    test("given its own side explored and unexplored land across when blue's turn comes then its hero crosses to explore", async () => {
      await startBlueTurn(inTheFog(land(6) + water(3) + land(20), aWaterWalker({ x: 4, y: 1 })))

      expect(blueHeroX()).toBeGreaterThanOrEqual(9)
    })

    test("given two lakes on the way to a pile when blue's turn comes then its hero crosses both for one cast", async () => {
      await startBlueTurn(
        aMapOf(
          land(6) + water(3) + land(2) + water(3) + land(10),
          aWaterWalker({ x: 5, y: 1 }).withSpellPoints(ONE_CAST),
          aPile('pile', { x: 15, y: 1 })
        )
      )

      expectResourceNotPresent('pile')
    })

    test("given a hero who also knows Summon Boat when blue's turn comes then they cross on foot and no boat comes", async () => {
      await startBlueTurn(
        aMapOf(NARROW_WATER, aWalkerWhoSummonsBoats(NEAR_SHORE), mineAt(MINE_ACROSS))
      )

      expectMineOfBlue()
      expect(readBoatTiles()).toEqual([])
    })

    test("given blue's own Shipyard when blue's turn comes then its hero crosses on foot and no boat is bought", async () => {
      await startBlueTurn(
        aMapOf(
          NARROW_WATER,
          aWaterWalker(NEAR_SHORE),
          aShipyard().at(8, 3).ownedBy('blue'),
          mineAt(MINE_ACROSS)
        )
      )

      expectMineOfBlue()
      expect(readBoatTiles()).toEqual([])
    })

    test('given a hero who has walked to the shore when the page reloads then they still cross the next day', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aMapOf(
        land(16) + water(4) + land(20),
        aWaterWalker({ x: 2, y: 1 }),
        mineAt({ x: 22, y: 1 })
      )
      await startBlueTurn(scenario, { eventLog })

      const { user } = await setupApp(scenario, { eventLog })
      await endTurn(user)

      expectMineOfBlue()
    })
  })

  describe('not casting it', () => {
    test("given a pile on its own side when blue's turn comes then its hero takes it before crossing", async () => {
      await startBlueTurn(
        aMapOf(
          NARROW_WATER,
          aWaterWalker(NEAR_SHORE),
          aPile('near-pile', { x: 1, y: 1 }),
          aPile('far-pile', { x: 15, y: 1 })
        )
      )

      expectResourceNotPresent('near-pile')
      expectResourcePresent('far-pile')
    })

    test("given an empty boat its hero can board when blue's turn comes then they board it", async () => {
      const emptyBoat = { x: 10, y: 2 }
      await startBlueTurn(
        aMapOf(NARROW_WATER, aWaterWalker(NEAR_SHORE), boatAt(emptyBoat), mineAt(MINE_ACROSS))
      )

      expectBlueHeroAt(emptyBoat)
    })

    test("given a mine its hero can walk to around the water when blue's turn comes then they walk around", async () => {
      const bridgeY = 13
      await startBlueTurn(
        aMapWith(
          [...new Array(bridgeY).fill(NARROW_WATER), land(40)],
          aWaterWalker(NEAR_SHORE),
          mineAt(MINE_ACROSS)
        )
      )

      expectMineOfNobody()
      expect(blueHeroY()).toBeGreaterThan(bridgeY - 3)
    })

    test("given water too wide to cross in a day when blue's turns pass then its hero stays ashore", async () => {
      await playBlueTurns(
        aMapOf(WIDE_WATER, aWaterWalker(NEAR_SHORE), mineAt(MINE_ACROSS_WIDE_WATER)),
        2
      )

      expectBlueHeroAt(NEAR_SHORE)
    })

    test("given water too wide to cross in a day and a hero who also knows Summon Boat when blue's turn comes then they board a summoned boat", async () => {
      await startBlueTurn(
        aMapOf(WIDE_WATER, aWalkerWhoSummonsBoats(NEAR_SHORE), mineAt(MINE_ACROSS_WIDE_WATER))
      )

      const boats = readBoatTiles()
      expect(boats).toHaveLength(1)
      expectBlueHeroAt(boats[0])
    })

    test("given too few spell points when blue's turn comes then its hero stays ashore until the next day brings enough", async () => {
      const { user } = await startBlueTurn(
        aMapOf(
          NARROW_WATER,
          aWaterWalker(NEAR_SHORE).withSpellPoints(ONE_CAST - 1),
          mineAt(MINE_ACROSS)
        )
      )

      expectBlueHeroAt(NEAR_SHORE)

      await endTurn(user)

      expectMineOfBlue()
    })

    test("given a stronger red hero who could reach where its hero would spend the night when blue's turn comes then they stay ashore", async () => {
      const outOfRedsReach = { x: 39, y: 1 }
      await startBlueTurn(
        aMapOf(
          NARROW_WATER,
          aWaterWalker(NEAR_SHORE),
          anotherRedHero({ x: 17, y: 3 }, KNIGHTS(50)),
          mineAt(outOfRedsReach)
        )
      )

      expectBlueHeroAt(NEAR_SHORE)
    })

    test("given a hero in an Anti-Magic Garrison at the shore when blue's turn comes then they stay there and the player reads no message", async () => {
      const garrisonAtTheShore = { x: 5, y: 1 }
      const mountains = `${'x'.repeat(5)}g${'x'.repeat(10)}`
      await startBlueTurn(
        aMapWith(
          [mountains, land(6) + water(4) + land(6), mountains, `g${'x'.repeat(15)}`],
          aWaterWalker(garrisonAtTheShore),
          aGarrison()
            .withType('ANTI_MAGIC_GARRISON_VERTICAL')
            .ownedBy('blue')
            .at(garrisonAtTheShore.x, garrisonAtTheShore.y),
          aPile('pile', { x: 12, y: 1 })
        )
      )

      expectBlueHeroAt(garrisonAtTheShore)
      expectInteractionModalClosed()
    })
  })
})
