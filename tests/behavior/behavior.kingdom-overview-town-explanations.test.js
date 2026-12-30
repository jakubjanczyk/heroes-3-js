// @vitest-environment jsdom
import { within } from '@testing-library/dom'
import { describe, expect, test } from 'vitest'

import { queryInfoPopup, readInfoPopupLines } from './adventure-map.utils.js'
import { readArmySlots, readSelectedHeroInHeroList } from './adventure-panels.utils.js'
import { readGameData, setupMovementBehaviorApp, waitMs } from './app.utils.js'
import { aDwelling, aHero, aScenario, aTown } from './builders.js'
import { readCreatureWindowStats, releaseRightButton } from './creature-window.utils.js'
import { closeHeroScreen, queryHeroScreen, readHeroScreenTitle } from './hero-screen.utils.js'
import {
  clickVisitingHeroInTownRow,
  closeKingdomOverview,
  holdRightButtonOnBuildingInTownRow,
  holdRightButtonOnSlotInTownRow,
  holdRightButtonOnVisitingHero,
  hoverBuildingInTownRow,
  hoverSlotInTownRow,
  hoverTownPicture,
  hoverVisitingHeroInTownRow,
  liftFinger,
  openKingdomOverview,
  pickKingdomOverviewList,
  readKingdomOverviewStatusBar,
  readTownsInKingdomOverview,
  touchSlotInTownRow
} from './kingdom-overview.utils.js'
import { queryRecruitWindow } from './recruit-window.utils.js'
import { portalTownType } from './summoning-portal.fixtures.js'
import {
  queryBuildingPopup,
  readBuildingDescription,
  readDwellingBox
} from './town-screen.utils.js'

const LONG_PRESS_MS = 500

const CHRISTIAN = 'Christian'
const VALESKA = 'Valeska'
const WHITEMOON = 'Whitemoon'
const CAVERN = 'Cavern'

const GROWTH = 'Creature Bonuses'
const FOR_HIRE = 'Creatures Available'
const GARRISON = 'Garrison'
const VISITING_ARMY = 'Visiting hero army'
const PIKEMEN_SLOT = 1
const ARCHERS_SLOT = 2
const GRIFFINS_SLOT = 3
const PORTAL_SLOT = 8

const VILLAGE_HALL_DESCRIPTION =
  'The Village Hall allows you to purchase town structures and earns your kingdom 500 gold per day.'
const FORT_DESCRIPTION = 'The Fort provides your town with defensive walls.'

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  buildings: readGameData('buildings.json'),
  dwellings: {
    ARCHER_POST: { name: 'Archer Post', creature: 'ARCHER' },
    GRIFFIN_TOWER: { name: 'Griffin Tower', creature: 'GRIFFIN' }
  },
  towns: { CASTLE: readGameData('towns.json').CASTLE, DEN: portalTownType }
}

const christian = () => aHero().withName(CHRISTIAN).withSecondarySkills([]).at(5, 5)
const valeska = () => aHero().withId('hero-2').withName(VALESKA).withSecondarySkills([])
const visitingValeska = () => valeska().at(15, 5)
const whitemoon = (buildings = []) =>
  aTown().named(WHITEMOON).ownedByPlayer().withBuildings(buildings).at(15, 5)
const aFlaggedDwelling = (type, id, y) =>
  aDwelling().withId(id).withType(type).ownedByPlayer().at(25, y)
const cavernWithPortal = () =>
  aTown().withType('DEN').named(CAVERN).ownedByPlayer().withBuildings(['PORTAL']).at(15, 5)
const pikemen = (count) => [{ creature: 'PIKEMAN', count }]

async function startOnTownsOfOverview(...entities) {
  const app = await setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(60, 40)
      .withEntities(...entities)
      .withDefinitions(gameDefinitions)
      .build(),
    appConfig: { interactionModalTransitionMs: 0, longPressMs: LONG_PRESS_MS }
  })
  await openKingdomOverview(app.user)
  await pickKingdomOverviewList(app.user, 'View Towns')
  return app
}

describe("what a town's row in the Kingdom Overview explains", () => {
  describe('the status bar', () => {
    test('names the town over its picture', async () => {
      const { user } = await startOnTownsOfOverview(christian(), whitemoon())

      await hoverTownPicture(user, WHITEMOON)

      expect(readKingdomOverviewStatusBar()).toBe(WHITEMOON)
    })

    test.each(['Village Hall', 'Fort'])('names the building over the %s', async (building) => {
      const { user } = await startOnTownsOfOverview(christian(), whitemoon(['FORT']))

      await hoverBuildingInTownRow(user, WHITEMOON, building)

      expect(readKingdomOverviewStatusBar()).toBe(building)
    })

    test('stays empty over the place of a missing fort', async () => {
      const { user } = await startOnTownsOfOverview(christian(), whitemoon())

      await hoverBuildingInTownRow(user, WHITEMOON, 'No fort')

      expect(readKingdomOverviewStatusBar()).toBe('')
    })

    test.each([
      { part: "a creature's growth", listName: GROWTH },
      { part: 'a creature for hire', listName: FOR_HIRE }
    ])('says "Pikeman growth per week" over $part', async ({ listName }) => {
      const { user } = await startOnTownsOfOverview(christian(), whitemoon(['GUARDHOUSE']))

      await hoverSlotInTownRow(user, WHITEMOON, listName, PIKEMEN_SLOT)

      expect(readKingdomOverviewStatusBar()).toBe('Pikeman growth per week')
    })

    test('says "View Christian" over the visiting hero', async () => {
      const { user } = await startOnTownsOfOverview(christian().at(15, 5), whitemoon())

      await hoverVisitingHeroInTownRow(user, WHITEMOON)

      expect(readKingdomOverviewStatusBar()).toBe('View Christian')
    })
  })

  describe('holding the right button on the hall or the fort', () => {
    test('on the hall shows its name and description until the button is let go', async () => {
      const { user } = await startOnTownsOfOverview(christian(), whitemoon())

      await holdRightButtonOnBuildingInTownRow(user, WHITEMOON, 'Village Hall')
      const description = readBuildingDescription(queryBuildingPopup('Village Hall'))
      await releaseRightButton(user)

      expect(description).toBe(VILLAGE_HALL_DESCRIPTION)
      expect(queryInfoPopup()).toBeNull()
    })

    test('on the fort shows its name and description', async () => {
      const { user } = await startOnTownsOfOverview(christian(), whitemoon(['FORT']))

      await holdRightButtonOnBuildingInTownRow(user, WHITEMOON, 'Fort')

      expect(readBuildingDescription(queryBuildingPopup('Fort'))).toBe(FORT_DESCRIPTION)
    })

    test('on the place of a missing fort shows nothing', async () => {
      const { user } = await startOnTownsOfOverview(christian(), whitemoon())

      await holdRightButtonOnBuildingInTownRow(user, WHITEMOON, 'No fort')

      expect(queryInfoPopup()).toBeNull()
    })
  })

  describe("holding the right button on a creature's growth", () => {
    test("shows the week's growth and the basic growth", async () => {
      const { user } = await startOnTownsOfOverview(christian(), whitemoon(['GUARDHOUSE']))

      await holdRightButtonOnSlotInTownRow(user, WHITEMOON, GROWTH, PIKEMEN_SLOT)

      expect(readInfoPopupLines()).toEqual(['Weekly Pikeman growth is 14', 'Basic growth 14'])
    })

    test.each([
      { fort: 'Citadel', buildings: ['FORT', 'CITADEL'], bonus: 7, growth: 21 },
      { fort: 'Castle', buildings: ['FORT', 'CITADEL', 'CASTLE'], bonus: 14, growth: 28 }
    ])('with a $fort, adds a line with what it brings', async ({
      fort,
      buildings,
      bonus,
      growth
    }) => {
      const { user } = await startOnTownsOfOverview(
        christian(),
        whitemoon([...buildings, 'GUARDHOUSE'])
      )

      await holdRightButtonOnSlotInTownRow(user, WHITEMOON, GROWTH, PIKEMEN_SLOT)

      expect(readInfoPopupLines()).toEqual([
        `Weekly Pikeman growth is ${growth}`,
        'Basic growth 14',
        `${fort} +${bonus}`
      ])
    })

    test.each([
      {
        creature: "the horde building's own creature adds its line",
        slot: GRIFFINS_SLOT,
        lines: ['Weekly Griffin growth is 10', 'Basic growth 7', 'Griffin Bastion +3']
      },
      {
        creature: 'another creature adds no line for a horde building',
        slot: PIKEMEN_SLOT,
        lines: ['Weekly Pikeman growth is 14', 'Basic growth 14']
      }
    ])('$creature', async ({ slot, lines }) => {
      const { user } = await startOnTownsOfOverview(
        christian(),
        whitemoon(['GUARDHOUSE', 'GRIFFIN_TOWER', 'GRIFFIN_BASTION'])
      )

      await holdRightButtonOnSlotInTownRow(user, WHITEMOON, GROWTH, slot)

      expect(readInfoPopupLines()).toEqual(lines)
    })

    test('with flagged dwellings of the creature, adds a line with their number', async () => {
      const { user } = await startOnTownsOfOverview(
        christian(),
        whitemoon(['ARCHERS_TOWER']),
        aFlaggedDwelling('ARCHER_POST', 'post-1', 15),
        aFlaggedDwelling('ARCHER_POST', 'post-2', 20),
        aFlaggedDwelling('GRIFFIN_TOWER', 'tower-1', 25)
      )

      await holdRightButtonOnSlotInTownRow(user, WHITEMOON, GROWTH, ARCHERS_SLOT)

      expect(readInfoPopupLines()).toEqual([
        'Weekly Archer growth is 11',
        'Basic growth 9',
        'External dwellings +2'
      ])
    })

    test('with the Grail building, adds a line with half of the rest, rounded down', async () => {
      const { user } = await startOnTownsOfOverview(
        christian(),
        whitemoon(['CITADEL', 'GRIFFIN_TOWER', 'GRIFFIN_BASTION', 'GRAIL'])
      )

      await holdRightButtonOnSlotInTownRow(user, WHITEMOON, GROWTH, GRIFFINS_SLOT)

      expect(readInfoPopupLines()).toEqual([
        'Weekly Griffin growth is 19',
        'Basic growth 7',
        'Citadel +3',
        'Griffin Bastion +3',
        `${gameDefinitions.towns.CASTLE.buildings.GRAIL.name} +6`
      ])
    })
  })

  describe('holding the right button on a creature for hire', () => {
    test('shows how many there are and what one costs', async () => {
      const { user } = await startOnTownsOfOverview(christian(), whitemoon(['GUARDHOUSE']))

      await holdRightButtonOnSlotInTownRow(user, WHITEMOON, FOR_HIRE, PIKEMEN_SLOT)

      const { creature, available, cost } = readDwellingBox('Pikemen')
      expect(creature).toBe('Pikemen')
      expect(available).toBe('Available: 14')
      expect(cost).toEqual(['60 Gold'])
    })

    test('with the dwelling upgraded, shows the upgraded creature and its cost', async () => {
      const { user } = await startOnTownsOfOverview(
        christian(),
        whitemoon(['GUARDHOUSE', 'UPG_GUARDHOUSE'])
      )

      await holdRightButtonOnSlotInTownRow(user, WHITEMOON, FOR_HIRE, PIKEMEN_SLOT)

      const { creature, cost } = readDwellingBox('Halberdiers')
      expect(creature).toBe('Halberdiers')
      expect(cost).toEqual(['75 Gold'])
    })

    test("on the Portal of Summoning's creature shows how many there are and what one costs", async () => {
      const { user } = await startOnTownsOfOverview(
        christian(),
        cavernWithPortal(),
        aFlaggedDwelling('ARCHER_POST', 'post-1', 15)
      )

      await holdRightButtonOnSlotInTownRow(user, CAVERN, FOR_HIRE, PORTAL_SLOT)

      const { available, cost } = readDwellingBox('Archers')
      expect(available).toBe('Available: 9')
      expect(cost).toEqual(['100 Gold'])
    })
  })

  describe('holding the right button on the armies and the hero', () => {
    test("on a garrison's creature shows its window, without a hero's attack and defense", async () => {
      const { user } = await startOnTownsOfOverview(
        christian().withPrimarySkills({ attack: 3, defense: 2 }).at(15, 5),
        whitemoon().withGarrison(pikemen(12))
      )

      await holdRightButtonOnSlotInTownRow(user, WHITEMOON, GARRISON, 1)

      expect(readCreatureWindowStats()).toContain('Attack 4')
      expect(readCreatureWindowStats()).toContain('Defense 5')
    })

    test("on the visiting hero's creature shows its window, with the attack and defense the hero gives it", async () => {
      const { user } = await startOnTownsOfOverview(
        christian().withArmy(pikemen(5)).withPrimarySkills({ attack: 3, defense: 2 }).at(15, 5),
        whitemoon()
      )

      await holdRightButtonOnSlotInTownRow(user, WHITEMOON, VISITING_ARMY, 1)

      expect(readCreatureWindowStats()).toContain('Attack 4 (7)')
      expect(readCreatureWindowStats()).toContain('Defense 5 (7)')
    })

    test('on an empty slot shows nothing', async () => {
      const { user } = await startOnTownsOfOverview(
        christian(),
        whitemoon().withGarrison(pikemen(12))
      )

      await holdRightButtonOnSlotInTownRow(user, WHITEMOON, GARRISON, 2)

      expect(queryInfoPopup()).toBeNull()
    })

    test("on the visiting hero shows the hero's box until the button is let go", async () => {
      const { user } = await startOnTownsOfOverview(
        christian(),
        visitingValeska().withArmy(pikemen(5)),
        whitemoon()
      )

      await holdRightButtonOnVisitingHero(user, WHITEMOON)
      const heroBox = queryInfoPopup()

      expect(within(heroBox).getByText(VALESKA)).toBeTruthy()
      expect(readArmySlots(heroBox)[0]).toBe('Pikemen 5')
      await releaseRightButton(user)
      expect(queryInfoPopup()).toBeNull()
    })
  })

  describe('holding a finger', () => {
    test("on a creature's growth shows its popup, and lifting the finger opens no recruit window", async () => {
      const { user } = await startOnTownsOfOverview(christian(), whitemoon(['GUARDHOUSE']))

      await touchSlotInTownRow(user, WHITEMOON, GROWTH, PIKEMEN_SLOT)
      await waitMs(LONG_PRESS_MS)
      const lines = readInfoPopupLines()
      await liftFinger(user)

      expect(lines).toContain('Weekly Pikeman growth is 14')
      expect(queryRecruitWindow()).toBeNull()
    })
  })

  describe('opening the visiting hero', () => {
    test('clicking the visiting hero opens their screen', async () => {
      const { user } = await startOnTownsOfOverview(christian(), visitingValeska(), whitemoon())

      await clickVisitingHeroInTownRow(user, WHITEMOON)

      expect(readHeroScreenTitle()[0]).toBe(VALESKA)
    })

    test('the hero opened is the selected one back on the map', async () => {
      const { user } = await startOnTownsOfOverview(christian(), visitingValeska(), whitemoon())

      await clickVisitingHeroInTownRow(user, WHITEMOON)
      await closeHeroScreen(user)
      await closeKingdomOverview(user)

      expect(readSelectedHeroInHeroList()).toEqual([VALESKA])
    })

    test('closing the hero screen comes back to the towns', async () => {
      const { user } = await startOnTownsOfOverview(christian(), visitingValeska(), whitemoon())
      await clickVisitingHeroInTownRow(user, WHITEMOON)

      await closeHeroScreen(user)

      expect(queryHeroScreen()).toBeNull()
      expect(readTownsInKingdomOverview()[0]).toBe(WHITEMOON)
    })
  })
})
