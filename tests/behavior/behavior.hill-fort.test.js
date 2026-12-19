// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import {
  confirmTileClickByDispatch,
  expectHeroAt,
  holdRightButtonOn,
  hoverTile,
  readInfoPopupLines
} from './adventure-map.utils.js'
import {
  closeHillFort,
  expectResourceTotal,
  expectStatusBarText,
  hoverUpgradeButton,
  queryHillFort,
  readHillFortArmy,
  readHillFortButtons,
  readHillFortCosts,
  readHillFortHero,
  readHillFortStatus,
  readHillFortTitle,
  readHillFortTotal,
  readInfoBoxArmy,
  readMessage,
  upgradeAll,
  upgradeSlot
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  setupMovementBehaviorApp
} from './app.utils.js'
import { aCreatureDefinition, aHero, aHillFort, aScenario, aTown } from './builders.js'

const TOWN_PRICE = 100
const UPGRADED_PRICE = 140
const TOWN_UPGRADE = UPGRADED_PRICE - TOWN_PRICE

const creaturePair = (level, name, upgradedName) => ({
  [`LEVEL_${level}`]: aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withTier(level)
    .withUpgradesTo(`LEVEL_${level}_UPGRADED`)
    .withCost({ GOLD_PILE: TOWN_PRICE })
    .build(),
  [`LEVEL_${level}_UPGRADED`]: aCreatureDefinition()
    .withName(upgradedName)
    .withNamePlural(`${upgradedName}s`)
    .withTier(level)
    .withCost({ GOLD_PILE: UPGRADED_PRICE })
    .build()
})

const CREATURES = {
  ...creaturePair(1, 'Squire', 'Knight'),
  ...creaturePair(2, 'Archer', 'Marksman'),
  ...creaturePair(3, 'Griffin', 'Royal Griffin'),
  ...creaturePair(4, 'Swordsman', 'Crusader'),
  ...creaturePair(5, 'Monk', 'Zealot'),
  ...creaturePair(7, 'Angel', 'Archangel'),
  ODD_PRICED: aCreatureDefinition()
    .withName('Dwarf')
    .withNamePlural('Dwarves')
    .withTier(2)
    .withUpgradesTo('ODD_PRICED_UPGRADED')
    .withCost({ GOLD_PILE: 70 })
    .build(),
  ODD_PRICED_UPGRADED: aCreatureDefinition()
    .withName('Battle Dwarf')
    .withNamePlural('Battle Dwarves')
    .withTier(2)
    .withCost({ GOLD_PILE: 100 })
    .build(),
  DRAGON: aCreatureDefinition()
    .withName('Dragon')
    .withNamePlural('Dragons')
    .withTier(7)
    .withUpgradesTo('DRAGON_UPGRADED')
    .withCost({ GOLD_PILE: 2000, CRYSTAL_PILE: 1 })
    .build(),
  DRAGON_UPGRADED: aCreatureDefinition()
    .withName('Great Dragon')
    .withNamePlural('Great Dragons')
    .withTier(7)
    .withCost({ GOLD_PILE: 3000, CRYSTAL_PILE: 2 })
    .build(),
  NEUTRAL: aCreatureDefinition().withName('Peasant').withNamePlural('Peasants').withTier(1).build()
}

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  monsters: CREATURES,
  resources: readGameData('resources.json'),
  towns: readGameData('towns.json'),
  buildings: readGameData('buildings.json'),
  hillForts: {
    HILL_FORT: {
      name: 'Hill Fort',
      description: '(Upgrade creatures)',
      footprint: [{ x: -1, y: 0 }],
      upgradeCostPercent: [0, 25, 50, 75, 100, 100, 100]
    }
  }
}

const GOLD = 1000
const CRYSTAL = 5

const ENTRANCE = { x: 2, y: 5 }
const BELOW_THE_ENTRANCE = { x: 2, y: 6 }
const FAR_FROM_TOWNS = { x: 12, y: 3 }

const stack = (creature, count = 1) => ({ creature, count })

const aHillFortScenario = ({ army = [stack('LEVEL_2', 4)], gold = GOLD, towns = [] } = {}) =>
  aScenario()
    .withSize(16, 7)
    .withEntities(
      aHero()
        .withName('Sir Christian')
        .withArmy(army)
        .at(BELOW_THE_ENTRANCE.x, BELOW_THE_ENTRANCE.y),
      aHillFort().at(ENTRANCE.x, ENTRANCE.y),
      ...towns
    )
    .withDefinitions(gameDefinitions)
    .withStartingResources({ GOLD_PILE: gold, CRYSTAL_PILE: CRYSTAL })

function setupApp(scenario = aHillFortScenario(), { eventLog } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { interactionModalTransitionMs: 0 },
    eventLog
  })
}

async function walkTo({ x, y }) {
  confirmTileClickByDispatch(x, y)
  await flushMicrotasks()
}

const visitHillFort = () => walkTo(ENTRANCE)

async function startInHillFort(scenario, options) {
  const app = await setupApp(scenario, options)
  await visitHillFort()
  return app
}

const startWithArmy = (army, options = {}) =>
  startInHillFort(aHillFortScenario({ army, ...options }))

describe('hill fort behavior', () => {
  describe('visiting', () => {
    test('stepping onto the entrance opens the Hill Fort window', async () => {
      await startInHillFort()

      expect(readHillFortTitle()).toBe('Hill Fort')
    })

    test("the window shows the visiting hero's portrait", async () => {
      await startInHillFort()

      expect(readHillFortHero()).toBe('Sir Christian')
    })

    test("the window shows the hero's army in its seven slots", async () => {
      await startWithArmy([stack('LEVEL_2', 4), null, stack('LEVEL_5', 2)])

      expect(readHillFortArmy()).toEqual(['Archers 4', '', 'Monks 2', '', '', '', ''])
    })

    test('a hero who steps off and comes back gets the window again', async () => {
      const { user } = await startInHillFort()
      await closeHillFort(user)
      await walkTo(BELOW_THE_ENTRANCE)

      await visitHillFort()

      expect(queryHillFort()).toBeTruthy()
    })

    test('OK closes the window, with the hero on the entrance', async () => {
      const { user } = await startInHillFort()

      await closeHillFort(user)

      expect(queryHillFort()).toBeNull()
      expectHeroAt(ENTRANCE.x, ENTRANCE.y)
    })

    test('the status bar names it', async () => {
      const { user } = await setupApp()

      await hoverTile(user, ENTRANCE.x, ENTRANCE.y)

      expectStatusBarText('Hill Fort')
    })

    test('the right-click popup shows its name and what it does', async () => {
      const { user } = await setupApp()

      await holdRightButtonOn(user, ENTRANCE.x, ENTRANCE.y)

      expect(readInfoPopupLines()).toEqual(['Hill Fort', '(Upgrade creatures)'])
    })

    test("a slot's button names the stack it upgrades", async () => {
      const { user } = await startWithArmy([stack('LEVEL_2', 4)])

      await hoverUpgradeButton(user, 1)

      expect(readHillFortStatus()).toBe('Upgrade Archers.')
    })

    test("a slot's button names a single creature in the singular", async () => {
      const { user } = await startWithArmy([stack('LEVEL_2', 1)])

      await hoverUpgradeButton(user, 1)

      expect(readHillFortStatus()).toBe('Upgrade Archer.')
    })
  })

  describe('the costs shown', () => {
    test('a level 1 upgrade is free', async () => {
      await startWithArmy([stack('LEVEL_1', 10)])

      expect(readHillFortCosts()[0]).toEqual(['Free'])
    })

    test.each([
      [2, 'LEVEL_2', (TOWN_UPGRADE * 25) / 100],
      [3, 'LEVEL_3', (TOWN_UPGRADE * 50) / 100],
      [4, 'LEVEL_4', (TOWN_UPGRADE * 75) / 100]
    ])('a level %i upgrade costs its share of the town price for each creature', async (_level, creature, share) => {
      const count = 3
      await startWithArmy([stack(creature, count)])

      expect(readHillFortCosts()[0]).toEqual([`Gold ${share * count}`])
    })

    test('a level 5 to 7 upgrade costs what it does in a town', async () => {
      await startWithArmy([stack('LEVEL_5', 2), stack('LEVEL_7', 1)])

      expect(readHillFortCosts().slice(0, 2)).toEqual([
        [`Gold ${TOWN_UPGRADE * 2}`],
        [`Gold ${TOWN_UPGRADE}`]
      ])
    })

    test('a cost in gold and another resource shows both, gold first', async () => {
      await startWithArmy([stack('DRAGON', 1)])

      expect(readHillFortCosts()[0]).toEqual(['Gold 1000', 'Crystal 1'])
    })

    test('an empty slot and a creature with no upgrade show no cost', async () => {
      await startWithArmy([null, stack('NEUTRAL', 5), stack('LEVEL_2_UPGRADED', 5)])

      expect(readHillFortCosts().slice(0, 3)).toEqual([[], [], []])
    })

    test("each creature's share is rounded down before it is multiplied by the count", async () => {
      const roundedDownShare = Math.floor((30 * 25) / 100)
      await startWithArmy([stack('ODD_PRICED', 3)])

      expect(readHillFortCosts()[0]).toEqual([`Gold ${roundedDownShare * 3}`])
    })

    test("the totals row adds up every stack's cost, one box per resource with gold last", async () => {
      await startWithArmy([stack('LEVEL_1', 5), stack('LEVEL_3', 2), stack('DRAGON', 1)])

      expect(readHillFortTotal()).toEqual(['Crystal 1', `Gold ${TOWN_UPGRADE + 1000}`])
    })
  })

  describe('upgrading', () => {
    test("a slot's button upgrades the stack and pays for it", async () => {
      const { user } = await startWithArmy([stack('LEVEL_3', 2)])

      await upgradeSlot(user, 1)

      expect(readHillFortArmy()[0]).toBe('Royal Griffins 2')
      expectResourceTotal('Gold', GOLD - TOWN_UPGRADE)
    })

    test('a free upgrade takes no gold', async () => {
      const { user } = await startWithArmy([stack('LEVEL_1', 10)])

      await upgradeSlot(user, 1)

      expect(readHillFortArmy()[0]).toBe('Knights 10')
      expectResourceTotal('Gold', GOLD)
    })

    test.each([
      ['an already upgraded creature', 'LEVEL_2_UPGRADED'],
      ['a creature with no upgrade', 'NEUTRAL']
    ])("%s gets an Upgraded button that can't be clicked", async (_case, creature) => {
      await startWithArmy([stack(creature, 3), stack('LEVEL_2', 3)])

      expect(readHillFortButtons().slice(0, 2)).toEqual(['Upgraded (disabled)', 'Upgrade'])
    })

    test("a stack the player can't pay for still shows its cost, and isn't upgraded", async () => {
      const { user } = await startWithArmy([stack('LEVEL_7', 1)], { gold: TOWN_UPGRADE - 1 })

      await upgradeSlot(user, 1)

      expect(readMessage()).toBe('You cannot afford to upgrade this creature.')
      expect(readHillFortCosts()[0]).toEqual([`Gold ${TOWN_UPGRADE}`])
      expect(readHillFortArmy()[0]).toBe('Angels 1')
      expectResourceTotal('Gold', TOWN_UPGRADE - 1)
    })

    test('Upgrade All upgrades every stack and pays the total', async () => {
      const { user } = await startWithArmy([stack('LEVEL_1', 5), stack('LEVEL_3', 2)])

      await upgradeAll(user)

      expect(readHillFortArmy().slice(0, 2)).toEqual(['Knights 5', 'Royal Griffins 2'])
      expectResourceTotal('Gold', GOLD - TOWN_UPGRADE)
    })

    test('Upgrade All with nothing to upgrade says so', async () => {
      const { user } = await startWithArmy([stack('LEVEL_2_UPGRADED', 3), stack('NEUTRAL', 2)])

      await upgradeAll(user)

      expect(readMessage()).toBe('All creatures are already upgraded.')
    })

    test("Upgrade All the player can't pay for upgrades nothing, even a stack they could pay for", async () => {
      const { user } = await startWithArmy([stack('LEVEL_3', 2), stack('LEVEL_7', 1)], {
        gold: TOWN_UPGRADE
      })

      await upgradeAll(user)

      expect(readMessage()).toBe('You cannot afford to upgrade all creatures.')
      expect(readHillFortArmy().slice(0, 2)).toEqual(['Griffins 2', 'Angels 1'])
      expectResourceTotal('Gold', TOWN_UPGRADE)
    })

    test('a hero far from a town they own can upgrade', async () => {
      const town = aTown().named('Whitemoon').ownedBy('blue').at(FAR_FROM_TOWNS.x, FAR_FROM_TOWNS.y)
      const { user } = await startInHillFort(
        aHillFortScenario({ army: [stack('LEVEL_5', 1)], towns: [town] })
      )

      await upgradeSlot(user, 1)

      expect(readHillFortArmy()[0]).toBe('Zealots 1')
    })

    test('the upgrades and what they cost are kept after a reload', async () => {
      const scenario = aHillFortScenario({ army: [stack('LEVEL_3', 2)] })
      const eventLog = createMemoryEventLog()
      const { user } = await startInHillFort(scenario, { eventLog })
      await upgradeSlot(user, 1)

      await setupApp(scenario, { eventLog })

      expect(readInfoBoxArmy()[0]).toBe('Royal Griffins 2')
      expectResourceTotal('Gold', GOLD - TOWN_UPGRADE)
    })
  })
})
