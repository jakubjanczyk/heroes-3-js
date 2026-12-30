// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { getTownInTownList } from './adventure-panels.utils.js'
import { createMemoryEventLog, readGameData, setupMovementBehaviorApp } from './app.utils.js'
import { aCreatureDefinition, aHero, aScenario, aTown, aTownDefinition } from './builders.js'
import { queryRecruitWindow, readChosenRecruitCreature } from './recruit-window.utils.js'
import {
  buildInTown,
  clickBuildingOnPicture,
  clickHousesOnPicture,
  holdRightButtonOnBuildingOnPicture,
  hoverBuildingOnPicture,
  hoverHousesOnPicture,
  leaveTown,
  queryBuildingPopup,
  queryFortWindow,
  queryHall,
  queryTavern,
  readBuildingDescription,
  readDwellingBox,
  readHall,
  readTownBackdrop,
  readTownHouses,
  readTownMessage,
  readTownPicture,
  readTownStatusBar,
  releaseRightButton,
  unhoverBuildingOnPicture
} from './town-screen.utils.js'

const gameDefinitions = {
  hero: { name: 'Sir Christian' },
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  towns: readGameData('towns.json'),
  buildings: readGameData('buildings.json')
}

const aWhitemoon = (buildings = []) =>
  aTown().named('Whitemoon').ownedByPlayer().withBuildings(buildings)

const aPictureScenario = (buildings) =>
  aScenario()
    .withSize(8, 7)
    .withEntities(aHero().at(4, 5), aWhitemoon(buildings).at(4, 3))
    .withDefinitions(gameDefinitions)
    .withStartingResources({ GOLD_PILE: 20000, WOOD_PILE: 20, ORE_PILE: 20 })

const WOODLAND = 'WOODLAND'
const TREANT = 'TREANT'
const ELDER_TREANT = 'ELDER_TREANT'
const TREANT_GROWTH = 8
const MOONWELL_TEXT = 'The Moonwell soothes the town.'

const woodlandDefinitions = {
  ...gameDefinitions,
  monsters: {
    ...gameDefinitions.monsters,
    [TREANT]: aCreatureDefinition()
      .withName('Treant')
      .withNamePlural('Treants')
      .withTier(1)
      .withGrowth(TREANT_GROWTH)
      .withCost({ GOLD_PILE: 90, GEMS_PILE: 1 })
      .withUpgradesTo(ELDER_TREANT)
      .build(),
    [ELDER_TREANT]: aCreatureDefinition()
      .withName('Elder Treant')
      .withNamePlural('Elder Treants')
      .withTier(1)
      .withGrowth(TREANT_GROWTH)
      .withCost({ GOLD_PILE: 120, GEMS_PILE: 2 })
      .build()
  },
  towns: {
    ...gameDefinitions.towns,
    [WOODLAND]: aTownDefinition()
      .withName('Woodland')
      .withBuildings({
        TREANT_GROVE: { name: 'Treant Grove', cost: { GOLD_PILE: 500 }, creature: TREANT },
        UPG_TREANT_GROVE: {
          name: 'Upg. Treant Grove',
          cost: { GOLD_PILE: 500 },
          requires: ['TREANT_GROVE'],
          upgrades: 'TREANT_GROVE',
          creature: ELDER_TREANT
        },
        MOONWELL: { name: 'Moonwell', cost: { GOLD_PILE: 500 }, description: MOONWELL_TEXT }
      })
      .withHall([[['VILLAGE_HALL', 'TOWN_HALL']], [['TREANT_GROVE']]])
      .withPicture({
        VILLAGE_HALL: { x: 100, y: 100 },
        TAVERN: { x: 200, y: 100 },
        TREANT_GROVE: { x: 300, y: 100 },
        UPG_TREANT_GROVE: { x: 300, y: 100 },
        MOONWELL: { x: 400, y: 100 }
      })
      .build()
  }
}

const anElmhollow = (buildings = []) =>
  aTown()
    .withId('town-2')
    .withType(WOODLAND)
    .named('Elmhollow')
    .ownedByPlayer()
    .withBuildings(buildings)

async function startInElmhollow(buildings) {
  const app = await setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(8, 7)
      .withEntities(aHero().at(4, 5), anElmhollow(buildings).at(4, 3))
      .withDefinitions(woodlandDefinitions)
      .withStartingResources({ GOLD_PILE: 20000 })
      .build(),
    appConfig: { interactionModalTransitionMs: 0 }
  })
  await app.user.dblClick(getTownInTownList('Elmhollow'))
  return app
}

const anElfwind = (buildings = []) =>
  aTown()
    .withId('town-3')
    .withType('RAMPART')
    .named('Elfwind')
    .ownedByPlayer()
    .withBuildings(buildings)

async function startInElfwind(buildings) {
  const app = await setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(8, 7)
      .withEntities(aHero().at(4, 5), anElfwind(buildings).at(4, 3))
      .withDefinitions(gameDefinitions)
      .build(),
    appConfig: { interactionModalTransitionMs: 0 }
  })
  await app.user.dblClick(getTownInTownList('Elfwind'))
  return app
}

const aCloudspire = (buildings = []) =>
  aTown()
    .withId('town-4')
    .withType('TOWER')
    .named('Cloudspire')
    .ownedByPlayer()
    .withBuildings(buildings)

async function startInCloudspire(buildings) {
  const app = await setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(8, 7)
      .withEntities(aHero().at(4, 5), aCloudspire(buildings).at(4, 3))
      .withDefinitions(gameDefinitions)
      .build(),
    appConfig: { interactionModalTransitionMs: 0 }
  })
  await app.user.dblClick(getTownInTownList('Cloudspire'))
  return app
}

const aBrimstone = (buildings = []) =>
  aTown()
    .withId('town-5')
    .withType('INFERNO')
    .named('Brimstone')
    .ownedByPlayer()
    .withBuildings(buildings)

const aGravemoor = (buildings = []) =>
  aTown()
    .withId('town-7')
    .withType('NECROPOLIS')
    .named('Gravemoor')
    .ownedByPlayer()
    .withBuildings(buildings)

const aShadowdeep = (buildings = []) =>
  aTown()
    .withId('town-6')
    .withType('DUNGEON')
    .named('Shadowdeep')
    .ownedByPlayer()
    .withBuildings(buildings)

const aRockfang = (buildings = []) =>
  aTown()
    .withId('town-8')
    .withType('STRONGHOLD')
    .named('Rockfang')
    .ownedByPlayer()
    .withBuildings(buildings)

const aMirefen = (buildings = []) =>
  aTown()
    .withId('town-9')
    .withType('FORTRESS')
    .named('Mirefen')
    .ownedByPlayer()
    .withBuildings(buildings)

const aStarcrest = (buildings = []) =>
  aTown()
    .withId('town-10')
    .withType('CONFLUX')
    .named('Starcrest')
    .ownedByPlayer()
    .withBuildings(buildings)

async function startInStarcrest(buildings) {
  const app = await setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(8, 7)
      .withEntities(aHero().at(4, 5), aStarcrest(buildings).at(4, 3))
      .withDefinitions(gameDefinitions)
      .build(),
    appConfig: { interactionModalTransitionMs: 0 }
  })
  await app.user.dblClick(getTownInTownList('Starcrest'))
  return app
}

async function startInMirefen(buildings) {
  const app = await setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(8, 7)
      .withEntities(aHero().at(4, 5), aMirefen(buildings).at(4, 3))
      .withDefinitions(gameDefinitions)
      .build(),
    appConfig: { interactionModalTransitionMs: 0 }
  })
  await app.user.dblClick(getTownInTownList('Mirefen'))
  return app
}

async function startInRockfang(buildings) {
  const app = await setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(8, 7)
      .withEntities(aHero().at(4, 5), aRockfang(buildings).at(4, 3))
      .withDefinitions(gameDefinitions)
      .build(),
    appConfig: { interactionModalTransitionMs: 0 }
  })
  await app.user.dblClick(getTownInTownList('Rockfang'))
  return app
}

async function startInShadowdeep(buildings) {
  const app = await setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(8, 7)
      .withEntities(aHero().at(4, 5), aShadowdeep(buildings).at(4, 3))
      .withDefinitions(gameDefinitions)
      .build(),
    appConfig: { interactionModalTransitionMs: 0 }
  })
  await app.user.dblClick(getTownInTownList('Shadowdeep'))
  return app
}

async function startInGravemoor(buildings) {
  const app = await setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(8, 7)
      .withEntities(aHero().at(4, 5), aGravemoor(buildings).at(4, 3))
      .withDefinitions(gameDefinitions)
      .build(),
    appConfig: { interactionModalTransitionMs: 0 }
  })
  await app.user.dblClick(getTownInTownList('Gravemoor'))
  return app
}

async function startInBrimstone(buildings) {
  const app = await setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(8, 7)
      .withEntities(aHero().at(4, 5), aBrimstone(buildings).at(4, 3))
      .withDefinitions(gameDefinitions)
      .build(),
    appConfig: { interactionModalTransitionMs: 0 }
  })
  await app.user.dblClick(getTownInTownList('Brimstone'))
  return app
}

async function startInWhitemoon(buildings, options = {}) {
  const app = await setupMovementBehaviorApp({
    loadGameOptions: aPictureScenario(buildings).build(),
    appConfig: { interactionModalTransitionMs: 0 },
    ...options
  })
  await app.user.dblClick(getTownInTownList('Whitemoon'))
  return app
}

describe('town picture behavior', () => {
  describe('what it shows', () => {
    test('a Castle town shows the Castle by the sea', async () => {
      await startInWhitemoon([])

      expect(readTownBackdrop()).toBe('The Castle by the sea')
    })

    test('a town with nothing else built shows its Village Hall', async () => {
      await startInWhitemoon([])

      expect(readTownPicture()).toEqual(['Village Hall'])
    })

    test('shows each building the town has built', async () => {
      await startInWhitemoon(['TAVERN', 'BLACKSMITH', 'FORT', 'GUARDHOUSE'])

      expect(readTownPicture()).toEqual([
        'Blacksmith',
        'Fort',
        'Guardhouse',
        'Tavern',
        'Village Hall'
      ])
    })

    test.each([
      { built: ['FORT', 'CITADEL', 'CASTLE'], shown: ['Castle', 'Village Hall'] },
      { built: ['TOWN_HALL', 'CITY_HALL', 'CAPITOL'], shown: ['Capitol'] },
      {
        built: ['MAGE_GUILD_1', 'MAGE_GUILD_2', 'MAGE_GUILD_3'],
        shown: ['Mage Guild Level 3', 'Village Hall']
      },
      {
        built: ['FORT', 'GUARDHOUSE', 'UPG_GUARDHOUSE'],
        shown: ['Fort', 'Upg. Guardhouse', 'Village Hall']
      }
    ])('shows only the highest building of a chain: $built', async ({ built, shown }) => {
      await startInWhitemoon(built)

      expect(readTownPicture()).toEqual(shown)
    })

    test('shows the Brotherhood of the Sword next to the Tavern', async () => {
      await startInWhitemoon(['TAVERN', 'BROTHERHOOD_OF_THE_SWORD'])

      expect(readTownPicture()).toEqual(['Brotherhood of the Sword', 'Tavern', 'Village Hall'])
    })

    test('shows the Griffin Bastion next to the Griffin Tower', async () => {
      await startInWhitemoon(['GRIFFIN_TOWER', 'GRIFFIN_BASTION'])

      expect(readTownPicture()).toEqual(['Griffin Bastion', 'Griffin Tower', 'Village Hall'])
    })

    test('shows a building built in the Hall once the Hall closes', async () => {
      const { user } = await startInWhitemoon([])

      await buildInTown(user, 'Tavern')

      expect(readTownPicture()).toEqual(['Tavern', 'Village Hall'])
    })

    test('after a reload, shows the buildings built in the town', async () => {
      const eventLog = createMemoryEventLog()
      const { user } = await startInWhitemoon([], { eventLog })
      await buildInTown(user, 'Tavern')

      await setupMovementBehaviorApp({
        loadGameOptions: aPictureScenario([]).build(),
        appConfig: { interactionModalTransitionMs: 0 },
        eventLog
      })

      expect(readTownPicture()).toEqual(['Tavern', 'Village Hall'])
    })
  })

  describe('hovering', () => {
    test("hovering a building shows its name in the town's status bar", async () => {
      const { user } = await startInWhitemoon(['TAVERN'])

      await hoverBuildingOnPicture(user, 'Tavern')

      expect(readTownStatusBar()).toBe('Tavern')
    })

    test("moving off a building clears the town's status bar", async () => {
      const { user } = await startInWhitemoon(['TAVERN'])
      await hoverBuildingOnPicture(user, 'Tavern')

      await unhoverBuildingOnPicture(user, 'Tavern')

      expect(readTownStatusBar()).toBe('')
    })
  })

  describe('clicking', () => {
    test("clicking a dwelling opens its creature's recruit window", async () => {
      const { user } = await startInWhitemoon(['FORT', 'GUARDHOUSE'])

      await clickBuildingOnPicture(user, 'Guardhouse')

      expect(queryRecruitWindow('Recruit Pikemen')).toBeTruthy()
    })

    test('clicking an upgraded dwelling opens the recruit window with the upgraded creature chosen', async () => {
      const { user } = await startInWhitemoon(['FORT', 'GUARDHOUSE', 'UPG_GUARDHOUSE'])

      await clickBuildingOnPicture(user, 'Upg. Guardhouse')

      expect(readChosenRecruitCreature()).toBe('Halberdiers')
    })

    test('reopening town keeps the upgraded Griffin Tower available for recruitment', async () => {
      const { user } = await startInWhitemoon(['GRIFFIN_TOWER', 'UPG_GRIFFIN_TOWER'])
      await leaveTown(user)

      await user.dblClick(getTownInTownList('Whitemoon'))
      await clickBuildingOnPicture(user, 'Upg. Griffin Tower')

      expect(readChosenRecruitCreature()).toBe('Royal Griffins')
    })

    test("clicking the Griffin Bastion opens the Griffins' recruit window", async () => {
      const { user } = await startInWhitemoon(['GRIFFIN_TOWER', 'GRIFFIN_BASTION'])

      await clickBuildingOnPicture(user, 'Griffin Bastion')

      expect(queryRecruitWindow('Recruit Griffins')).toBeTruthy()
    })

    test('clicking the fort opens the Fort window', async () => {
      const { user } = await startInWhitemoon(['FORT', 'CITADEL'])

      await clickBuildingOnPicture(user, 'Citadel')

      expect(queryFortWindow('Citadel')).toBeTruthy()
    })

    test('clicking the hall opens the Hall', async () => {
      const { user } = await startInWhitemoon([])

      await clickBuildingOnPicture(user, 'Village Hall')

      expect(queryHall()).toBeTruthy()
    })

    test('clicking a building with no screen of its own shows its description', async () => {
      const { user } = await startInElmhollow(['MOONWELL'])

      await clickBuildingOnPicture(user, 'Moonwell')

      expect(readTownMessage()).toBe(MOONWELL_TEXT)
    })

    test('clicking the Brotherhood of the Sword opens the Tavern window', async () => {
      const { user } = await startInWhitemoon(['TAVERN', 'BROTHERHOOD_OF_THE_SWORD'])

      await clickBuildingOnPicture(user, 'Brotherhood of the Sword')

      expect(queryTavern()).toBeTruthy()
    })
  })

  describe('a town of another type', () => {
    test("shows the buildings its type's picture places", async () => {
      await startInElmhollow(['TAVERN', 'TREANT_GROVE'])

      expect(readTownPicture()).toEqual(['Tavern', 'Treant Grove', 'Village Hall'])
    })

    test("leaves out a building its type's picture has no place for", async () => {
      await startInElmhollow(['TAVERN', 'BLACKSMITH'])

      expect(readTownPicture()).toEqual(['Tavern', 'Village Hall'])
    })

    test('a type without art of its own shows a plain backdrop', async () => {
      await startInElmhollow([])

      expect(readTownBackdrop()).toBe('Plain backdrop')
    })

    test('opened after a Castle town, it shows its own backdrop', async () => {
      const { user } = await setupMovementBehaviorApp({
        loadGameOptions: aScenario()
          .withSize(16, 7)
          .withEntities(aHero().at(0, 6), aWhitemoon().at(4, 3), anElmhollow().at(12, 3))
          .withDefinitions(woodlandDefinitions)
          .build(),
        appConfig: { interactionModalTransitionMs: 0 }
      })
      await user.dblClick(getTownInTownList('Whitemoon'))
      await leaveTown(user)

      await user.dblClick(getTownInTownList('Elmhollow'))

      expect(readTownBackdrop()).toBe('Plain backdrop')
    })

    test("clicking its dwelling opens its creature's recruit window", async () => {
      const { user } = await startInElmhollow(['TREANT_GROVE'])

      await clickBuildingOnPicture(user, 'Treant Grove')

      expect(queryRecruitWindow('Recruit Treants')).toBeTruthy()
    })

    test("clicking its hall opens the Hall with its type's rows", async () => {
      const { user } = await startInElmhollow([])

      await clickBuildingOnPicture(user, 'Village Hall')

      expect(readHall()).toEqual([['Town Hall'], ['Treant Grove']])
    })

    test('a building built from its Hall shows on its picture', async () => {
      const { user } = await startInElmhollow([])

      await buildInTown(user, 'Treant Grove')

      expect(readTownPicture()).toEqual(['Treant Grove', 'Village Hall'])
    })
  })

  describe('a Rampart town', () => {
    test("shows Rampart's misty valley", async () => {
      await startInElfwind([])

      expect(readTownBackdrop()).toBe("Rampart's misty valley")
    })

    test.each([
      { hall: 'Village Hall', built: [], houses: 0 },
      { hall: 'Town Hall', built: ['TOWN_HALL'], houses: 1 },
      { hall: 'City Hall', built: ['TOWN_HALL', 'CITY_HALL'], houses: 2 },
      { hall: 'Capitol', built: ['TOWN_HALL', 'CITY_HALL', 'CAPITOL'], houses: 3 }
    ])('with a $hall shows $houses groups of village houses', async ({ built, houses }) => {
      await startInElfwind(built)

      expect(readTownHouses()).toBe(houses)
    })

    test('a Castle town shows no village houses, whatever its hall', async () => {
      await startInWhitemoon(['TOWN_HALL', 'CITY_HALL', 'CAPITOL'])

      expect(readTownHouses()).toBe(0)
    })

    test('hovering the village houses leaves the status bar empty', async () => {
      const { user } = await startInElfwind(['TOWN_HALL'])

      await hoverHousesOnPicture(user)

      expect(readTownStatusBar()).toBe('')
    })

    test('clicking the village houses opens nothing', async () => {
      const { user } = await startInElfwind(['TOWN_HALL'])

      await clickHousesOnPicture(user)

      expect(queryHall()).toBeNull()
    })

    test('a Castle town opened after it shows the Castle by the sea', async () => {
      const { user } = await setupMovementBehaviorApp({
        loadGameOptions: aScenario()
          .withSize(16, 7)
          .withEntities(aHero().at(0, 6), aWhitemoon().at(4, 3), anElfwind().at(12, 3))
          .withDefinitions(gameDefinitions)
          .build(),
        appConfig: { interactionModalTransitionMs: 0 }
      })
      await user.dblClick(getTownInTownList('Elfwind'))
      await leaveTown(user)

      await user.dblClick(getTownInTownList('Whitemoon'))

      expect(readTownBackdrop()).toBe('The Castle by the sea')
    })
  })
  describe('a Tower town', () => {
    test("shows Tower's snowy peaks", async () => {
      await startInCloudspire([])

      expect(readTownBackdrop()).toBe("Tower's snowy peaks")
    })

    test.each([
      { hall: 'Town Hall', built: ['TOWN_HALL'] },
      { hall: 'City Hall', built: ['TOWN_HALL', 'CITY_HALL'] },
      { hall: 'Capitol', built: ['TOWN_HALL', 'CITY_HALL', 'CAPITOL'] }
    ])('with a $hall shows no village houses', async ({ built }) => {
      await startInCloudspire(built)

      expect(readTownHouses()).toBe(0)
    })

    test('a Castle town opened after it shows the Castle by the sea', async () => {
      const { user } = await setupMovementBehaviorApp({
        loadGameOptions: aScenario()
          .withSize(16, 7)
          .withEntities(aHero().at(0, 6), aWhitemoon().at(4, 3), aCloudspire().at(12, 3))
          .withDefinitions(gameDefinitions)
          .build(),
        appConfig: { interactionModalTransitionMs: 0 }
      })
      await user.dblClick(getTownInTownList('Cloudspire'))
      await leaveTown(user)

      await user.dblClick(getTownInTownList('Whitemoon'))

      expect(readTownBackdrop()).toBe('The Castle by the sea')
    })
  })

  describe('an Inferno town', () => {
    test("shows Inferno's burning plain", async () => {
      await startInBrimstone([])

      expect(readTownBackdrop()).toBe("Inferno's burning plain")
    })

    test.each([
      { hall: 'Town Hall', built: ['TOWN_HALL'] },
      { hall: 'City Hall', built: ['TOWN_HALL', 'CITY_HALL'] },
      { hall: 'Capitol', built: ['TOWN_HALL', 'CITY_HALL', 'CAPITOL'] }
    ])('with a $hall shows no village houses', async ({ built }) => {
      await startInBrimstone(built)

      expect(readTownHouses()).toBe(0)
    })

    test('a Castle town opened after it shows the Castle by the sea', async () => {
      const { user } = await setupMovementBehaviorApp({
        loadGameOptions: aScenario()
          .withSize(16, 7)
          .withEntities(aHero().at(0, 6), aWhitemoon().at(4, 3), aBrimstone().at(12, 3))
          .withDefinitions(gameDefinitions)
          .build(),
        appConfig: { interactionModalTransitionMs: 0 }
      })
      await user.dblClick(getTownInTownList('Brimstone'))
      await leaveTown(user)

      await user.dblClick(getTownInTownList('Whitemoon'))

      expect(readTownBackdrop()).toBe('The Castle by the sea')
    })
  })

  describe('a Necropolis town', () => {
    test("shows Necropolis's graveyard at night", async () => {
      await startInGravemoor([])

      expect(readTownBackdrop()).toBe("Necropolis's graveyard at night")
    })

    test.each([
      { hall: 'Village Hall', built: [], houses: 0 },
      { hall: 'Town Hall', built: ['TOWN_HALL'], houses: 1 },
      { hall: 'City Hall', built: ['TOWN_HALL', 'CITY_HALL'], houses: 2 },
      { hall: 'Capitol', built: ['TOWN_HALL', 'CITY_HALL', 'CAPITOL'], houses: 3 }
    ])('with a $hall shows $houses groups of village houses', async ({ built, houses }) => {
      await startInGravemoor(built)

      expect(readTownHouses()).toBe(houses)
    })

    test('a Castle town opened after it shows the Castle by the sea', async () => {
      const { user } = await setupMovementBehaviorApp({
        loadGameOptions: aScenario()
          .withSize(16, 7)
          .withEntities(aHero().at(0, 6), aWhitemoon().at(4, 3), aGravemoor().at(12, 3))
          .withDefinitions(gameDefinitions)
          .build(),
        appConfig: { interactionModalTransitionMs: 0 }
      })
      await user.dblClick(getTownInTownList('Gravemoor'))
      await leaveTown(user)

      await user.dblClick(getTownInTownList('Whitemoon'))

      expect(readTownBackdrop()).toBe('The Castle by the sea')
    })
  })

  describe('a Dungeon town', () => {
    test("shows Dungeon's underground cavern", async () => {
      await startInShadowdeep([])

      expect(readTownBackdrop()).toBe("Dungeon's underground cavern")
    })

    test.each([
      { hall: 'Town Hall', built: ['TOWN_HALL'] },
      { hall: 'City Hall', built: ['TOWN_HALL', 'CITY_HALL'] },
      { hall: 'Capitol', built: ['TOWN_HALL', 'CITY_HALL', 'CAPITOL'] }
    ])('with a $hall shows no village houses', async ({ built }) => {
      await startInShadowdeep(built)

      expect(readTownHouses()).toBe(0)
    })

    test('a Castle town opened after it shows the Castle by the sea', async () => {
      const { user } = await setupMovementBehaviorApp({
        loadGameOptions: aScenario()
          .withSize(16, 7)
          .withEntities(aHero().at(0, 6), aWhitemoon().at(4, 3), aShadowdeep().at(12, 3))
          .withDefinitions(gameDefinitions)
          .build(),
        appConfig: { interactionModalTransitionMs: 0 }
      })
      await user.dblClick(getTownInTownList('Shadowdeep'))
      await leaveTown(user)

      await user.dblClick(getTownInTownList('Whitemoon'))

      expect(readTownBackdrop()).toBe('The Castle by the sea')
    })
  })

  describe('a Stronghold town', () => {
    test("shows Stronghold's rocky canyon", async () => {
      await startInRockfang([])

      expect(readTownBackdrop()).toBe("Stronghold's rocky canyon")
    })

    test.each([
      { hall: 'Town Hall', built: ['TOWN_HALL'] },
      { hall: 'City Hall', built: ['TOWN_HALL', 'CITY_HALL'] },
      { hall: 'Capitol', built: ['TOWN_HALL', 'CITY_HALL', 'CAPITOL'] }
    ])('with a $hall shows no village houses', async ({ built }) => {
      await startInRockfang(built)

      expect(readTownHouses()).toBe(0)
    })

    test('a Castle town opened after it shows the Castle by the sea', async () => {
      const { user } = await setupMovementBehaviorApp({
        loadGameOptions: aScenario()
          .withSize(16, 7)
          .withEntities(aHero().at(0, 6), aWhitemoon().at(4, 3), aRockfang().at(12, 3))
          .withDefinitions(gameDefinitions)
          .build(),
        appConfig: { interactionModalTransitionMs: 0 }
      })
      await user.dblClick(getTownInTownList('Rockfang'))
      await leaveTown(user)

      await user.dblClick(getTownInTownList('Whitemoon'))

      expect(readTownBackdrop()).toBe('The Castle by the sea')
    })
  })

  describe('a Fortress town', () => {
    test("shows Fortress's swamp", async () => {
      await startInMirefen([])

      expect(readTownBackdrop()).toBe("Fortress's swamp")
    })

    test.each([
      { hall: 'Town Hall', built: ['TOWN_HALL'] },
      { hall: 'City Hall', built: ['TOWN_HALL', 'CITY_HALL'] },
      { hall: 'Capitol', built: ['TOWN_HALL', 'CITY_HALL', 'CAPITOL'] }
    ])('with a $hall shows no village houses', async ({ built }) => {
      await startInMirefen(built)

      expect(readTownHouses()).toBe(0)
    })

    test('a Castle town opened after it shows the Castle by the sea', async () => {
      const { user } = await setupMovementBehaviorApp({
        loadGameOptions: aScenario()
          .withSize(16, 7)
          .withEntities(aHero().at(0, 6), aWhitemoon().at(4, 3), aMirefen().at(12, 3))
          .withDefinitions(gameDefinitions)
          .build(),
        appConfig: { interactionModalTransitionMs: 0 }
      })
      await user.dblClick(getTownInTownList('Mirefen'))
      await leaveTown(user)

      await user.dblClick(getTownInTownList('Whitemoon'))

      expect(readTownBackdrop()).toBe('The Castle by the sea')
    })
  })

  describe('a Conflux town', () => {
    test("shows Conflux's elemental plain", async () => {
      await startInStarcrest([])

      expect(readTownBackdrop()).toBe("Conflux's elemental plain")
    })

    test.each([
      { hall: 'Village Hall', built: [], houses: 0 },
      { hall: 'Town Hall', built: ['TOWN_HALL'], houses: 1 },
      { hall: 'City Hall', built: ['TOWN_HALL', 'CITY_HALL'], houses: 2 },
      { hall: 'Capitol', built: ['TOWN_HALL', 'CITY_HALL', 'CAPITOL'], houses: 3 }
    ])('with a $hall shows $houses groups of village houses', async ({ built, houses }) => {
      await startInStarcrest(built)

      expect(readTownHouses()).toBe(houses)
    })

    test('a Castle town opened after it shows the Castle by the sea', async () => {
      const { user } = await setupMovementBehaviorApp({
        loadGameOptions: aScenario()
          .withSize(16, 7)
          .withEntities(aHero().at(0, 6), aWhitemoon().at(4, 3), aStarcrest().at(12, 3))
          .withDefinitions(gameDefinitions)
          .build(),
        appConfig: { interactionModalTransitionMs: 0 }
      })
      await user.dblClick(getTownInTownList('Starcrest'))
      await leaveTown(user)

      await user.dblClick(getTownInTownList('Whitemoon'))

      expect(readTownBackdrop()).toBe('The Castle by the sea')
    })
  })

  describe('right-click', () => {
    test('holding the right button on a building shows its name and description', async () => {
      const { user } = await startInElmhollow(['MOONWELL'])

      await holdRightButtonOnBuildingOnPicture(user, 'Moonwell')

      expect(readBuildingDescription(queryBuildingPopup('Moonwell'))).toBe(MOONWELL_TEXT)
    })

    test('releasing the button closes it', async () => {
      const { user } = await startInElmhollow(['MOONWELL'])
      await holdRightButtonOnBuildingOnPicture(user, 'Moonwell')

      await releaseRightButton(user)

      expect(queryBuildingPopup('Moonwell')).toBeNull()
    })

    test("a dwelling shows its creature's name", async () => {
      const { user } = await startInElmhollow(['TREANT_GROVE'])

      await holdRightButtonOnBuildingOnPicture(user, 'Treant Grove')

      expect(readDwellingBox('Treant Grove').creature).toBe('Treants')
    })

    test('a dwelling shows how many creatures are available', async () => {
      const { user } = await startInElmhollow(['TREANT_GROVE'])

      await holdRightButtonOnBuildingOnPicture(user, 'Treant Grove')

      expect(readDwellingBox('Treant Grove').available).toBe(`Available: ${TREANT_GROWTH}`)
    })

    test("a dwelling shows the creature's cost per troop", async () => {
      const { user } = await startInElmhollow(['TREANT_GROVE'])

      await holdRightButtonOnBuildingOnPicture(user, 'Treant Grove')

      expect(readDwellingBox('Treant Grove').cost).toEqual(['1 Gems', '90 Gold'])
    })

    test('an upgraded dwelling shows the upgraded creature', async () => {
      const { user } = await startInElmhollow(['TREANT_GROVE', 'UPG_TREANT_GROVE'])

      await holdRightButtonOnBuildingOnPicture(user, 'Upg. Treant Grove')

      expect(readDwellingBox('Upg. Treant Grove').creature).toBe('Elder Treants')
    })

    test("an upgraded dwelling shows the upgraded creature's cost", async () => {
      const { user } = await startInElmhollow(['TREANT_GROVE', 'UPG_TREANT_GROVE'])

      await holdRightButtonOnBuildingOnPicture(user, 'Upg. Treant Grove')

      expect(readDwellingBox('Upg. Treant Grove').cost).toEqual(['2 Gems', '120 Gold'])
    })

    test("the right button doesn't open the dwelling's recruit window", async () => {
      const { user } = await startInElmhollow(['TREANT_GROVE'])

      await holdRightButtonOnBuildingOnPicture(user, 'Treant Grove')
      await releaseRightButton(user)

      expect(queryRecruitWindow()).toBeNull()
    })
  })
})
