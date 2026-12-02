// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  answerMessage,
  clickInfoBoxArmySlot,
  expectResourceTotal,
  readMessage,
  readMessageButtons,
  readMessageRewards
} from './adventure-panels.utils.js'
import { createMemoryEventLog, readGameData, setupMovementBehaviorApp } from './app.utils.js'
import { aCreatureDefinition, aHero, aScenario, aTown, aTownDefinition } from './builders.js'
import {
  clickCreatureWindowButton,
  queryCreatureWindow,
  readCreatureWindowButtons,
  readCreatureWindowTitle,
  readCreatureWindowUpgradePicture
} from './creature-window.utils.js'
import {
  clickHeroInHeroList,
  clickHeroScreenArmySlot,
  readHeroScreenArmy
} from './hero-screen.utils.js'
import {
  clickGarrisonSlot,
  clickVisitingHeroSlot,
  enterTownAt,
  leaveTown,
  readGarrison,
  readVisitingHeroArmy
} from './town-screen.utils.js'

const HERO_NAME = 'Sir Christian'
const EMPTY = ''
const PAY_QUESTION =
  'In order to properly train your troops, you will have to spend some gold. Do you still wish them to be upgraded?'
const CANT_AFFORD = 'You cannot afford to upgrade this creature.'

const SPEARMAN_GOLD = 60
const HALBERDIER_GOLD = 75
const THIRTY_SPEARMEN_UPGRADE_GOLD = 30 * (HALBERDIER_GOLD - SPEARMAN_GOLD)

const CREATURES = {
  SPEARMAN: aCreatureDefinition()
    .withName('Spearman')
    .withNamePlural('Spearmen')
    .withTier(1)
    .withCost({ GOLD_PILE: SPEARMAN_GOLD })
    .withUpgradesTo('HALBERDIER')
    .build(),
  HALBERDIER: aCreatureDefinition()
    .withName('Halberdier')
    .withNamePlural('Halberdiers')
    .withTier(1)
    .withCost({ GOLD_PILE: HALBERDIER_GOLD })
    .build(),
  SLINGER: aCreatureDefinition()
    .withName('Slinger')
    .withNamePlural('Slingers')
    .withTier(2)
    .withCost({ GOLD_PILE: 100 })
    .withUpgradesTo('SHARPSHOOTER')
    .build(),
  SHARPSHOOTER: aCreatureDefinition()
    .withName('Sharpshooter')
    .withNamePlural('Sharpshooters')
    .withTier(2)
    .withCost({ GOLD_PILE: 150, CRYSTAL_PILE: 1 })
    .build(),
  WOLF: aCreatureDefinition()
    .withName('Wolf')
    .withNamePlural('Wolves')
    .withTier(3)
    .withCost({ GOLD_PILE: 50 })
    .withUpgradesTo('DIRE_WOLF')
    .build(),
  DIRE_WOLF: aCreatureDefinition()
    .withName('Dire Wolf')
    .withNamePlural('Dire Wolves')
    .withTier(3)
    .withCost({ GOLD_PILE: 70 })
    .build()
}

const dwelling = (name, creature, upgrades) => ({
  name,
  cost: { GOLD_PILE: 500 },
  requires: [],
  creature,
  ...(upgrades ? { upgrades } : {})
})

const BARRACKS_TOWN = aTownDefinition()
  .withName('Barracks Town')
  .withBuildings({
    GUARDHOUSE: dwelling('Guardhouse', 'SPEARMAN'),
    UPG_GUARDHOUSE: dwelling('Upg. Guardhouse', 'HALBERDIER', 'GUARDHOUSE'),
    RANGE: dwelling('Range', 'SLINGER'),
    UPG_RANGE: dwelling('Upg. Range', 'SHARPSHOOTER', 'RANGE')
  })
  .build()

const gameDefinitions = {
  hero: { ...readGameData('hero.json'), name: HERO_NAME },
  heroClasses: readGameData('hero-classes.json'),
  monsters: CREATURES,
  resources: readGameData('resources.json'),
  towns: { BARRACKS_TOWN },
  buildings: readGameData('buildings.json')
}

const stack = (creature, count) => ({ creature, count })
const THIRTY_SPEARMEN = stack('SPEARMAN', 30)
const ALL_DWELLINGS = ['GUARDHOUSE', 'UPG_GUARDHOUSE', 'RANGE', 'UPG_RANGE']
const PLENTY = { GOLD_PILE: 10000, CRYSTAL_PILE: 20 }

const anUpgradeScenario = ({
  army = [THIRTY_SPEARMEN, stack('WOLF', 4)],
  garrison = [],
  buildings = ALL_DWELLINGS,
  resources = PLENTY
} = {}) =>
  aScenario()
    .withSize(8, 7)
    .withEntities(
      aHero().at(4, 5).withArmy(army),
      aTown()
        .withType('BARRACKS_TOWN')
        .named('Whitemoon')
        .ownedByPlayer()
        .withBuildings(buildings)
        .withGarrison(garrison)
        .at(4, 3)
    )
    .withDefinitions(gameDefinitions)
    .withStartingResources(resources)

async function setupApp(scenario = anUpgradeScenario(), options = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { interactionModalTransitionMs: 0 },
    ...options
  })
}

async function openVisitingHeroWindow(user, slot) {
  await enterTownAt(4, 3)
  await clickVisitingHeroSlot(user, slot)
  await clickVisitingHeroSlot(user, slot)
}

async function openGarrisonWindow(user, slot) {
  await enterTownAt(4, 3)
  await clickGarrisonSlot(user, slot)
  await clickGarrisonSlot(user, slot)
}

async function openHeroScreenWindowInTown(user, slot) {
  await enterTownAt(4, 3)
  await leaveTown(user)
  await clickHeroInHeroList(user, HERO_NAME)
  await clickHeroScreenArmySlot(user, slot)
  await clickHeroScreenArmySlot(user, slot)
}

async function upgradeVisitingHeroStack(user, slot) {
  await openVisitingHeroWindow(user, slot)
  await clickCreatureWindowButton(user, 'Upgrade')
}

describe('creature upgrade behavior', () => {
  describe('showing the button', () => {
    test('a garrison stack shows Upgrade in a town with the upgraded creature dwelling', async () => {
      const { user } = await setupApp(anUpgradeScenario({ garrison: [THIRTY_SPEARMEN] }))

      await openGarrisonWindow(user, 1)

      expect(readCreatureWindowButtons()).toEqual(['Dismiss', 'Upgrade', 'OK'])
    })

    test("a visiting hero's stack shows Upgrade in the town screen", async () => {
      const { user } = await setupApp()

      await openVisitingHeroWindow(user, 1)

      expect(readCreatureWindowButtons()).toEqual(['Dismiss', 'Upgrade', 'OK'])
    })

    test('the hero screen shows Upgrade for a hero standing in such a town', async () => {
      const { user } = await setupApp()

      await openHeroScreenWindowInTown(user, 1)

      expect(readCreatureWindowButtons()).toEqual(['Dismiss', 'Upgrade', 'OK'])
    })

    test('the info box shows Upgrade for a hero standing in such a town', async () => {
      const { user } = await setupApp()
      await enterTownAt(4, 3)
      await leaveTown(user)

      await clickInfoBoxArmySlot(user, 1)
      await clickInfoBoxArmySlot(user, 1)

      expect(readCreatureWindowButtons()).toEqual(['Dismiss', 'Upgrade', 'OK'])
    })

    test("no Upgrade when the town has only the creature's own dwelling", async () => {
      const { user } = await setupApp(anUpgradeScenario({ buildings: ['GUARDHOUSE'] }))

      await openVisitingHeroWindow(user, 1)

      expect(readCreatureWindowButtons()).toEqual(['Dismiss', 'OK'])
    })

    test('no Upgrade for a creature that has no upgrade', async () => {
      const { user } = await setupApp(
        anUpgradeScenario({ army: [stack('HALBERDIER', 30), stack('WOLF', 4)] })
      )

      await openVisitingHeroWindow(user, 1)

      expect(readCreatureWindowButtons()).toEqual(['Dismiss', 'OK'])
    })

    test('no Upgrade for a hero away from a town', async () => {
      const { user } = await setupApp()
      await clickHeroInHeroList(user, HERO_NAME)

      await clickHeroScreenArmySlot(user, 1)
      await clickHeroScreenArmySlot(user, 1)

      expect(readCreatureWindowButtons()).toEqual(['Dismiss', 'OK'])
    })

    test('no Upgrade in a town that recruits other creatures', async () => {
      const { user } = await setupApp()

      await openVisitingHeroWindow(user, 2)

      expect(readCreatureWindowButtons()).toEqual(['Dismiss', 'OK'])
    })

    test("the Upgrade button shows the upgraded creature's picture", async () => {
      const { user } = await setupApp()

      await openVisitingHeroWindow(user, 1)

      expect(readCreatureWindowUpgradePicture()).toBe('Halberdier')
    })
  })

  describe('upgrading', () => {
    test("Upgrade asks to pay, with the stack's total cost shown", async () => {
      const { user } = await setupApp()

      await upgradeVisitingHeroStack(user, 1)

      expect(readMessage()).toBe(PAY_QUESTION)
      expect(readMessageRewards()).toEqual([`${THIRTY_SPEARMEN_UPGRADE_GOLD} Gold`])
    })

    test('the cost shows every resource the upgrade takes', async () => {
      const { user } = await setupApp(
        anUpgradeScenario({ army: [stack('SLINGER', 5), stack('WOLF', 4)] })
      )

      await upgradeVisitingHeroStack(user, 1)

      expect(readMessageRewards()).toEqual(['250 Gold', '5 Crystal'])
    })

    test('answering Yes turns the whole stack into the upgraded creature in the same slot', async () => {
      const { user } = await setupApp()
      await upgradeVisitingHeroStack(user, 1)

      await answerMessage(user, 'Yes')

      expect(readVisitingHeroArmy()).toEqual([
        'Halberdiers 30',
        'Wolves 4',
        EMPTY,
        EMPTY,
        EMPTY,
        EMPTY,
        EMPTY
      ])
    })

    test('answering Yes takes the cost from the resource bar', async () => {
      const { user } = await setupApp()
      await upgradeVisitingHeroStack(user, 1)

      await answerMessage(user, 'Yes')

      expectResourceTotal('Gold', 10000 - THIRTY_SPEARMEN_UPGRADE_GOLD)
    })

    test('answering Yes closes the creature window', async () => {
      const { user } = await setupApp()
      await upgradeVisitingHeroStack(user, 1)

      await answerMessage(user, 'Yes')

      expect(queryCreatureWindow()).toBeNull()
    })

    test('answering No keeps the stack and the resources', async () => {
      const { user } = await setupApp()
      await upgradeVisitingHeroStack(user, 1)

      await answerMessage(user, 'No')

      expect(readCreatureWindowTitle()).toBe('Spearman')
      expect(readVisitingHeroArmy()[0]).toBe('Spearmen 30')
      expectResourceTotal('Gold', 10000)
    })

    test('a garrison stack can be upgraded', async () => {
      const { user } = await setupApp(anUpgradeScenario({ garrison: [THIRTY_SPEARMEN] }))
      await openGarrisonWindow(user, 1)
      await clickCreatureWindowButton(user, 'Upgrade')

      await answerMessage(user, 'Yes')

      expect(readGarrison()[0]).toBe('Halberdiers 30')
    })

    test('an upgraded stack is still upgraded after a reload', async () => {
      const session = { eventLog: createMemoryEventLog() }
      const { user } = await setupApp(anUpgradeScenario(), session)
      await openHeroScreenWindowInTown(user, 1)
      await clickCreatureWindowButton(user, 'Upgrade')
      await answerMessage(user, 'Yes')

      const reloaded = await setupApp(anUpgradeScenario(), session)
      await clickHeroInHeroList(reloaded.user, HERO_NAME)

      expect(readHeroScreenArmy()[0]).toBe('Halberdiers 30')
    })
  })

  describe("can't afford", () => {
    const TOO_LITTLE = { GOLD_PILE: THIRTY_SPEARMEN_UPGRADE_GOLD - 1 }

    test("says the player can't afford it, with the cost shown", async () => {
      const { user } = await setupApp(anUpgradeScenario({ resources: TOO_LITTLE }))

      await upgradeVisitingHeroStack(user, 1)

      expect(readMessage()).toBe(CANT_AFFORD)
      expect(readMessageRewards()).toEqual([`${THIRTY_SPEARMEN_UPGRADE_GOLD} Gold`])
      expect(readMessageButtons()).toEqual(['OK'])
    })

    test('leaves the stack and resources as they were', async () => {
      const { user } = await setupApp(anUpgradeScenario({ resources: TOO_LITTLE }))
      await upgradeVisitingHeroStack(user, 1)

      await answerMessage(user, 'OK')

      expect(readVisitingHeroArmy()[0]).toBe('Spearmen 30')
      expectResourceTotal('Gold', THIRTY_SPEARMEN_UPGRADE_GOLD - 1)
    })
  })
})
