// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { confirmMove, expectResourceNotPresent, readBoatTiles } from './adventure-map.utils.js'
import { expectInteractionModalClosed } from './adventure-panels.utils.js'
import { createMemoryEventLog } from './app.utils.js'
import { aGarrison, aShipyard } from './builders.js'
import { endTurn } from './computer-attack.utils.js'
import {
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
  TWO_SHORES,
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
  WEAKLINGS
} from './computer-monoliths.utils.js'
import { confirmShip } from './town-screen.utils.js'

const WORKS = 0
const FAILS = 0.99

const OUT_AT_SEA = { x: 25, y: 2 }
const LAST_LAND_X = 21
const FIRST_WATER_X = 22

const aBlueCaster = (tile, { water: level } = {}) =>
  aBlueHero(tile)
    .withPrimarySkills({ attack: 0, defense: 0, power: 1, knowledge: 10 })
    .withSecondarySkills(level ? [{ skill: 'WATER_MAGIC', level }] : [])
    .withSpellBook(true)
    .withSpells(['SUMMON_BOAT'])
const anExpert = (tile) => aBlueCaster(tile, { water: 'EXPERT' })

function rolling(...rolls) {
  const left = [...rolls]
  return () => (left.length > 1 ? left.shift() : left[0])
}

const FOGGY_SHORE_X = 5
const aFoggyShore = (...entities) =>
  inTheFog(land(FOGGY_SHORE_X + 1) + water(20) + land(4), ...entities)

function expectBlueHeroInTheOnlyBoat() {
  const boats = readBoatTiles()
  expect(boats).toHaveLength(1)
  expectBlueHeroAt(boats[0])
}

describe('computer heroes summoning boats behavior', () => {
  describe('casting it', () => {
    test("given a mine across the water and a hero with Expert Water Magic when blue's turns pass then they sail over in a new boat and flag the mine", async () => {
      await playBlueTurns(aSeaMapWith(anExpert(START), mineAt(INLAND)), 3)

      expectMineOfBlue()
    })

    test("given a hero too far from the shore to board today when blue's turns pass then the boat comes only on the day they board it", async () => {
      const farFromTheShore = { x: 3, y: 2 }
      const { user } = await startBlueTurn(aSeaMapWith(anExpert(farFromTheShore), mineAt(INLAND)))
      expect(blueHeroX()).toBeGreaterThan(farFromTheShore.x)
      expect(readBoatTiles()).toEqual([])

      await endTurn(user)

      expectBlueHeroInTheOnlyBoat()
    })

    test("given a hero without Water Magic and an empty boat out of reach when blue's turn comes then the boat comes and they board it", async () => {
      await startBlueTurn(aSeaMapWith(aBlueCaster(START), boatAt(OUT_AT_SEA), mineAt(INLAND)), {
        summonBoatRandom: () => WORKS
      })

      expectBlueHeroInTheOnlyBoat()
      expect(blueHeroX()).toBe(FIRST_WATER_X)
    })

    test("given a try that fails when blue's turn comes then they try again and board the boat", async () => {
      await startBlueTurn(aSeaMapWith(aBlueCaster(START, { water: 'ADVANCED' }), mineAt(INLAND)), {
        summonBoatRandom: rolling(FAILS, WORKS)
      })

      expectBlueHeroInTheOnlyBoat()
    })

    test("given every try fails when blue's turn ends then the hero is still ashore and the player has read no message", async () => {
      await startBlueTurn(aSeaMapWith(aBlueCaster(START, { water: 'ADVANCED' }), mineAt(INLAND)), {
        summonBoatRandom: () => FAILS
      })

      expect(blueHeroX()).toBe(LAST_LAND_X)
      expect(readBoatTiles()).toEqual([])
      expectInteractionModalClosed()
    })

    test("given its own side explored and nothing known across when blue's turn comes then its hero summons a boat to explore", async () => {
      await startBlueTurn(aFoggyShore(anExpert({ x: 3, y: 2 })))

      expectBlueHeroInTheOnlyBoat()
    })

    test("given blue's own Shipyard and a hero who can summon a boat when blue's turn comes then the boat comes to the hero and none is built", async () => {
      const whereTheShipyardBuilds = { x: 22, y: 3 }
      await startBlueTurn(
        aSeaMapWith(anExpert(START), aShipyard().at(20, 3).ownedBy('blue'), mineAt(INLAND))
      )

      expectBlueHeroInTheOnlyBoat()
      expect(readBoatTiles()).not.toContainEqual(whereTheShipyardBuilds)
    })

    test('given a hero who has just boarded the summoned boat when the page reloads then they still sail to the mine', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aSeaMapWith(anExpert(START), mineAt(INLAND))
      await startBlueTurn(scenario, { eventLog })

      const { user } = await setupApp(scenario, { eventLog })
      expectBlueHeroInTheOnlyBoat()
      await endTurn(user)
      await endTurn(user)

      expectMineOfBlue()
    })
  })

  describe('not casting it', () => {
    test("given a pile on its own side when blue's turn comes then its hero takes it and summons no boat", async () => {
      await startBlueTurn(
        aSeaMapWith(anExpert(START), aPile('pile', { x: 6, y: 2 }), mineAt(INLAND))
      )

      expectResourceNotPresent('pile')
      expect(readBoatTiles()).toEqual([])
    })

    test("given an empty boat its hero can board when blue's turn comes then they board it and it isn't moved", async () => {
      const emptyBoat = { x: 22, y: 3 }
      await startBlueTurn(aSeaMapWith(anExpert(START), boatAt(emptyBoat), mineAt(INLAND)))

      expect(readBoatTiles()).toEqual([emptyBoat])
      expectBlueHeroAt(emptyBoat)
    })

    test("given a hero without Water Magic and no boat its owner knows of when blue's turn comes then none comes", async () => {
      const inTheDark = { x: 20, y: 1 }
      await startBlueTurn(aFoggyShore(aBlueCaster({ x: 3, y: 2 }), boatAt(inTheDark)), {
        summonBoatRandom: () => WORKS
      })

      expect(readBoatTiles()).toEqual([inTheDark])
    })

    test("given too few spell points when blue's turn comes then no boat comes", async () => {
      await startBlueTurn(aSeaMapWith(anExpert(START).withSpellPoints(6), mineAt(INLAND)))

      expect(readBoatTiles()).toEqual([])
      expectBlueHeroAt(START)
    })

    test("given a stronger red hero who could reach the boat next turn when blue's turn comes then no boat comes", async () => {
      const outOfRedsReach = { x: 6, y: 0 }
      const redCorner = { x: 39, y: 5 }
      const bayInTheMountains = `${'x'.repeat(15)}www${'x'.repeat(22)}`
      await startBlueTurn(
        aMapDrawnAs(
          [land(40), land(40), bayInTheMountains, water(40), land(40), land(40)],
          redCorner
        ).withEntities(
          aRedHero(redCorner, WEAKLINGS(1)),
          anExpert(outOfRedsReach),
          aPile('pile', { x: 16, y: 5 }),
          anotherRedHero({ x: 28, y: 0 }, KNIGHTS(50))
        )
      )

      expect(readBoatTiles()).toEqual([])
      expectBlueHeroAt(outOfRedsReach)
    })

    test("given a hero in an Anti-Magic Garrison at the shore when blue's turn comes then no boat comes", async () => {
      const garrisonAtTheShore = { x: 5, y: 1 }
      const mountains = `${'x'.repeat(5)}g${'x'.repeat(10)}`
      await startBlueTurn(
        aMapWith(
          [mountains, land(6) + water(6) + land(4), mountains, `g${'x'.repeat(15)}`],
          anExpert(garrisonAtTheShore),
          aGarrison()
            .withType('ANTI_MAGIC_GARRISON_VERTICAL')
            .ownedBy('blue')
            .at(garrisonAtTheShore.x, garrisonAtTheShore.y),
          aPile('pile', { x: 14, y: 1 })
        )
      )

      expect(readBoatTiles()).toEqual([])
      expectBlueHeroAt(garrisonAtTheShore)
    })
  })

  describe('a bought boat', () => {
    test("given a boat the player bought and hasn't sailed when blue's hero could summon one then it stays at the Shipyard", async () => {
      const emptyCorner = { x: 0, y: 3 }
      const boughtBoat = { x: 27, y: 2 }
      const { user } = await setupApp(
        aMapDrawnAs(TWO_SHORES, emptyCorner)
          .withEntities(
            aRedHero({ x: 31, y: 3 }, WEAKLINGS(1)),
            aBlueCaster(START),
            aShipyard().at(29, 2),
            mineAt({ x: 36, y: 2 })
          )
          .withStartingResources({ GOLD_PILE: 1000, WOOD_PILE: 10 }),
        { summonBoatRandom: () => WORKS }
      )
      await confirmMove(user, 29, 2)
      await confirmShip(user)
      expect(readBoatTiles()).toEqual([boughtBoat])

      await endTurn(user)

      expect(readBoatTiles()).toEqual([boughtBoat])
    })
  })
})
