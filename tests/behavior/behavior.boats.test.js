// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  clickTile,
  confirmMove,
  expectBoatAt,
  expectHeroAt,
  expectNoPreview,
  getBoatEntity,
  getBonusObjectEntity,
  getHeroEntity,
  getMapCursor,
  hoverTile,
  readOwnerFlags
} from './adventure-map.utils.js'
import {
  answerMessage,
  closeInteractionModal,
  dig,
  endTurns,
  expectMovementPoints,
  readHeroListSpellPoints,
  readMessage,
  readMovementPointsOf
} from './adventure-panels.utils.js'
import { castSpellFromMap, queryTownPortalWindow } from './adventure-spells.utils.js'
import {
  createMemoryEventLog,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import { loadAppStyles } from './app-styles.js'
import {
  clickBattleButton,
  clickBattleHex,
  closeResultsAndWait,
  getBattleScreen,
  isBattleHexReachable,
  queryBattleScreen,
  readBattleGap,
  readBattleObstacles,
  recordStackHexes,
  reloadBattle,
  retreat,
  startBattle,
  waitForBattleToEnd,
  winBattle
} from './battle.utils.js'
import {
  ARMY_THAT_WINS,
  aBoat,
  aBonusObject,
  aCreatureDefinition,
  aHero,
  aMonster,
  anArtifactDefinition,
  anEvent,
  aResource,
  aScenario,
  aSkillSpecialist,
  aSpellDefinition,
  aTown
} from './builders.js'
import { getHeroExchange } from './hero-exchange.utils.js'
import { clickHeroInHeroList, clickHeroScreenDismissButton } from './hero-screen.utils.js'

const HERO = 'Christian'
const OTHER_HERO = 'Edric'

const anAdventureSpell = (name) =>
  aSpellDefinition()
    .withName(name)
    .withLevel(5)
    .withSchools(['AIR'])
    .withKind('adventure')
    .withCosts([20, 20, 20, 20])
    .describedAs(`${name} description.`)

const DOOR_MOVEMENT_POINTS = 300
const movementPoints = new Array(4).fill(DOOR_MOVEMENT_POINTS)

const spells = {
  FLY: anAdventureSpell('Fly')
    .withFly({ penalty: [40, 40, 20, 0] })
    .build(),
  DIMENSION_DOOR: anAdventureSpell('Dimension Door')
    .withDimensionDoor({ castsPerDay: [1, 1, 1, 1], movementPoints, range: { x: 9, y: 8 } })
    .build(),
  TOWN_PORTAL: anAdventureSpell('Town Portal')
    .withSchools(['EARTH'])
    .withTownPortal({ choosesTown: [false, false, true, true], movementPoints })
    .build()
}

const FAST_ARMY = [{ creature: 'ANGEL', count: 10 }]
const FAST_ARMY_LAND_POINTS = 2000
const POINTS_AT_SEA = 1500

const BOOTS = 'BOOTS'
const SEA_NECKLACE = 'SEA_NECKLACE'
const NECKLACE_POINTS_AT_SEA = 1000
const STABLES = 'STABLES'
const CRATE = 'CRATE'
const REEF = 'REEF'
const REEF_X = 2
const REEF_MESSAGE = 'Waves break over the reef.'

const NAVIGATOR = 'Navigator'
const LEVEL_10_EXPERIENCE = 14700

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: {
    ...readGameData('heroes.json'),
    NAVIGATOR: aSkillSpecialist(NAVIGATOR, 'NAVIGATION')
  },
  secondarySkills: readGameData('secondary-skills.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  buildings: readGameData('buildings.json'),
  towns: { CASTLE: readGameData('towns.json').CASTLE },
  spells,
  artifacts: {
    [BOOTS]: anArtifactDefinition()
      .withName('Boots')
      .withSlot('FEET')
      .withLandMovementPoints(600)
      .build(),
    [SEA_NECKLACE]: anArtifactDefinition()
      .withName('Sea Necklace')
      .withSlot('NECKLACE')
      .withSeaMovementPoints(NECKLACE_POINTS_AT_SEA)
      .build()
  },
  bonusObjects: {
    [CRATE]: {
      name: 'Crate',
      footprint: [],
      visits: 'always',
      pickedUp: true,
      rewards: [{ type: 'resources', anyOf: ['WOOD_PILE'], amount: { min: 5, max: 5 } }],
      messages: { gives: 'You fish a crate out of the sea.' }
    },
    [REEF]: {
      name: 'Reef',
      footprint: [{ x: 1, y: 0 }],
      visits: 'always',
      messages: { gives: REEF_MESSAGE }
    },
    [STABLES]: {
      name: 'Stables',
      footprint: [],
      visits: 'whileBonusLasts',
      rewards: [{ type: 'weekMovementPoints', amount: 400 }],
      messages: { gives: 'Horses for the week.', visited: 'No more horses this week.' }
    }
  }
}

const aChristian = () => aHero().withName(HERO)
const anEdric = () => aHero().withId('hero-2').withName(OTHER_HERO)

const WEAK_ARMY = [{ creature: 'PIKEMAN', count: 1 }]
const OTHER_BOAT = 'boat-2'

const anEnemy = () => aHero().withId('enemy').withName('Valeska').ownedBy('blue')

const inABoat = (hero, x, y) => [hero.at(x, y), aBoat().withId(OTHER_BOAT).at(x, y)]

const aScenarioOf = (rows, ...entities) =>
  aScenario()
    .withTerrain(...rows)
    .withEntities(...entities)
    .withDefinitions(gameDefinitions)

const aHeroOnTheShoreNextTo = (hero) => aScenarioOf(['gw'], aChristian(), ...inABoat(hero, 1, 0))

const aHeroInABoatNextTo = (hero) =>
  aScenarioOf(['www'], aChristian(), aBoat().at(0, 0), ...inABoat(hero, 2, 0))

const aSeaBattle = ({ army, enemyArmy }) =>
  aScenarioOf(
    ['ww'],
    aChristian().withArmy(army),
    aBoat().at(0, 0),
    ...inABoat(anEnemy().withArmy(enemyArmy), 1, 0)
  )

const aShoreScenario = ({ rows = ['gwwg'], hero = aChristian(), others = [] } = {}) =>
  aScenario()
    .withTerrain(...rows)
    .withEntities(hero, aBoat().at(1, 0), ...others)
    .withDefinitions(gameDefinitions)

const aReefScenario = ({ rows = ['gwwww', 'ggggg'] } = {}) =>
  aShoreScenario({
    rows,
    others: [aBonusObject().withType(REEF).at(REEF_X, 0)]
  })

const setupApp = (scenario, { eventLog } = {}) =>
  setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { interactionModalTransitionMs: 0 },
    eventLog
  })

async function setupHeroAtSea(scenario = aShoreScenario(), options) {
  const app = await setupApp(scenario, options)
  await confirmMove(app.user, 1, 0)
  await endTurns(app.user, 1)
  return app
}

const aCaster = () =>
  aChristian()
    .withPrimarySkills({ knowledge: 10 })
    .withSpellBook(true)
    .withSpells(Object.keys(spells))

const aCasterScenario = ({ rows = ['gwwwwwg'], hero = aCaster(), others } = {}) =>
  aShoreScenario({ rows, hero, others })

const aTownScenario = ({ hero } = {}) =>
  aCasterScenario({
    rows: ['gwgggggg', 'gwgggggg', 'gwgggggg', 'gwgggggg'],
    hero,
    others: [aTown().ownedByPlayer().at(5, 3)]
  })

const TOWN_PORTAL_NEEDS_LAND = 'Spell Failed!  Your hero must be on land to cast this spell.'

async function castDimensionDoorTo(user, x, y) {
  await castSpellFromMap(user, 'Dimension Door')
  await clickTile(user, x, y)
}

describe('boats behavior', () => {
  test('given a boat next to the hero when they board it then they have no movement points left', async () => {
    const { user } = await setupApp(aShoreScenario())

    await confirmMove(user, 1, 0)

    expectHeroAt(1, 0)
    expectMovementPoints(0)
  })

  test('given a hero who boarded a boat yesterday when they go to another water tile then they sail there in the boat', async () => {
    const { user } = await setupHeroAtSea()

    await confirmMove(user, 2, 0)

    expectHeroAt(2, 0)
    expectBoatAt(2, 0)
  })

  test('given a hero in a boat then the boat flies their flag and the hero is not drawn', async () => {
    await loadAppStyles()
    await setupHeroAtSea()

    expect(readOwnerFlags(getBoatEntity())).toEqual(['Red player flag'])
    expect(window.getComputedStyle(getHeroEntity()).visibility).toBe('hidden')
  })

  test('given a hero who landed then they are drawn again and the boat flies no flag', async () => {
    await loadAppStyles()
    const { user } = await setupHeroAtSea(aShoreScenario({ rows: ['gwg'] }))

    await confirmMove(user, 2, 0)

    expect(window.getComputedStyle(getHeroEntity()).visibility).toBe('visible')
    expect(readOwnerFlags(getBoatEntity())).toEqual([])
  })

  test('given a hero at sea when they land on a clear shore tile then they have no movement points left', async () => {
    const { user } = await setupHeroAtSea(aShoreScenario({ rows: ['gwg'] }))

    await confirmMove(user, 2, 0)

    expectHeroAt(2, 0)
    expectMovementPoints(0)
  })

  test('given a hero who landed when another hero goes to the boat they left then that hero boards it', async () => {
    const { user } = await setupHeroAtSea(
      aShoreScenario({ rows: ['gwg', 'gwg'], others: [anEdric().at(0, 1)] })
    )
    await confirmMove(user, 2, 0)
    await clickHeroInHeroList(user, OTHER_HERO)

    await confirmMove(user, 1, 0)

    expectHeroAt(1, 0, 'hero-2')
  })

  test.each([
    { what: 'a resource pile on the shore', rows: ['gwg'], other: aResource() },
    { what: 'a monster on the shore', rows: ['gwg'], other: aMonster() },
    { what: 'an unused event on the shore', rows: ['gwg'], other: anEvent() },
    { what: 'an empty boat', rows: ['gww'], other: aBoat().withId('boat-2') }
  ])('given $what when a hero at sea is sent there then there is no route', async ({
    rows,
    other
  }) => {
    const { user } = await setupHeroAtSea(aShoreScenario({ rows, others: [other.at(2, 0)] }))

    await clickTile(user, 2, 0)

    expectNoPreview()
  })

  test('given a hero at sea when the page reloads then they sail on in the boat', async () => {
    const eventLog = createMemoryEventLog()
    await setupHeroAtSea(aShoreScenario(), { eventLog })

    const { user } = await setupApp(aShoreScenario(), { eventLog })
    await confirmMove(user, 2, 0)

    expectHeroAt(2, 0)
    expectBoatAt(2, 0)
  })

  test('given a hero at sea when they are dismissed then their boat is gone', async () => {
    const { user } = await setupHeroAtSea(
      aShoreScenario({ rows: ['gwwg'], others: [anEdric().at(3, 0)] })
    )
    await clickHeroInHeroList(user, HERO)
    await clickHeroScreenDismissButton(user)

    await answerMessage(user, 'Yes')

    expect(getBoatEntity()).toBeNull()
  })

  describe('things on the water', () => {
    const STRAIGHT_STEP = 100
    const PICKUP_FADE_MS = 1000
    const aCrate = () => aBonusObject().withType(CRATE)
    const WATER_AROUND_THE_REEF = ['gwwww', 'gwwww']

    test('given a pickup on the water next to a hero in a boat when they go to it then they take it from where they are', async () => {
      const { user } = await setupHeroAtSea(aShoreScenario({ others: [aCrate().at(2, 0)] }))

      await confirmMove(user, 2, 0)
      await closeInteractionModal(user)
      await waitMs(PICKUP_FADE_MS)

      expect(getBonusObjectEntity()).toBeNull()
      expectHeroAt(1, 0)
    })

    test('given a pickup on the water when a hero in a boat takes it then it costs them the step onto it', async () => {
      const { user } = await setupHeroAtSea(aShoreScenario({ others: [aCrate().at(2, 0)] }))

      await confirmMove(user, 2, 0)

      expectMovementPoints(POINTS_AT_SEA - STRAIGHT_STEP)
    })

    test('given a pickup on the water next to a hero ashore when they are sent to it then there is no route', async () => {
      const { user } = await setupApp(
        aShoreScenario({ rows: ['gw', 'gw'], others: [aCrate().at(1, 1)] })
      )

      await clickTile(user, 1, 1)

      expectNoPreview()
    })

    test('given an object on the water when a hero in a boat goes to it then they sail onto it and visit it', async () => {
      const { user } = await setupHeroAtSea(aReefScenario())

      await confirmMove(user, REEF_X, 0)

      expect(readMessage()).toBe(REEF_MESSAGE)
      expectHeroAt(REEF_X, 0)
      expectBoatAt(REEF_X, 0)
    })

    test('given a water tile an object on the water blocks when a hero in a boat is sent there then there is no route', async () => {
      const { user } = await setupHeroAtSea(aReefScenario({ rows: WATER_AROUND_THE_REEF }))

      await clickTile(user, REEF_X + 1, 0)

      expectNoPreview()
    })

    test("given a hero who landed from an object's tile when they go back to the boat they left there then they board it", async () => {
      const { user } = await setupHeroAtSea(aReefScenario())
      await confirmMove(user, REEF_X, 0)
      await closeInteractionModal(user)
      await confirmMove(user, REEF_X, 1)
      await endTurns(user, 1)

      await confirmMove(user, REEF_X, 0)

      expectHeroAt(REEF_X, 0)
      expect(readOwnerFlags(getBoatEntity())).toEqual(['Red player flag'])
    })

    test('given a monster on the water next to a hero in a boat when they go to it then the battle starts from where they are', async () => {
      const { user } = await setupApp(
        aScenarioOf(['ww'], aChristian(), aBoat().at(0, 0), aMonster().at(1, 0))
      )

      await confirmMove(user, 1, 0)

      getBattleScreen()
      expectHeroAt(0, 0)
    })

    test('given a monster on the water when a hero sails onto a tile next to it then the battle starts', async () => {
      const { user } = await setupApp(
        aScenarioOf(['wwww'], aChristian(), aBoat().at(0, 0), aMonster().at(3, 0))
      )

      await confirmMove(user, 2, 0)

      getBattleScreen()
      expectHeroAt(2, 0)
    })

    test('given a monster on the water when a hero walks past it along the shore then no battle starts', async () => {
      const { user } = await setupApp(
        aScenarioOf(['ggg', 'gwg'], aChristian(), aMonster().at(1, 1))
      )

      await confirmMove(user, 2, 0)

      expect(queryBattleScreen()).toBeNull()
      expectHeroAt(2, 0)
    })

    test('given a boat next to a monster on the water when a hero boards it then no battle starts', async () => {
      const { user } = await setupApp(aShoreScenario({ others: [aMonster().at(2, 0)] }))

      await confirmMove(user, 1, 0)

      expect(queryBattleScreen()).toBeNull()
      expectHeroAt(1, 0)
    })
  })

  describe('holes on the shore', () => {
    test('given a hole on the shore when a hero at sea is sent there then there is no route', async () => {
      const { user } = await setupApp(
        aShoreScenario({ rows: ['gwgg'], others: [anEdric().at(2, 0)] })
      )
      await confirmMove(user, 1, 0)
      await clickHeroInHeroList(user, OTHER_HERO)
      await dig(user)
      await closeInteractionModal(user)
      await endTurns(user, 1)
      await clickHeroInHeroList(user, OTHER_HERO)
      await confirmMove(user, 3, 0)
      await clickHeroInHeroList(user, HERO)

      await clickTile(user, 2, 0)

      expectNoPreview()
    })

    test('given a hero standing on a hole when they go to a boat next to it then they board it', async () => {
      const { user } = await setupApp(aShoreScenario())
      await dig(user)
      await closeInteractionModal(user)
      await endTurns(user, 1)

      await confirmMove(user, 1, 0)

      expectHeroAt(1, 0)
      expect(readOwnerFlags(getBoatEntity())).toEqual(['Red player flag'])
    })
  })

  describe('digging at sea', () => {
    const LOOK_ON_LAND = 'Try looking on land!'

    test('given a hero in a boat when they dig then they are told to look on land and keep their movement points', async () => {
      const { user } = await setupHeroAtSea()

      await dig(user)

      expect(readMessage()).toBe(LOOK_ON_LAND)
      expectMovementPoints(POINTS_AT_SEA)
    })

    test('given a hero in a boat on an object when they dig then they are told to look on land', async () => {
      const { user } = await setupHeroAtSea(aReefScenario())
      await confirmMove(user, REEF_X, 0)
      await closeInteractionModal(user)
      await endTurns(user, 1)

      await dig(user)

      expect(readMessage()).toBe(LOOK_ON_LAND)
    })
  })

  describe('movement points at sea', () => {
    test('given a fast army and Expert Logistics when a day starts at sea then the hero has 1500 movement points', async () => {
      const hero = aChristian()
        .withArmy(FAST_ARMY)
        .withSecondarySkills([{ skill: 'LOGISTICS', level: 'EXPERT' }])

      await setupHeroAtSea(aShoreScenario({ hero }))

      expectMovementPoints(POINTS_AT_SEA, POINTS_AT_SEA)
    })

    test('given an artifact that works on land when a day starts at sea then it adds no movement points', async () => {
      await setupHeroAtSea(aShoreScenario({ hero: aChristian().withArtifacts([BOOTS]) }))

      expectMovementPoints(POINTS_AT_SEA, POINTS_AT_SEA)
    })

    test('given a visit to the Stables this week when a day starts at sea then they add no movement points', async () => {
      const { user } = await setupApp(
        aShoreScenario({
          rows: ['gw', 'gw'],
          hero: aChristian().at(0, 1),
          others: [aBonusObject().withType(STABLES).at(0, 0)]
        })
      )
      await confirmMove(user, 0, 0)
      await closeInteractionModal(user)
      await confirmMove(user, 1, 0)

      await endTurns(user, 1)

      expectHeroAt(1, 0)
      expectMovementPoints(POINTS_AT_SEA, POINTS_AT_SEA)
    })

    test('given a fast army when the hero boards a boat then their maximum is 1500 at once', async () => {
      const { user } = await setupApp(aShoreScenario({ hero: aChristian().withArmy(FAST_ARMY) }))

      await confirmMove(user, 1, 0)

      expectMovementPoints(0, POINTS_AT_SEA)
    })

    test('given a fast army at sea when the hero lands then they have their land maximum at once', async () => {
      const { user } = await setupHeroAtSea(
        aShoreScenario({ rows: ['gwg'], hero: aChristian().withArmy(FAST_ARMY) })
      )

      await confirmMove(user, 2, 0)

      expectMovementPoints(0, FAST_ARMY_LAND_POINTS)
    })
  })

  describe('faster at sea', () => {
    const POINTS_ON_LAND = 1500
    const POINTS_WITH_BASIC_NAVIGATION = 2250

    const withNavigation = (hero, level) =>
      hero.withSecondarySkills([{ skill: 'NAVIGATION', level }])

    const aLevel10Navigator = () => aHero().withName(NAVIGATOR).withExperience(LEVEL_10_EXPERIENCE)

    test.each([
      { level: 'BASIC', points: 2250 },
      { level: 'ADVANCED', points: 3000 },
      { level: 'EXPERT', points: 3750 }
    ])('given $level Navigation when a day starts at sea then the hero has $points movement points', async ({
      level,
      points
    }) => {
      await setupHeroAtSea(aShoreScenario({ hero: withNavigation(aChristian(), level) }))

      expectMovementPoints(points, points)
    })

    test('given Expert Navigation when a day starts on land then it adds no movement points', async () => {
      const { user } = await setupApp(
        aShoreScenario({ hero: withNavigation(aChristian(), 'EXPERT') })
      )

      await endTurns(user, 1)

      expectMovementPoints(POINTS_ON_LAND, POINTS_ON_LAND)
    })

    test('given a Navigation specialist at level 10 with Basic Navigation when a day starts at sea then they have 75 more movement points for each level', async () => {
      const TEN_LEVELS_OF_75 = 750
      const points = POINTS_WITH_BASIC_NAVIGATION + TEN_LEVELS_OF_75

      await setupHeroAtSea(aShoreScenario({ hero: withNavigation(aLevel10Navigator(), 'BASIC') }))

      expectMovementPoints(points, points)
    })

    test('given a Navigation specialist without the skill when a day starts at sea then they have 1500 movement points', async () => {
      await setupHeroAtSea(aShoreScenario({ hero: aLevel10Navigator().withSecondarySkills([]) }))

      expectMovementPoints(POINTS_AT_SEA, POINTS_AT_SEA)
    })

    test('given an artifact that works at sea when a day starts at sea then it adds its movement points', async () => {
      await setupHeroAtSea(aShoreScenario({ hero: aChristian().withArtifacts([SEA_NECKLACE]) }))

      expectMovementPoints(POINTS_AT_SEA + NECKLACE_POINTS_AT_SEA, POINTS_AT_SEA)
    })

    test('given an artifact that works at sea when a day starts on land then it adds no movement points', async () => {
      const { user } = await setupApp(
        aShoreScenario({ hero: aChristian().withArtifacts([SEA_NECKLACE]) })
      )

      await endTurns(user, 1)

      expectMovementPoints(POINTS_ON_LAND, POINTS_ON_LAND)
    })

    test('given Basic Navigation and an artifact that works at sea when a day starts at sea then the artifact adds its own points alone', async () => {
      const hero = withNavigation(aChristian(), 'BASIC').withArtifacts([SEA_NECKLACE])

      await setupHeroAtSea(aShoreScenario({ hero }))

      expectMovementPoints(
        POINTS_WITH_BASIC_NAVIGATION + NECKLACE_POINTS_AT_SEA,
        POINTS_WITH_BASIC_NAVIGATION
      )
    })
  })

  describe('corners of land', () => {
    test('given a corner of land between two water tiles when the hero sails then the boat goes around it', async () => {
      const STRAIGHT_STEP = 100
      const { user } = await setupHeroAtSea(aShoreScenario({ rows: ['gwg', 'gww'] }))

      await confirmMove(user, 2, 1)

      expectBoatAt(2, 1)
      expectMovementPoints(POINTS_AT_SEA - 2 * STRAIGHT_STEP)
    })

    test('given land on both sides of a diagonal step to the shore when the hero lands there then they are ashore', async () => {
      const { user } = await setupHeroAtSea(aShoreScenario({ rows: ['gwg', 'ggg'] }))

      await confirmMove(user, 2, 1)

      expectHeroAt(2, 1)
      expectBoatAt(1, 0)
    })
  })

  describe('monsters on the shore', () => {
    test('given a monster next to a shore tile when the hero lands there then the battle starts', async () => {
      const { user } = await setupHeroAtSea(
        aShoreScenario({ rows: ['gwgg'], others: [aMonster().at(3, 0)] })
      )

      await confirmMove(user, 2, 0)

      expect(getBattleScreen()).toBeTruthy()
    })

    test('given a monster on the shore when the hero sails past it then no battle starts', async () => {
      const { user } = await setupHeroAtSea(
        aShoreScenario({ rows: ['gwwww', 'ggggg'], others: [aMonster().at(3, 1)] })
      )

      await confirmMove(user, 4, 0)

      expectHeroAt(4, 0)
      expect(queryBattleScreen()).toBeNull()
    })
  })

  describe('heroes at sea', () => {
    const STEP = 100

    test("given a hero on the shore when they go to another of the player's heroes in a boat next to it then the exchange screen opens and they stay ashore", async () => {
      const { user } = await setupApp(aHeroOnTheShoreNextTo(anEdric()))

      await confirmMove(user, 1, 0)

      expect(getHeroExchange()).toBeTruthy()
      expectHeroAt(0, 0)
    })

    test('given a hero on the shore who meets a hero in a boat then they pay for that step only', async () => {
      const { user } = await setupApp(aHeroOnTheShoreNextTo(anEdric()))

      await confirmMove(user, 1, 0)

      expect(readMovementPointsOf(HERO).value).toBe(String(1500 - STEP))
    })

    test("given a hero in a boat when they sail to another of the player's heroes in a boat then the exchange screen opens", async () => {
      const { user } = await setupApp(aHeroInABoatNextTo(anEdric()))

      await confirmMove(user, 2, 0)

      expect(getHeroExchange()).toBeTruthy()
      expectBoatAt(1, 0)
    })

    test('given a hero on the shore when they go to an enemy hero in a boat next to it then the battle starts', async () => {
      const { user } = await setupApp(aHeroOnTheShoreNextTo(anEnemy()))

      await confirmMove(user, 1, 0)

      expect(getBattleScreen()).toBeTruthy()
    })

    test('given a hero in a boat when they sail to an enemy hero in a boat then the battle starts', async () => {
      const { user } = await setupApp(aHeroInABoatNextTo(anEnemy()))

      await confirmMove(user, 2, 0)

      expect(getBattleScreen()).toBeTruthy()
    })

    test.each([
      { whose: "another of the player's heroes", other: anEdric },
      { whose: 'an enemy hero', other: anEnemy }
    ])('given a hero in a boat when they are sent to $whose on the shore then there is no route', async ({
      other
    }) => {
      const { user } = await setupApp(
        aScenarioOf(['wg'], aChristian(), aBoat().at(0, 0), other().at(1, 0))
      )

      await clickTile(user, 1, 0)

      expectNoPreview()
    })

    test('given a hero in a boat away from the shore when a hero ashore is sent to them then there is no route', async () => {
      const { user } = await setupApp(
        aScenarioOf(['gww'], aChristian(), ...inABoat(anEdric(), 2, 0))
      )

      await clickTile(user, 2, 0)

      expectNoPreview()
    })

    test('given an enemy hero beaten in a boat then the boat is gone, also after a reload', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = () => aSeaBattle({ army: ARMY_THAT_WINS, enemyArmy: WEAK_ARMY })
      const { user } = await setupApp(scenario(), { eventLog })
      await confirmMove(user, 1, 0)
      await winBattle(user)
      await waitMs()
      expect(getBoatEntity(OTHER_BOAT)).toBeNull()

      await setupApp(scenario(), { eventLog })

      expect(getBoatEntity(OTHER_BOAT)).toBeNull()
    })

    test("given the player's hero attacks from a boat when they are beaten then their boat is gone", async () => {
      const { user } = await setupApp(aSeaBattle({ army: WEAK_ARMY, enemyArmy: ARMY_THAT_WINS }))
      await confirmMove(user, 1, 0)

      await winBattle(user)
      await waitMs()

      expect(getBoatEntity()).toBeNull()
      expectBoatAt(1, 0, OTHER_BOAT)
    })

    test("given the player's hero attacks from a boat when they retreat then their boat is gone", async () => {
      const { user } = await setupApp(aSeaBattle({ army: ARMY_THAT_WINS, enemyArmy: WEAK_ARMY }))
      await confirmMove(user, 1, 0)

      await retreat(user)
      await closeResultsAndWait(user)

      expect(getBoatEntity()).toBeNull()
      expectBoatAt(1, 0, OTHER_BOAT)
    })

    test('given a hero who wins a battle at sea then they are still in their boat', async () => {
      const { user } = await setupApp(aSeaBattle({ army: ARMY_THAT_WINS, enemyArmy: WEAK_ARMY }))
      await confirmMove(user, 1, 0)
      await winBattle(user)
      await waitMs()

      await confirmMove(user, 1, 0)

      expectHeroAt(1, 0)
      expectBoatAt(1, 0)
    })

    test("given a hero the map places on a boat's tile when the game starts then they are in the boat", async () => {
      const { user } = await setupApp(aScenarioOf(['ww'], aChristian(), aBoat().at(0, 0)))

      expect(readOwnerFlags(getBoatEntity())).toEqual(['Red player flag'])
      await confirmMove(user, 1, 0)

      expectBoatAt(1, 0)
    })

    test('given a hero who starts at sea with Navigation and an artifact that works at sea then they have their movement points at sea on day 1', async () => {
      const POINTS_WITH_BASIC_NAVIGATION = 2250
      const hero = aChristian()
        .withSecondarySkills([{ skill: 'NAVIGATION', level: 'BASIC' }])
        .withArtifacts([SEA_NECKLACE, BOOTS])

      await setupApp(aScenarioOf(['ww'], hero, aBoat().at(0, 0)))

      expectMovementPoints(
        POINTS_WITH_BASIC_NAVIGATION + NECKLACE_POINTS_AT_SEA,
        POINTS_WITH_BASIC_NAVIGATION
      )
    })
  })

  describe('battlefields at sea', () => {
    const RUNNERS = 'Runners'
    const HALF_THE_FIELD = 9
    const MOST_OF_THE_FIELD = 13

    const ONE_HEX = { width: 1, height: 1, blocked: [0] }
    const LAND_ROCK = { ...ONE_HEX, terrains: ['grass', 'beach', 'water'] }
    const DECK_BARREL = { ...ONE_HEX, terrains: ['deck'] }

    const aRunner = (speed) =>
      aCreatureDefinition().withName('Runner').withNamePlural(RUNNERS).withSpeed(speed).build()

    const withBattle = (scenario, { battleObstacles = {}, runnerSpeed = HALF_THE_FIELD } = {}) =>
      scenario.withDefinitions({
        ...gameDefinitions,
        monsters: { ...gameDefinitions.monsters, RUNNER: aRunner(runnerSpeed) },
        battleObstacles
      })

    const aShipToShip = ({
      army = [{ creature: 'RUNNER', count: 10 }],
      enemyArmy = WEAK_ARMY,
      ...battle
    } = {}) => withBattle(aSeaBattle({ army, enemyArmy }), battle)

    const inRow = (row, columns) => columns.map((column) => ({ row, column }))

    const GAP = [
      ...inRow(1, [6, 7, 8, 9]),
      ...inRow(2, [7, 8, 9]),
      ...inRow(4, [7, 8, 9]),
      ...inRow(5, [7, 8, 9]),
      ...inRow(6, [7, 8, 9]),
      ...inRow(7, [7, 8, 9]),
      ...inRow(8, [7, 8, 9]),
      ...inRow(10, [6, 7, 8, 9, 10]),
      ...inRow(11, [6, 7, 8, 9, 10])
    ]

    test('given a hero ashore who attacks a hero in a boat then they fight on the deck, with its obstacles', async () => {
      await startBattle(
        withBattle(aHeroOnTheShoreNextTo(anEnemy()), { battleObstacles: { DECK_BARREL } })
      )

      expect(readBattleObstacles().length).toBeGreaterThan(0)
      expect(readBattleGap()).toEqual([])
    })

    test('given two heroes in boats then they fight ship to ship, with the gap between the ships and no obstacles', async () => {
      await startBattle(aShipToShip({ battleObstacles: { DECK_BARREL, LAND_ROCK } }))

      expect(readBattleGap()).toEqual(GAP)
      expect(readBattleObstacles()).toEqual([])
    })

    test('given ship to ship then a walking stack cannot enter the gap', async () => {
      await startBattle(aShipToShip())

      expect(isBattleHexReachable(6, 6)).toBe(true)
      expect(isBattleHexReachable(6, 7)).toBe(false)
    })

    test('given ship to ship when a walking stack is sent to the other ship then it crosses by a gangplank', async () => {
      const { user } = await startBattle(aShipToShip({ runnerSpeed: MOST_OF_THE_FIELD }), {
        battleStepDelayMs: 5
      })
      const stopRecording = recordStackHexes(RUNNERS)

      await clickBattleHex(user, 3, 10)
      await waitMs(100)

      const path = stopRecording()
      expect(path.at(-1)).toEqual({ row: 3, column: 10 })
      expect(path).toContainEqual({ row: 3, column: 8 })
    })

    test('given ship to ship then a flying stack crosses the gap but cannot land on it', async () => {
      await startBattle(aShipToShip({ army: FAST_ARMY }))

      expect(isBattleHexReachable(6, 8)).toBe(false)
      expect(isBattleHexReachable(6, 13)).toBe(true)
    })

    test('given ship to ship when Auto combat plays the battle then it ends', async () => {
      const { user } = await startBattle(
        aShipToShip({
          army: [{ creature: 'SWORDSMAN', count: 20 }],
          enemyArmy: [{ creature: 'PIKEMAN', count: 20 }]
        })
      )

      await clickBattleButton(user, 'Auto combat')
      await waitForBattleToEnd()

      expect(queryBattleScreen()).toBeNull()
    })

    test('given ship to ship when the page reloads then the gap is still there', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aShipToShip()
      await startBattle(scenario, { eventLog })

      await reloadBattle(scenario, { eventLog })

      expect(readBattleGap()).toEqual(GAP)
    })
  })

  describe('spells at sea', () => {
    test('given a hero at sea when they cast Dimension Door onto water then they arrive there in the boat', async () => {
      const { user } = await setupHeroAtSea(aCasterScenario())

      await castDimensionDoorTo(user, 5, 0)

      expectHeroAt(5, 0)
      expectBoatAt(5, 0)
      expect(readHeroListSpellPoints().value).toBe('80')
      expectMovementPoints(POINTS_AT_SEA - DOOR_MOVEMENT_POINTS)
    })

    test('given a hero at sea when they cast Dimension Door onto a clear shore tile then it fails and the cast is spent', async () => {
      const { user } = await setupHeroAtSea(aCasterScenario())

      await castDimensionDoorTo(user, 6, 0)

      expect(readMessage()).toBe('Dimension Door failed!')
      expectHeroAt(1, 0)
      expectBoatAt(1, 0)
      expect(readHeroListSpellPoints().value).toBe('80')
      expectMovementPoints(POINTS_AT_SEA - DOOR_MOVEMENT_POINTS)
    })

    test("given a Dimension Door that failed at sea when the hero casts it again then the day's casts are used up", async () => {
      const { user } = await setupHeroAtSea(aCasterScenario())
      await castDimensionDoorTo(user, 6, 0)
      await closeInteractionModal(user)

      await castSpellFromMap(user, 'Dimension Door')

      expect(readMessage()).toBe('Christian is not skilled enough to cast this spell again today.')
    })

    test('given a hero at sea casting Dimension Door when the mouse is over a clear shore tile then the cursor is the Dimension Door one', async () => {
      await loadAppStyles()
      const { user } = await setupHeroAtSea(aCasterScenario())
      await castSpellFromMap(user, 'Dimension Door')

      await hoverTile(user, 6, 0)

      expect(getMapCursor()).toBe('dimension-door')
    })

    test('given a hero at sea casting Dimension Door when the player clicks an empty boat then the cursor is the arrow and nothing is cast', async () => {
      await loadAppStyles()
      const { user } = await setupHeroAtSea(
        aCasterScenario({ others: [aBoat().withId('boat-2').at(4, 0)] })
      )
      await castSpellFromMap(user, 'Dimension Door')

      await hoverTile(user, 4, 0)
      const cursor = getMapCursor()
      await clickTile(user, 4, 0)

      expect(cursor).toBe('arrow')
      expectHeroAt(1, 0)
      expect(readHeroListSpellPoints().value).toBe('100')
    })

    test("given a hero at sea when they cast Fly then they are told it can't affect a boat and keep their spell points", async () => {
      const { user } = await setupHeroAtSea(aCasterScenario())

      await castSpellFromMap(user, 'Fly')

      expect(readMessage()).toBe('The flight spell is not powerful enough to affect a boat.')
      expect(readHeroListSpellPoints().value).toBe('100')
    })

    test('given a hero at sea when they cast Town Portal then they are told they must be on land and nothing is spent', async () => {
      const { user } = await setupHeroAtSea(aTownScenario())

      await castSpellFromMap(user, 'Town Portal')

      expect(readMessage()).toBe(TOWN_PORTAL_NEEDS_LAND)
      expectHeroAt(1, 0)
      expect(readHeroListSpellPoints().value).toBe('100')
      expectMovementPoints(POINTS_AT_SEA)
    })

    test('given a hero at sea with Advanced Earth Magic when they cast Town Portal then they are told they must be on land without picking a town', async () => {
      const hero = aCaster().withSecondarySkills([{ skill: 'EARTH_MAGIC', level: 'ADVANCED' }])
      const { user } = await setupHeroAtSea(aTownScenario({ hero }))

      await castSpellFromMap(user, 'Town Portal')

      expect(readMessage()).toBe(TOWN_PORTAL_NEEDS_LAND)
      expect(queryTownPortalWindow()).toBeNull()
    })
  })
})
