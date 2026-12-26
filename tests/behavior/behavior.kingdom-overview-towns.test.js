// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { readTownList } from './adventure-panels.utils.js'
import { readGameData, setupMovementBehaviorApp } from './app.utils.js'
import { aHero, aScenario, aTown } from './builders.js'
import {
  clickTownInKingdomOverview,
  closeKingdomOverview,
  openKingdomOverview,
  pickKingdomOverviewList,
  readBuildingsAndIncomeInTownRow,
  readGarrisonInTownRow,
  readHeroesInKingdomOverview,
  readNameInTownRow,
  readTownsInKingdomOverview,
  readVisitingHeroArmyInTownRow,
  readVisitingHeroInTownRow
} from './kingdom-overview.utils.js'
import {
  clickGarrisonSlot,
  clickVisitingHeroSlot,
  leaveTown,
  queryTownScreen,
  readTownName
} from './town-screen.utils.js'

const CHRISTIAN = 'Christian'
const WHITEMOON = 'Whitemoon'
const TERRANEUS = 'Terraneus'
const NO_CREATURES = ['', '', '', '', '', '', '']

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  buildings: readGameData('buildings.json'),
  towns: { CASTLE: readGameData('towns.json').CASTLE }
}

const christian = () => aHero().withName(CHRISTIAN).withSecondarySkills([]).at(5, 5)
const whitemoon = () => aTown().named(WHITEMOON).ownedByPlayer().at(15, 5)
const terraneus = () => aTown().withId('town-2').named(TERRANEUS).ownedByPlayer().at(25, 5)
const enemyTown = () => aTown().withId('town-3').named('Dunwall').ownedBy('blue').at(35, 5)

async function startOnKingdomOverview(...entities) {
  const app = await setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(60, 40)
      .withEntities(...entities)
      .withDefinitions(gameDefinitions)
      .build(),
    appConfig: { interactionModalTransitionMs: 0 }
  })
  await openKingdomOverview(app.user)
  return app
}

async function startOnTownsOfOverview(...entities) {
  const app = await startOnKingdomOverview(...entities)
  await pickKingdomOverviewList(app.user, 'View Towns')
  return app
}

describe('kingdom overview towns behavior', () => {
  describe('switching between heroes and towns', () => {
    test("the View Towns button shows the player's towns in the town list's order, without other players' towns", async () => {
      const { user } = await startOnKingdomOverview(
        christian(),
        terraneus(),
        enemyTown(),
        whitemoon()
      )

      await pickKingdomOverviewList(user, 'View Towns')

      expect(readTownsInKingdomOverview()).toEqual([TERRANEUS, WHITEMOON, '', ''])
      expect(readTownList()).toEqual([TERRANEUS, WHITEMOON])
      expect(readHeroesInKingdomOverview()).toEqual([])
    })

    test('the View Heroes button brings the heroes back', async () => {
      const { user } = await startOnTownsOfOverview(christian(), whitemoon())

      await pickKingdomOverviewList(user, 'View Heroes')

      expect(readHeroesInKingdomOverview()).toEqual([CHRISTIAN, '', '', ''])
      expect(readTownsInKingdomOverview()).toEqual([])
    })

    test('opening the overview again shows the list last shown', async () => {
      const { user } = await startOnTownsOfOverview(christian(), whitemoon())
      await closeKingdomOverview(user)

      await openKingdomOverview(user)

      expect(readTownsInKingdomOverview()).toEqual([WHITEMOON, '', '', ''])
    })
  })

  describe("a town's row", () => {
    test('shows its name, hall, fort and gold a day', async () => {
      await startOnTownsOfOverview(
        christian(),
        whitemoon().withBuildings(['TOWN_HALL', 'FORT', 'CITADEL'])
      )

      expect(readNameInTownRow(WHITEMOON)).toBe(WHITEMOON)
      const { buildings, income } = readBuildingsAndIncomeInTownRow(WHITEMOON)
      expect(buildings).toEqual(['Town Hall', 'Citadel'])
      expect(income).toBe('1000')
    })

    test("shows the garrison's creatures in their slots", async () => {
      await startOnTownsOfOverview(
        christian(),
        whitemoon().withGarrison([
          { creature: 'PIKEMAN', count: 12 },
          null,
          { creature: 'ARCHER', count: 1 }
        ])
      )

      expect(readGarrisonInTownRow(WHITEMOON)).toEqual([
        'Pikemen 12',
        '',
        'Archer 1',
        '',
        '',
        '',
        ''
      ])
    })

    test('shows the visiting hero and their creatures', async () => {
      await startOnTownsOfOverview(
        christian()
          .withArmy([null, { creature: 'GRIFFIN', count: 5 }])
          .at(15, 5),
        whitemoon()
      )

      expect(readVisitingHeroInTownRow(WHITEMOON)).toBe(CHRISTIAN)
      expect(readVisitingHeroArmyInTownRow(WHITEMOON)).toEqual([
        '',
        'Griffins 5',
        '',
        '',
        '',
        '',
        ''
      ])
    })

    test('shows those places empty without a fort or a visiting hero', async () => {
      await startOnTownsOfOverview(christian(), whitemoon().withBuildings([]))

      expect(readBuildingsAndIncomeInTownRow(WHITEMOON).buildings).toEqual([
        'Village Hall',
        'No fort'
      ])
      expect(readVisitingHeroInTownRow(WHITEMOON)).toBeNull()
      expect(readVisitingHeroArmyInTownRow(WHITEMOON)).toEqual(NO_CREATURES)
    })
  })

  describe('opening a town', () => {
    test("clicking a town's picture opens that town's screen", async () => {
      const { user } = await startOnTownsOfOverview(christian(), whitemoon(), terraneus())

      await clickTownInKingdomOverview(user, TERRANEUS)

      expect(readTownName()).toBe(TERRANEUS)
    })

    test('leaving the town comes back to the overview, which shows the creatures moved there', async () => {
      const { user } = await startOnTownsOfOverview(
        christian()
          .withArmy([
            { creature: 'GRIFFIN', count: 5 },
            { creature: 'PIKEMAN', count: 12 }
          ])
          .at(15, 5),
        whitemoon()
      )
      await clickTownInKingdomOverview(user, WHITEMOON)
      await clickVisitingHeroSlot(user, 1)
      await clickGarrisonSlot(user, 3)

      await leaveTown(user)

      expect(queryTownScreen()).toBeNull()
      expect(readGarrisonInTownRow(WHITEMOON)).toEqual(['', '', 'Griffins 5', '', '', '', ''])
      expect(readVisitingHeroArmyInTownRow(WHITEMOON)).toEqual([
        '',
        'Pikemen 12',
        '',
        '',
        '',
        '',
        ''
      ])
    })
  })
})
