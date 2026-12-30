// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  clickTile,
  confirmMove,
  expectBoatAt,
  expectHeroAt,
  expectNoPreview,
  getMapCursor,
  hoverTile,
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
import {
  createMemoryEventLog,
  pressKey,
  readGameData,
  setupMovementBehaviorApp
} from './app.utils.js'
import { loadAppStyles } from './app-styles.js'
import { aBoat, aHero, aScenario, aSpellDefinition } from './builders.js'

const HERO = 'Christian'
const OTHER_BOAT = 'boat-2'

const TRIED_AND_FAILED = `${HERO} tried to scuttle the boat, but failed.`

const SPELL_POINTS = '100'
const SPELL_POINTS_AFTER_CAST = '92'

const BEST_ROLL = 0
const WORST_ROLL = 0.99

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  spells: {
    SCUTTLE_BOAT: aSpellDefinition()
      .withName('Scuttle Boat')
      .withLevel(2)
      .withSchools(['WATER'])
      .withKind('adventure')
      .withCosts([8, 6, 6, 6])
      .withScuttleBoat({ chance: [50, 50, 75, 100], range: { x: 9, y: 8 } })
      .describedAs('Scuttle Boat description.')
      .build()
  }
}

const aCaster = ({ water } = {}) =>
  aHero()
    .withName(HERO)
    .withPrimarySkills({ knowledge: 10 })
    .withSecondarySkills(water ? [{ skill: 'WATER_MAGIC', level: water }] : [])
    .withSpellBook(true)
    .withSpells(['SCUTTLE_BOAT'])

const anEdric = () => aHero().withId('hero-2').withName('Edric')
const anEnemy = () => aHero().withId('enemy').withName('Valeska').ownedBy('blue')

const aSeaScenario = (rows, ...entities) =>
  aScenario()
    .withTerrain(...rows)
    .withEntities(...entities)
    .withDefinitions(gameDefinitions)

const aShoreWithABoat = (hero = aCaster()) => aSeaScenario(['ggwwww'], hero, aBoat().at(4, 0))

const SEA_WIDTH = 30
const SEA_HEIGHT = 20
const ISLAND = { x: 10, y: 10 }

function anIslandInTheSea(...others) {
  const sea = Array.from({ length: SEA_HEIGHT }, () => 'w'.repeat(SEA_WIDTH))
  const shore = 'w'.repeat(ISLAND.x)
  sea[ISLAND.y] = `${shore}g${'w'.repeat(SEA_WIDTH - ISLAND.x - 1)}`
  return aSeaScenario(sea, aCaster().at(ISLAND.x, ISLAND.y), ...others)
}

async function setupApp(scenario, { roll = BEST_ROLL, eventLog } = {}) {
  const app = await setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { scuttleBoatRandom: () => roll },
    eventLog
  })
  await loadAppStyles()
  return app
}

async function scuttleBoatAt(x, y, scenario, options) {
  const app = await setupApp(scenario, options)
  await castSpellFromMap(app.user, 'Scuttle Boat')
  await clickTile(app.user, x, y)
  return app
}

async function readCursorOver(user, x, y) {
  await hoverTile(user, x, y)
  return getMapCursor()
}

const readHeroSpellPoints = () => readSpellPoints(getHeroInfoBox())

describe('Scuttle Boat behavior', () => {
  describe('aiming', () => {
    test('given a hero casting Scuttle Boat when the mouse is over an empty boat in range then the cursor is the Scuttle Boat one', async () => {
      const { user } = await setupApp(aShoreWithABoat())

      await castSpellFromMap(user, 'Scuttle Boat')

      expect(await readCursorOver(user, 4, 0)).toBe('scuttle')
    })

    test('given a boat 9 tiles across and 8 down when the hero scuttles it then it sinks', async () => {
      await scuttleBoatAt(19, 18, anIslandInTheSea(aBoat().at(19, 18)))

      expect(readBoatTiles()).toEqual([])
    })

    test.each([
      { where: '10 tiles across', x: 20, y: 10 },
      { where: '9 tiles down', x: 10, y: 19 }
    ])('given a boat $where when the player clicks it then the cursor is the arrow and the boat and spell points are kept', async ({
      x,
      y
    }) => {
      const { user } = await setupApp(anIslandInTheSea(aBoat().at(x, y)))
      await castSpellFromMap(user, 'Scuttle Boat')

      const cursor = await readCursorOver(user, x, y)
      await clickTile(user, x, y)

      expect(cursor).toBe('arrow')
      expectBoatAt(x, y)
      expect(readHeroSpellPoints()).toBe(SPELL_POINTS)
    })

    test.each([
      { what: 'a boat with a hero aboard', x: 4 },
      { what: 'open water', x: 3 },
      { what: 'land', x: 1 }
    ])('given $what when the player clicks it then the cursor is the arrow and nothing is cast', async ({
      x
    }) => {
      const { user } = await setupApp(
        aSeaScenario(['ggwwww'], aCaster(), aBoat().at(4, 0), anEdric().at(4, 0))
      )
      await castSpellFromMap(user, 'Scuttle Boat')

      const cursor = await readCursorOver(user, x, 0)
      await clickTile(user, x, 0)

      expect(cursor).toBe('arrow')
      expectBoatAt(4, 0)
      expect(readHeroSpellPoints()).toBe(SPELL_POINTS)
    })

    test('given a boat on an unexplored tile when the player clicks it then the cursor is the arrow and the boat and spell points are kept', async () => {
      const { user } = await setupApp(anIslandInTheSea(aBoat().at(19, 10)).withFogOfWar(true))
      expect(isTileExplored(19, 10)).toBe(false)
      await castSpellFromMap(user, 'Scuttle Boat')

      const cursor = await readCursorOver(user, 19, 10)
      await clickTile(user, 19, 10)

      expect(cursor).toBe('arrow')
      expectBoatAt(19, 10)
      expect(readHeroSpellPoints()).toBe(SPELL_POINTS)
    })

    test('given a hero aiming Scuttle Boat when the player presses Escape then a click on the boat sends the hero there', async () => {
      const { user } = await setupApp(aSeaScenario(['ggwwww'], aCaster(), aBoat().at(2, 0)))
      await castSpellFromMap(user, 'Scuttle Boat')

      await pressKey(user, '{Escape}')
      await confirmMove(user, 2, 0)

      expectHeroAt(2, 0)
      expect(readHeroSpellPoints()).toBe(SPELL_POINTS)
    })
  })

  describe('casting', () => {
    test('given an empty boat when the hero scuttles it then it sinks without a message', async () => {
      await scuttleBoatAt(4, 0, aShoreWithABoat())

      expect(readBoatTiles()).toEqual([])
      expectInteractionModalClosed()
    })

    test('given an empty boat when the hero scuttles it then it costs spell points and no movement points', async () => {
      await scuttleBoatAt(4, 0, aShoreWithABoat())

      expect(readHeroSpellPoints()).toBe(SPELL_POINTS_AFTER_CAST)
      expectMovementPoints(1500)
    })

    test("given a boat a computer player's hero landed from when the hero scuttles it then it sinks", async () => {
      const LANDING_PLACE = 6
      const { user } = await setupApp(
        aSeaScenario(
          [`gwwwww${'g'.repeat(16)}`],
          aCaster(),
          aBoat().at(5, 0),
          anEnemy().at(5, 0)
        ).withFogOfWar(true)
      )
      await endTurns(user, 1)
      expectHeroAt(LANDING_PLACE, 0, 'enemy')

      await castSpellFromMap(user, 'Scuttle Boat')
      await clickTile(user, 5, 0)

      expect(readBoatTiles()).toEqual([])
    })

    test('given a hero in a boat when they scuttle another then only the empty one sinks', async () => {
      await scuttleBoatAt(
        4,
        0,
        aSeaScenario(['wwwwww'], aCaster(), aBoat().at(0, 0), aBoat().withId(OTHER_BOAT).at(4, 0))
      )

      expect(readBoatTiles()).toEqual([{ x: 0, y: 0 }])
    })

    test.each([
      { level: 'no Water Magic', water: null, roll: 0.49 },
      { level: 'Basic Water Magic', water: 'BASIC', roll: 0.49 },
      { level: 'Advanced Water Magic', water: 'ADVANCED', roll: 0.74 },
      { level: 'Expert Water Magic', water: 'EXPERT', roll: WORST_ROLL }
    ])('given $level when the roll is $roll then the boat sinks', async ({ water, roll }) => {
      await scuttleBoatAt(4, 0, aShoreWithABoat(aCaster({ water })), { roll })

      expect(readBoatTiles()).toEqual([])
    })

    test.each([
      { level: 'no Water Magic', water: null, roll: 0.5 },
      { level: 'Basic Water Magic', water: 'BASIC', roll: 0.5 },
      { level: 'Advanced Water Magic', water: 'ADVANCED', roll: 0.75 }
    ])('given $level when the roll is $roll then the message says the hero failed and the boat stays', async ({
      water,
      roll
    }) => {
      await scuttleBoatAt(4, 0, aShoreWithABoat(aCaster({ water })), { roll })

      expect(readMessage()).toBe(TRIED_AND_FAILED)
      expectBoatAt(4, 0)
    })

    test('given a hero who fails to scuttle a boat then the spell points are spent', async () => {
      await scuttleBoatAt(4, 0, aShoreWithABoat(), { roll: WORST_ROLL })

      expect(readHeroSpellPoints()).toBe(SPELL_POINTS_AFTER_CAST)
    })

    test('given a planned route to a boat when the hero scuttles it then the route is gone', async () => {
      const { user } = await setupApp(aSeaScenario(['ggwwww'], aCaster(), aBoat().at(2, 0)))
      await clickTile(user, 2, 0)

      await castSpellFromMap(user, 'Scuttle Boat')
      await clickTile(user, 2, 0)

      expectNoPreview()
    })

    test('given a scuttled boat when the page reloads then it is still gone', async () => {
      const eventLog = createMemoryEventLog()
      await scuttleBoatAt(4, 0, aShoreWithABoat(), { eventLog })

      const { user } = await setupApp(aShoreWithABoat(), { eventLog })

      expect(readBoatTiles()).toEqual([])
      await castSpellFromMap(user, 'Scuttle Boat')
      expect(await readCursorOver(user, 4, 0)).toBe('arrow')
    })
  })
})
