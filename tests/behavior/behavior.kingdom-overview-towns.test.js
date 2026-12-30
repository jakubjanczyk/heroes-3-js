// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  closeInteractionModal,
  expectResourceTotal,
  getTownInfoBox,
  getTownInTownList,
  readArmySlots,
  readMessage,
  readTownList
} from './adventure-panels.utils.js'
import { pressKey, readGameData, setupMovementBehaviorApp } from './app.utils.js'
import { aDwelling, aHero, aScenario, aTown } from './builders.js'
import {
  clickCreatureForHireInTownRow,
  clickCreatureGrowthInTownRow,
  clickTownInKingdomOverview,
  closeKingdomOverview,
  openKingdomOverview,
  pickKingdomOverviewList,
  queryKingdomOverviewScreen,
  readBuildingsAndIncomeInTownRow,
  readCreatureGrowthInTownRow,
  readCreaturesForHireInTownRow,
  readGarrisonInTownRow,
  readHeroesInKingdomOverview,
  readNameInTownRow,
  readTownsInKingdomOverview,
  readVisitingHeroArmyInTownRow,
  readVisitingHeroInTownRow
} from './kingdom-overview.utils.js'
import { dragRecruitSlider, queryRecruitWindow, recruit } from './recruit-window.utils.js'
import { portalTownType, TIER_CREATURES } from './summoning-portal.fixtures.js'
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
const CAVERN = 'Cavern'
const NO_CREATURES = ['', '', '', '', '', '', '']
const STARTING_GOLD = 10000
const PIKEMAN_COST = 60
const PIKEMEN_GROWTH = 14
const GRIFFINS_GROWTH = 7
const ARCHERS_GROWTH = 9
const FULL_GARRISON_WITHOUT_PIKEMEN = [
  'ARCHER',
  'GRIFFIN',
  'SWORDSMAN',
  'MONK',
  'CAVALIER',
  'ANGEL',
  'MARKSMAN'
].map((creature) => ({ creature, count: 1 }))

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  buildings: readGameData('buildings.json'),
  dwellings: { ARCHER_POST: { name: 'Archer Post', creature: 'ARCHER' } },
  towns: { CASTLE: readGameData('towns.json').CASTLE, DEN: portalTownType }
}

const christian = () => aHero().withName(CHRISTIAN).withSecondarySkills([]).at(5, 5)
const whitemoon = () => aTown().named(WHITEMOON).ownedByPlayer().at(15, 5)
const terraneus = () => aTown().withId('town-2').named(TERRANEUS).ownedByPlayer().at(25, 5)
const cavernWithPortal = (otherBuildings = []) =>
  aTown()
    .withType('DEN')
    .named(CAVERN)
    .ownedByPlayer()
    .withBuildings(['PORTAL', ...otherBuildings])
    .at(15, 5)
const flaggedArcherPost = () =>
  aDwelling().withId('archer-post').withType('ARCHER_POST').ownedByPlayer().at(25, 15)
const enemyTown = () => aTown().withId('town-3').named('Dunwall').ownedBy('blue').at(35, 5)

async function startOnKingdomOverview(...entities) {
  const app = await setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(60, 40)
      .withEntities(...entities)
      .withDefinitions(gameDefinitions)
      .withStartingResources({ GOLD_PILE: STARTING_GOLD })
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

  describe("a town's creatures", () => {
    test("a town's row shows each dwelling's weekly growth, with an empty place for a level without a dwelling", async () => {
      await startOnTownsOfOverview(
        christian(),
        whitemoon().withBuildings(['GUARDHOUSE', 'GRIFFIN_TOWER'])
      )

      expect(readCreatureGrowthInTownRow(WHITEMOON)).toEqual([
        `Pikemen +${PIKEMEN_GROWTH}`,
        '',
        `Griffins +${GRIFFINS_GROWTH}`,
        '',
        '',
        '',
        ''
      ])
    })

    test("a town's row shows how many creatures each dwelling has for hire", async () => {
      await startOnTownsOfOverview(
        christian(),
        whitemoon().withBuildings(['GUARDHOUSE', 'GRIFFIN_TOWER'])
      )

      expect(readCreaturesForHireInTownRow(WHITEMOON)).toEqual([
        `Pikemen ${PIKEMEN_GROWTH}`,
        '',
        `Griffins ${GRIFFINS_GROWTH}`,
        '',
        '',
        '',
        ''
      ])
    })

    test('an upgraded dwelling shows the upgraded creature in both lists', async () => {
      await startOnTownsOfOverview(
        christian(),
        whitemoon().withBuildings(['GUARDHOUSE', 'UPG_GUARDHOUSE'])
      )

      expect(readCreatureGrowthInTownRow(WHITEMOON)[0]).toBe(`Halberdiers +${PIKEMEN_GROWTH}`)
      expect(readCreaturesForHireInTownRow(WHITEMOON)[0]).toBe(`Halberdiers ${PIKEMEN_GROWTH}`)
    })

    test("the Portal of Summoning's creature shows after the seven levels among the creatures for hire", async () => {
      await startOnTownsOfOverview(
        christian(),
        cavernWithPortal(TIER_CREATURES.map((creature) => `${creature}_HOME`)),
        flaggedArcherPost()
      )

      expect(readCreaturesForHireInTownRow(CAVERN)[7]).toBe(`Archers ${ARCHERS_GROWTH}`)
      expect(readCreatureGrowthInTownRow(CAVERN)).toHaveLength(7)
    })
  })

  describe('recruiting', () => {
    const withGuardhouse = (town) => town.withBuildings(['GUARDHOUSE'])

    test('clicking a creature for hire opens its recruit window', async () => {
      const { user } = await startOnTownsOfOverview(christian(), withGuardhouse(whitemoon()))

      await clickCreatureForHireInTownRow(user, WHITEMOON, 'Pikemen')

      expect(queryRecruitWindow('Recruit Pikemen')).toBeTruthy()
    })

    test("clicking a creature's growth opens the same window", async () => {
      const { user } = await startOnTownsOfOverview(christian(), withGuardhouse(whitemoon()))

      await clickCreatureGrowthInTownRow(user, WHITEMOON, 'Pikemen')

      expect(queryRecruitWindow('Recruit Pikemen')).toBeTruthy()
    })

    test('with two towns, the recruits join the garrison of the town whose row was clicked', async () => {
      const { user } = await startOnTownsOfOverview(
        christian(),
        withGuardhouse(whitemoon()),
        withGuardhouse(terraneus())
      )
      await clickCreatureForHireInTownRow(user, TERRANEUS, 'Pikemen')
      dragRecruitSlider(3)

      await recruit(user)

      expect(readGarrisonInTownRow(TERRANEUS)[0]).toBe('Pikemen 3')
      expect(readGarrisonInTownRow(WHITEMOON)).toEqual(NO_CREATURES)
    })

    test('recruiting takes the cost off the resources and leaves fewer for hire in the row', async () => {
      const { user } = await startOnTownsOfOverview(christian(), withGuardhouse(whitemoon()))
      await clickCreatureForHireInTownRow(user, WHITEMOON, 'Pikemen')
      dragRecruitSlider(3)

      await recruit(user)

      expectResourceTotal('Gold', STARTING_GOLD - 3 * PIKEMAN_COST)
      expect(readCreaturesForHireInTownRow(WHITEMOON)[0]).toBe(`Pikemen ${PIKEMEN_GROWTH - 3}`)
    })

    test("recruiting the Portal of Summoning's creature puts it in the garrison and leaves fewer in the row", async () => {
      const { user } = await startOnTownsOfOverview(
        christian(),
        cavernWithPortal(),
        flaggedArcherPost()
      )
      await clickCreatureForHireInTownRow(user, CAVERN, 'Archers')
      dragRecruitSlider(3)

      await recruit(user)

      expect(readGarrisonInTownRow(CAVERN)[0]).toBe('Archers 3')
      expect(readCreaturesForHireInTownRow(CAVERN)[7]).toBe(`Archers ${ARCHERS_GROWTH - 3}`)
    })

    test('given a selected town when the player recruits for it in the overview and closes it then the info box shows the recruits in the garrison', async () => {
      const { user } = await startOnTownsOfOverview(christian(), withGuardhouse(whitemoon()))
      await closeKingdomOverview(user)
      await user.click(getTownInTownList(WHITEMOON))
      await openKingdomOverview(user)
      await clickCreatureForHireInTownRow(user, WHITEMOON, 'Pikemen')
      dragRecruitSlider(3)
      await recruit(user)

      await closeKingdomOverview(user)

      expect(readArmySlots(getTownInfoBox(), 'Garrison')[0]).toBe('Pikemen 3')
    })

    test('Escape closes the recruit window and leaves the overview open', async () => {
      const { user } = await startOnTownsOfOverview(christian(), withGuardhouse(whitemoon()))
      await clickCreatureForHireInTownRow(user, WHITEMOON, 'Pikemen')

      await pressKey(user, '{Escape}')

      expect(queryRecruitWindow()).toBeNull()
      expect(queryKingdomOverviewScreen()).toBeTruthy()
    })

    test('with the garrison full, says there is no room, and the recruit window is still open after the message', async () => {
      const { user } = await startOnTownsOfOverview(
        christian(),
        withGuardhouse(whitemoon()).withGarrison(FULL_GARRISON_WITHOUT_PIKEMEN)
      )
      await clickCreatureForHireInTownRow(user, WHITEMOON, 'Pikemen')

      await recruit(user)

      expect(readMessage()).toBe('There is no room in the garrison for this army.')
      await closeInteractionModal(user)
      expect(queryRecruitWindow('Recruit Pikemen')).toBeTruthy()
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
