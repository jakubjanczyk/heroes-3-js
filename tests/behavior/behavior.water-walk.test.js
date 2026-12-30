// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  clickTile,
  confirmMove,
  expectHeroAt,
  expectNoPreview,
  expectPreviewOverLimitDashAt,
  expectPreviewTargetAt,
  getPreviewOverLimitDashAt
} from './adventure-map.utils.js'
import {
  clickEndTurn,
  expectInteractionModalClosed,
  expectMovementPoints,
  getHeroInfoBox,
  readMessage,
  readSpellPoints
} from './adventure-panels.utils.js'
import { castSpellFromMap } from './adventure-spells.utils.js'
import {
  createMemoryEventLog,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import { queryBattleScreen } from './battle.utils.js'
import {
  aBoat,
  aGarrison,
  aHero,
  aMonster,
  anEvent,
  anObstacle,
  aResource,
  aScenario,
  aSpellDefinition
} from './builders.js'

const aLastingSpell = (name) =>
  aSpellDefinition().withName(name).withKind('adventure').describedAs(`${name} description.`)

const spells = {
  WATER_WALK: aLastingSpell('Water Walk')
    .withLevel(4)
    .withSchools(['WATER'])
    .withCosts([12, 8, 8, 8])
    .withWaterWalk({ penalty: [40, 40, 20, 0] })
    .build(),
  FLY: aLastingSpell('Fly')
    .withLevel(5)
    .withSchools(['AIR'])
    .withCosts([20, 15, 15, 15])
    .withFly({ penalty: [40, 40, 20, 0] })
    .build()
}

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  garrisons: { GARRISON: { name: 'Garrison' } },
  obstacles: { BOULDER: { name: 'Boulder', look: 'mountain', blocks: [{ x: 0, y: 0 }] } },
  spells
}

const DAILY_POINTS = 1500
const GRASS_STEP = 100
const DIAGONAL_GRASS_STEP = 141
const STEP_OFF_WATER = 140
const DIAGONAL_STEP_OFF_WATER = 197

const STEP_MS = 100
const WHILE_GLIDING_ONTO_FIRST_TILE = STEP_MS + STEP_MS / 2
const LONG_ENOUGH_TO_FINISH_ANY_WALK = 20 * STEP_MS

const aWaterWalker = ({ water, air, spells: known = ['WATER_WALK'], x = 0, y = 0 } = {}) =>
  aHero()
    .withPrimarySkills({ knowledge: 10 })
    .withSecondarySkills([
      ...(water ? [{ skill: 'WATER_MAGIC', level: water }] : []),
      ...(air ? [{ skill: 'AIR_MAGIC', level: air }] : [])
    ])
    .withSpellBook(true)
    .withSpells(known)
    .at(x, y)

const aLakeScenario = ({ rows = ['gwwg'], hero = aWaterWalker(), others = [] } = {}) =>
  aScenario()
    .withTerrain(...rows)
    .withEntities(hero, ...others)
    .withDefinitions(gameDefinitions)

const setupApp = (scenario = aLakeScenario(), options = {}) =>
  setupMovementBehaviorApp({ loadGameOptions: scenario.build(), ...options })

async function setupWaterWalkingApp(scenario, options) {
  const app = await setupApp(scenario, options)
  await castSpellFromMap(app.user, 'Water Walk')
  return app
}

const readHeroSpellPoints = () => readSpellPoints(getHeroInfoBox())

describe('Water Walk behavior', () => {
  describe('casting', () => {
    test.each([
      ['no', undefined, '88'],
      ['Basic', 'BASIC', '92']
    ])('given %s Water Magic when the hero casts Water Walk then only its spell points are spent', async (_level, water, spellPoints) => {
      await setupWaterWalkingApp(aLakeScenario({ hero: aWaterWalker({ water }) }))

      expect(readHeroSpellPoints()).toBe(spellPoints)
      expectMovementPoints(DAILY_POINTS)
    })

    test('given a hero with a planned route when they cast Water Walk then the route is gone', async () => {
      const { user } = await setupApp(aLakeScenario({ rows: ['gggg'] }))
      await clickTile(user, 3, 0)

      await castSpellFromMap(user, 'Water Walk')

      expectNoPreview()
    })

    test('given a hero in a boat when they cast Water Walk then they sail on as before', async () => {
      const { user } = await setupApp(
        aLakeScenario({ rows: ['gwwww'], others: [aBoat().at(1, 0)] })
      )
      await confirmMove(user, 1, 0)
      await clickEndTurn(user)

      await castSpellFromMap(user, 'Water Walk')
      await confirmMove(user, 4, 0)

      expect(readHeroSpellPoints()).toBe('88')
      expectHeroAt(4, 0)
      expectMovementPoints(DAILY_POINTS - 3 * GRASS_STEP)
    })
  })

  describe('walking over water', () => {
    test('given a lake between the hero and a tile when they walk there then they cross the lake', async () => {
      const { user } = await setupWaterWalkingApp()

      await confirmMove(user, 3, 0)

      expectHeroAt(3, 0)
    })

    test('given a water tile when the player clicks it then there is no route', async () => {
      const { user } = await setupWaterWalkingApp()

      await clickTile(user, 1, 0)

      expectNoPreview()
    })

    test.each([
      ['rock', { rows: ['gxg'] }],
      ['an obstacle', { rows: ['ggg'], others: [anObstacle().withType('BOULDER').at(1, 0)] }]
    ])('given %s on land between the hero and a tile then there is no route', async (_what, map) => {
      const { user } = await setupWaterWalkingApp(aLakeScenario(map))

      await clickTile(user, 2, 0)

      expectNoPreview()
    })

    test.each([
      ['a boat', aBoat()],
      ['a resource', aResource()]
    ])('given %s on the water under the route when the hero crosses then they walk around it', async (_what, thing) => {
      const { user } = await setupWaterWalkingApp(
        aLakeScenario({ rows: ['gwg', 'xwx'], others: [thing.at(1, 0)] })
      )

      await confirmMove(user, 2, 0)

      expectHeroAt(2, 0)
      expectMovementPoints(DAILY_POINTS - DIAGONAL_GRASS_STEP - DIAGONAL_STEP_OFF_WATER)
    })

    test('given a monster at sea guarding the water between the shores then there is no route', async () => {
      const { user } = await setupWaterWalkingApp(
        aLakeScenario({ rows: ['gwwwg', 'xxwxx'], others: [aMonster().at(2, 1)] })
      )

      await clickTile(user, 4, 0)

      expectNoPreview()
    })

    // The hero sees 5 tiles around them and the other hero sees from 8 to 18.
    test('given a lake under the fog between explored shores then there is no route', async () => {
      const { user } = await setupWaterWalkingApp(
        aLakeScenario({
          rows: [`ggggggww${'g'.repeat(12)}`],
          others: [aHero().withId('hero-2').at(13, 0)]
        }).withFogOfWar(true)
      )

      await clickTile(user, 8, 0)

      expectNoPreview()
    })

    test("given an event on the water under the route when the hero crosses then it doesn't happen", async () => {
      const { user } = await setupWaterWalkingApp(
        aLakeScenario({ others: [anEvent().withMessage('A stranger calls out.').at(2, 0)] })
      )

      await confirmMove(user, 3, 0)

      expectHeroAt(3, 0)
      expectInteractionModalClosed()
    })

    test('given an event on the shore on the way when the hero gets there then it happens', async () => {
      const { user } = await setupWaterWalkingApp(
        aLakeScenario({
          rows: ['gwggg'],
          others: [anEvent().withMessage('A stranger calls out.').at(2, 0)]
        })
      )

      await confirmMove(user, 4, 0)

      expectHeroAt(2, 0)
      expect(readMessage()).toBe('A stranger calls out.')
    })
  })

  describe('costs', () => {
    test.each([
      ['no', undefined, 140],
      ['Basic', 'BASIC', 140],
      ['Advanced', 'ADVANCED', 120],
      ['Expert', 'EXPERT', 100]
    ])('given %s Water Magic when the hero steps off water then it costs 100 and the penalty', async (_level, water, stepOffWater) => {
      const { user } = await setupWaterWalkingApp(
        aLakeScenario({ rows: ['gwg'], hero: aWaterWalker({ water }) })
      )

      await confirmMove(user, 2, 0)

      expectMovementPoints(DAILY_POINTS - GRASS_STEP - stepOffWater)
    })

    test.each([
      ['Water', { water: 'EXPERT' }, 100],
      ['Air', { air: 'ADVANCED' }, 120]
    ])('given both spells cast and better %s Magic when the hero steps off water then they pay its penalty', async (_school, skills, stepOffWater) => {
      const { user } = await setupWaterWalkingApp(
        aLakeScenario({
          rows: ['gwg'],
          hero: aWaterWalker({ ...skills, spells: ['WATER_WALK', 'FLY'] })
        })
      )
      await castSpellFromMap(user, 'Fly')

      await confirmMove(user, 2, 0)

      expectMovementPoints(DAILY_POINTS - GRASS_STEP - stepOffWater)
    })
  })

  describe('landing', () => {
    // Over 10 tiles of water: 100 + 10 × 140, exactly a day's 1500.
    test('given a lake that takes all of today when the hero crosses then they get to the shore', async () => {
      const { user } = await setupWaterWalkingApp(aLakeScenario({ rows: [`g${'w'.repeat(10)}g`] }))

      await confirmMove(user, 11, 0)

      expectHeroAt(11, 0)
    })

    test("given a lake wider than today's movement points then the tile across has no route", async () => {
      const { user } = await setupWaterWalkingApp(aLakeScenario({ rows: [`g${'w'.repeat(11)}g`] }))

      await clickTile(user, 12, 0)

      expectNoPreview()
    })

    // Over the lake: 100 + 140 + 140, so 1120 is left at (3, 0), for 11 grass steps to (14, 0).
    test('given the lake fits today when the route goes on for more days then only the steps past today are red', async () => {
      const { user } = await setupWaterWalkingApp(aLakeScenario({ rows: [`gww${'g'.repeat(22)}`] }))

      await clickTile(user, 20, 0)

      expectPreviewTargetAt(20, 0)
      expect(getPreviewOverLimitDashAt(14, 0)).toBeFalsy()
      expectPreviewOverLimitDashAt(15, 0)
    })

    test('given a monster next to the far shore when the hero lands there then the battle starts', async () => {
      const { user } = await setupWaterWalkingApp(
        aLakeScenario({ rows: ['gwwggg'], others: [aMonster().at(4, 0)] })
      )

      await confirmMove(user, 3, 0)

      expectHeroAt(3, 0)
      expect(queryBattleScreen()).toBeTruthy()
    })

    test('given a monster with only water next to it then there is no route to it', async () => {
      const { user } = await setupWaterWalkingApp(aLakeScenario({ others: [aMonster().at(3, 0)] }))

      await clickTile(user, 3, 0)

      expectNoPreview()
    })

    test('given a garrison on the far shore with only water next to it then there is no route to it', async () => {
      const { user } = await setupWaterWalkingApp(aLakeScenario({ others: [aGarrison().at(3, 0)] }))

      await clickTile(user, 3, 0)

      expectNoPreview()
    })

    test('given a boat away from the shore then there is no route to it', async () => {
      const { user } = await setupWaterWalkingApp(aLakeScenario({ others: [aBoat().at(2, 0)] }))

      await clickTile(user, 2, 0)

      expectNoPreview()
    })

    test('given a boat next to the shore when the hero walks to it then they board it', async () => {
      const { user } = await setupWaterWalkingApp(
        aLakeScenario({ rows: ['ggww'], others: [aBoat().at(2, 0)] })
      )

      await confirmMove(user, 2, 0)

      expectHeroAt(2, 0)
    })

    test('given the player clicks while the hero is over water then the hero stops on the first tile of land', async () => {
      const { user } = await setupWaterWalkingApp(aLakeScenario({ rows: ['gwwggg'] }), {
        movementStepDelayMs: STEP_MS
      })
      await clickTile(user, 5, 0)
      await clickTile(user, 5, 0)
      await waitMs(WHILE_GLIDING_ONTO_FIRST_TILE)

      await clickTile(user, 0, 0)
      await waitMs(LONG_ENOUGH_TO_FINISH_ANY_WALK)

      expectHeroAt(3, 0)
      expectMovementPoints(DAILY_POINTS - GRASS_STEP - 2 * STEP_OFF_WATER)
    })
  })

  describe('afterwards', () => {
    test('given a hero who cast it yesterday when the new day starts then water has no route again', async () => {
      const { user } = await setupWaterWalkingApp()
      await clickEndTurn(user)

      await clickTile(user, 3, 0)

      expectNoPreview()
    })

    test('given a hero who cast it when the page reloads then they still cross the lake', async () => {
      const eventLog = createMemoryEventLog()
      await setupWaterWalkingApp(aLakeScenario(), { eventLog })

      const { user } = await setupApp(aLakeScenario(), { eventLog })
      await confirmMove(user, 3, 0)

      expectHeroAt(3, 0)
    })
  })
})
