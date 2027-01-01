// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  clickTile,
  confirmMove,
  expectBoatAt,
  expectHeroAt,
  expectNoPreview,
  isTileExplored,
  readBoatTiles
} from './adventure-map.utils.js'
import {
  endTurns,
  expectInteractionModalClosed,
  expectMovementPoints,
  getHeroInfoBox,
  readMessage,
  readSpellPoints
} from './adventure-panels.utils.js'
import { castSpellFromMap } from './adventure-spells.utils.js'
import { createMemoryEventLog, readGameData, setupMovementBehaviorApp } from './app.utils.js'
import { aBoat, aBonusObject, aHero, anEvent, aResource, aScenario, aShipyard } from './builders.js'
import { SUMMON_BOAT } from './summon-boat.fixtures.js'
import { confirmShip } from './town-screen.utils.js'

const HERO = 'Christian'
const OTHER_BOAT = 'boat-2'

const ALREADY_IN_A_BOAT = `${HERO} is already in a boat.`
const NO_PLACE = 'There is no place to put the boat.'
const NO_BOATS = 'There are no boats to summon.'
const TRIED_AND_FAILED = `${HERO} tried to summon a boat, but failed.`

const SPELL_POINTS = '100'
const SPELL_POINTS_AFTER_CAST = '92'
const SPELL_POINTS_AFTER_SKILLED_CAST = '93'

const BEST_ROLL = 0
const WORST_ROLL = 0.99

const REEF = 'REEF'

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  bonusObjects: {
    [REEF]: {
      name: 'Reef',
      footprint: [],
      visits: 'always',
      messages: { gives: 'Waves break over the reef.' }
    }
  },
  shipyards: readGameData('shipyards.json'),
  spells: { SUMMON_BOAT }
}

const aCaster = ({ water } = {}) =>
  aHero()
    .withName(HERO)
    .withPrimarySkills({ knowledge: 10 })
    .withSecondarySkills(water ? [{ skill: 'WATER_MAGIC', level: water }] : [])
    .withSpellBook(true)
    .withSpells(['SUMMON_BOAT'])

const anEdric = () => aHero().withId('hero-2').withName('Edric')
const anEnemy = () => aHero().withId('enemy').withName('Valeska').ownedBy('blue')
const anotherBoat = () => aBoat().withId(OTHER_BOAT)

const aSeaScenario = (rows, ...entities) =>
  aScenario()
    .withTerrain(...rows)
    .withEntities(...entities)
    .withDefinitions(gameDefinitions)

const aShoreWithNoBoat = (hero = aCaster()) => aSeaScenario(['gwwwww'], hero)
const aShoreWithABoat = (hero = aCaster()) => aSeaScenario(['gwwwww'], hero, aBoat().at(5, 0))

function setupApp(scenario, { roll = BEST_ROLL, eventLog } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { summonBoatRandom: () => roll },
    eventLog
  })
}

async function summonBoat(scenario, options) {
  const app = await setupApp(scenario, options)
  await castSpellFromMap(app.user, 'Summon Boat')
  return app
}

const readHeroSpellPoints = () => readSpellPoints(getHeroInfoBox())

describe('Summon Boat behavior', () => {
  describe('which boat comes', () => {
    test('given a hero next to water when they summon a boat then the empty boat comes to the water beside them', async () => {
      await summonBoat(aShoreWithABoat())

      expectBoatAt(1, 0)
      expectInteractionModalClosed()
    })

    test('given a hero next to water when they summon a boat then it costs spell points and no movement points', async () => {
      await summonBoat(aShoreWithABoat())

      expect(readHeroSpellPoints()).toBe(SPELL_POINTS_AFTER_CAST)
      expectMovementPoints(1500)
    })

    test("given a boat the player hasn't discovered when the hero summons a boat then it comes", async () => {
      const FAR_AWAY = 19
      const { user } = await setupApp(
        aSeaScenario([`g${'w'.repeat(FAR_AWAY)}`], aCaster(), aBoat().at(FAR_AWAY, 0)).withFogOfWar(
          true
        )
      )
      expect(isTileExplored(FAR_AWAY, 0)).toBe(false)

      await castSpellFromMap(user, 'Summon Boat')

      expectBoatAt(1, 0)
    })

    test('given two empty boats when the hero summons a boat then the nearest comes', async () => {
      await summonBoat(
        aSeaScenario(['gwwwww'], aCaster(), aBoat().at(3, 0), anotherBoat().at(5, 0))
      )

      expectBoatAt(1, 0)
      expectBoatAt(5, 0, OTHER_BOAT)
    })

    test('given two equally near boats when the hero summons a boat then the last one on the list comes', async () => {
      await summonBoat(
        aSeaScenario(['wwwgwww'], aCaster().at(3, 0), aBoat().at(6, 0), anotherBoat().at(0, 0))
      )

      expectBoatAt(4, 0, OTHER_BOAT)
      expectBoatAt(6, 0)
    })

    test('given a boat nearer than the one the hero last sailed when they summon a boat then the one they sailed comes', async () => {
      const { user } = await setupApp(
        aSeaScenario(['gwwwggggwww'], aCaster(), aBoat().at(1, 0), anotherBoat().at(9, 0))
      )
      await confirmMove(user, 1, 0)
      await endTurns(user, 1)
      await confirmMove(user, 4, 0)
      await endTurns(user, 1)
      await confirmMove(user, 7, 0)

      await castSpellFromMap(user, 'Summon Boat')

      expectBoatAt(8, 0)
      expectBoatAt(9, 0, OTHER_BOAT)
    })

    test('given a boat with another hero aboard when the hero summons a boat then an empty one farther away comes', async () => {
      await summonBoat(
        aSeaScenario(
          ['gwwwww'],
          aCaster(),
          anotherBoat().at(3, 0),
          anEdric().at(3, 0),
          aBoat().at(5, 0)
        )
      )

      expectBoatAt(3, 0, OTHER_BOAT)
      expectBoatAt(1, 0)
    })

    test("given a boat the player bought and hasn't sailed when their hero summons a boat then it comes", async () => {
      const { user } = await setupApp(
        aSeaScenario(
          ['ggggggggg', 'ggggggwww', 'ggggggwww', 'ggggggwww', 'ggggggggg'],
          aCaster().at(4, 4),
          aShipyard().at(4, 2)
        ).withStartingResources({ GOLD_PILE: 1000, WOOD_PILE: 10 })
      )
      await confirmMove(user, 4, 2)
      await confirmShip(user)
      expect(readBoatTiles()).toEqual([{ x: 6, y: 2 }])
      await confirmMove(user, 5, 4)

      await castSpellFromMap(user, 'Summon Boat')

      expect(readBoatTiles()).toEqual([{ x: 6, y: 3 }])
    })

    test("given a boat a computer player's hero landed from when the hero summons a boat then an empty one farther away comes", async () => {
      const LANDING_PLACE = 11
      const { user } = await setupApp(
        aSeaScenario(
          [`g${'w'.repeat(10)}${'g'.repeat(16)}www`],
          aCaster(),
          anotherBoat().at(10, 0),
          anEnemy().at(10, 0),
          aBoat().at(29, 0),
          aResource().at(14, 0)
        ).withFogOfWar(true)
      )
      await endTurns(user, 1)
      expectHeroAt(LANDING_PLACE, 0, 'enemy')

      await castSpellFromMap(user, 'Summon Boat')

      expectBoatAt(10, 0, OTHER_BOAT)
      expectBoatAt(1, 0)
    })
  })

  describe('where it comes', () => {
    test.each([
      { side: 'north', x: 1, y: 0, rows: ['wwwggw', 'wgwggg', 'wwwggg'] },
      { side: 'north-east', x: 2, y: 0, rows: ['wgwggw', 'wgwggg', 'wwwggg'] },
      { side: 'east', x: 2, y: 1, rows: ['wggggw', 'wgwggg', 'wwwggg'] },
      { side: 'south-east', x: 2, y: 2, rows: ['wggggw', 'wggggg', 'wwwggg'] },
      { side: 'south', x: 1, y: 2, rows: ['wggggw', 'wggggg', 'wwgggg'] },
      { side: 'south-west', x: 0, y: 2, rows: ['wggggw', 'wggggg', 'wggggg'] },
      { side: 'west', x: 0, y: 1, rows: ['wggggw', 'wggggg', 'gggggg'] },
      { side: 'north-west', x: 0, y: 0, rows: ['wggggw', 'gggggg', 'gggggg'] }
    ])('given the first water clockwise from the north is $side of the hero when they summon a boat then it comes there', async ({
      x,
      y,
      rows
    }) => {
      await summonBoat(aSeaScenario(rows, aCaster().at(1, 1), aBoat().at(5, 0)))

      expectBoatAt(x, y)
    })

    const NORTH = [1, 0]
    const NORTH_EAST = { x: 2, y: 0 }

    test.each([
      {
        what: 'an object',
        others: [
          aBonusObject()
            .withType(REEF)
            .at(...NORTH)
        ]
      },
      { what: 'an empty boat', others: [anotherBoat().at(...NORTH)] },
      {
        what: 'a hero at sea',
        others: [anotherBoat().at(...NORTH), anEdric().at(...NORTH)]
      },
      { what: 'an unused event', others: [anEvent().at(...NORTH)] }
    ])('given $what on the first water tile when the hero summons a boat then it comes to the next one', async ({
      others
    }) => {
      await summonBoat(
        aSeaScenario(
          ['wwwggw', 'wgwggg', 'wwwggg'],
          aCaster().at(1, 1),
          aBoat().at(5, 0),
          ...others
        )
      )

      expect(readBoatTiles()).toContainEqual(NORTH_EAST)
    })

    test('given no free water beside the hero when they summon a boat then the message says there is no place and the spell points are kept', async () => {
      await summonBoat(aSeaScenario(['ggwwww'], aCaster(), aBoat().at(5, 0)))

      expect(readMessage()).toBe(NO_PLACE)
      expect(readHeroSpellPoints()).toBe(SPELL_POINTS)
    })

    test('given a hero in a boat when they summon a boat then the message says so and the spell points are kept', async () => {
      await summonBoat(
        aSeaScenario(['wwwwww'], aCaster(), aBoat().at(0, 0), anotherBoat().at(5, 0))
      )

      expect(readMessage()).toBe(ALREADY_IN_A_BOAT)
      expect(readHeroSpellPoints()).toBe(SPELL_POINTS)
    })
  })

  describe('when it fails', () => {
    test.each([
      { level: 'no Water Magic', water: null, roll: 0.49 },
      { level: 'Basic Water Magic', water: 'BASIC', roll: 0.49 },
      { level: 'Advanced Water Magic', water: 'ADVANCED', roll: 0.74 },
      { level: 'Expert Water Magic', water: 'EXPERT', roll: WORST_ROLL }
    ])('given $level when the roll is $roll then the boat comes', async ({ water, roll }) => {
      await summonBoat(aShoreWithABoat(aCaster({ water })), { roll })

      expectBoatAt(1, 0)
    })

    test.each([
      { level: 'no Water Magic', water: null, roll: 0.5 },
      { level: 'Basic Water Magic', water: 'BASIC', roll: 0.5 },
      { level: 'Advanced Water Magic', water: 'ADVANCED', roll: 0.75 }
    ])('given $level when the roll is $roll then the hero fails and the boat stays', async ({
      water,
      roll
    }) => {
      await summonBoat(aShoreWithABoat(aCaster({ water })), { roll })

      expect(readMessage()).toBe(TRIED_AND_FAILED)
      expectBoatAt(5, 0)
    })

    test.each([
      { what: 'an empty boat', scenario: aShoreWithABoat },
      { what: 'no empty boat', scenario: aShoreWithNoBoat }
    ])('given $what on the map when the spell fails then the message says the hero tried and the spell points are spent', async ({
      scenario
    }) => {
      await summonBoat(scenario(), { roll: WORST_ROLL })

      expect(readMessage()).toBe(TRIED_AND_FAILED)
      expect(readHeroSpellPoints()).toBe(SPELL_POINTS_AFTER_CAST)
    })

    test.each([
      { level: 'no Water Magic', water: null },
      { level: 'Basic Water Magic', water: 'BASIC' }
    ])('given no empty boat and $level when the hero summons a boat then the message says there are none and the spell points are kept', async ({
      water
    }) => {
      await summonBoat(aShoreWithNoBoat(aCaster({ water })))

      expect(readMessage()).toBe(NO_BOATS)
      expect(readHeroSpellPoints()).toBe(SPELL_POINTS)
    })

    test.each([
      { water: 'ADVANCED' },
      { water: 'EXPERT' }
    ])('given no empty boat and $water Water Magic when the hero summons a boat then a new one comes', async ({
      water
    }) => {
      await summonBoat(aShoreWithNoBoat(aCaster({ water })))

      expect(readBoatTiles()).toEqual([{ x: 1, y: 0 }])
      expect(readHeroSpellPoints()).toBe(SPELL_POINTS_AFTER_SKILLED_CAST)
    })

    test('given an empty boat and Advanced Water Magic when the hero summons a boat then that one comes and no new one', async () => {
      await summonBoat(aShoreWithABoat(aCaster({ water: 'ADVANCED' })))

      expect(readBoatTiles()).toEqual([{ x: 1, y: 0 }])
    })
  })

  describe('afterwards', () => {
    test('given a summoned boat when the hero goes to it the same day then they board it', async () => {
      const { user } = await summonBoat(aShoreWithABoat())

      await confirmMove(user, 1, 0)

      expectHeroAt(1, 0)
    })

    test('given a planned route when the hero summons a boat then the route is gone', async () => {
      const { user } = await setupApp(
        aSeaScenario(['ggwwww'], aCaster().at(1, 0), aBoat().at(5, 0))
      )
      await clickTile(user, 0, 0)

      await castSpellFromMap(user, 'Summon Boat')

      expectNoPreview()
    })

    test('given a summoned boat when the page reloads then it is still where it came', async () => {
      const eventLog = createMemoryEventLog()
      await summonBoat(aShoreWithABoat(), { eventLog })

      await setupApp(aShoreWithABoat(), { eventLog })

      expectBoatAt(1, 0)
    })

    test('given a new boat when the page reloads then it is still there', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aShoreWithNoBoat(aCaster({ water: 'ADVANCED' }))
      await summonBoat(scenario, { eventLog })

      await setupApp(scenario, { eventLog })

      expect(readBoatTiles()).toEqual([{ x: 1, y: 0 }])
    })
  })
})
