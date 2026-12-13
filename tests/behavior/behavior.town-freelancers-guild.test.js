// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { expectResourceTotal, getTownInTownList } from './adventure-panels.utils.js'
import { createMemoryEventLog, readGameData, setupMovementBehaviorApp } from './app.utils.js'
import { aCreatureDefinition, aHero, aScenario, aTown, aTownDefinition } from './builders.js'
import {
  clickTradeMax,
  closeMarketplace,
  getTradeButton,
  openFreelancersGuild,
  openMarketplace,
  pickCreaturesToSell,
  pickResourceToReceive,
  queryFreelancersGuild,
  queryMarketplace,
  queryTownScreen,
  queryTradingWindowButton,
  readCreatureSlotsToSell,
  readCreaturesToSell,
  readCreaturesToSellTitle,
  readMerchantLine,
  readPickedResourceToReceive,
  readTownMessage,
  readTradeQuantity,
  readTradeRates,
  setTradeQuantity,
  switchTradingWindow,
  trade
} from './town-screen.utils.js'

const HERO = 'Sir Christian'
const GUILD_TOWN = 'GUILD_TOWN'
const CREATURE_PRICE = 100

const aCreatureCosting = (name, cost) =>
  aCreatureDefinition().withName(name).withNamePlural(`${name}s`).withCost(cost).build()

const aGuildTownType = () =>
  aTownDefinition()
    .withName('Guildtown')
    .withBuildings({
      MARKETPLACE: {},
      FREELANCERS_GUILD: {
        name: "Freelancer's Guild",
        cost: { GOLD_PILE: 1000 },
        requires: ['MARKETPLACE'],
        market: 'creatures'
      }
    })
    .withHall([[['VILLAGE_HALL'], ['MARKETPLACE'], ['FREELANCERS_GUILD']]])
    .withPicture({
      VILLAGE_HALL: { x: 100, y: 100 },
      MARKETPLACE: { x: 300, y: 100 },
      FREELANCERS_GUILD: { x: 500, y: 100 }
    })
    .build()

const gameDefinitions = {
  hero: { name: HERO },
  resources: readGameData('resources.json'),
  buildings: readGameData('buildings.json'),
  marketplace: readGameData('marketplace.json'),
  towns: { [GUILD_TOWN]: aGuildTownType() },
  monsters: {
    TROLL: aCreatureCosting('Troll', { GOLD_PILE: CREATURE_PRICE }),
    GOBLIN: aCreatureCosting('Goblin', { GOLD_PILE: CREATURE_PRICE }),
    GEM_GOLEM: aCreatureCosting('Gem Golem', { GOLD_PILE: CREATURE_PRICE, GEMS_PILE: 1 })
  }
}

const RESOURCES = {
  WOOD_PILE: 0,
  MERCURY_PILE: 0,
  ORE_PILE: 0,
  SULFUR_PILE: 0,
  CRYSTAL_PILE: 0,
  GEMS_PILE: 0,
  GOLD_PILE: 1000
}

const INSPECT_OUR_WARES =
  'Please inspect our fine wares.  If you feel like offering a trade, click on the items you wish to trade with and for.'

const QUITE_A_BARGAIN =
  'You have received quite a bargain.  I expect to make no profit on the deal.  Can I interest you in any of my other wares?'

const GUILD_TOWN_TILE = { x: 4, y: 3 }
const OUTSIDE_THE_TOWN = { x: 0, y: 6 }
const TROLLS_AND_GOBLINS = [
  { creature: 'TROLL', count: 10 },
  { creature: 'GOBLIN', count: 3 }
]

const aGuildTown = (index, name, buildings = ['MARKETPLACE', 'FREELANCERS_GUILD']) =>
  aTown()
    .withId(`town-${index + 1}`)
    .withType(GUILD_TOWN)
    .named(name)
    .ownedByPlayer()
    .withBuildings(buildings)
    .at(GUILD_TOWN_TILE.x + index * 8, GUILD_TOWN_TILE.y)

const otherMarketTowns = (count) =>
  Array.from({ length: count }, (_, index) =>
    aGuildTown(index + 1, `Market ${index + 1}`, ['MARKETPLACE'])
  )

const aGuildScenario = ({
  army = TROLLS_AND_GOBLINS,
  heroTile = GUILD_TOWN_TILE,
  otherTowns = []
} = {}) =>
  aScenario()
    .withSize(8 + otherTowns.length * 8, 7)
    .withEntities(
      aHero().withName(HERO).withArmy(army).at(heroTile.x, heroTile.y),
      aGuildTown(0, 'Rockfang'),
      ...otherTowns
    )
    .withDefinitions(gameDefinitions)
    .withStartingResources(RESOURCES)

async function startInTheTown(scenario = aGuildScenario(), { eventLog } = {}) {
  const app = await setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { interactionModalTransitionMs: 0 },
    eventLog
  })
  await app.user.dblClick(getTownInTownList('Rockfang'))
  return app
}

async function startInTheGuild(scenario, options) {
  const app = await startInTheTown(scenario, options)
  await openFreelancersGuild(app.user)
  return app
}

async function pickSale(user, creatureName, resourceName) {
  await pickCreaturesToSell(user, creatureName)
  await pickResourceToReceive(user, resourceName)
}

describe("the Freelancer's Guild", () => {
  describe('opening and closing', () => {
    test("clicking the Freelancer's Guild with a visiting hero opens its window with the merchant's greeting", async () => {
      await startInTheGuild()

      expect(queryFreelancersGuild()).toBeTruthy()
      expect(readMerchantLine()).toBe(INSPECT_OUR_WARES)
    })

    test("the left half is titled after the hero's creatures and lists the hero's stacks", async () => {
      await startInTheGuild()

      expect(readCreaturesToSellTitle()).toBe("Sir Christian's Creatures")
      expect(readCreaturesToSell()).toEqual(['Troll 10', 'Goblin 3'])
    })

    test("the left half always shows the hero's seven slots, the empty ones empty", async () => {
      await startInTheGuild(
        aGuildScenario({
          army: [{ creature: 'TROLL', count: 10 }, null, { creature: 'GOBLIN', count: 3 }]
        })
      )

      expect(readCreatureSlotsToSell()).toEqual([
        'Troll 10',
        null,
        'Goblin 3',
        null,
        null,
        null,
        null
      ])
    })

    test('with no hero in the town, clicking it says only visiting heroes may use it', async () => {
      const { user } = await startInTheTown(aGuildScenario({ heroTile: OUTSIDE_THE_TOWN }))

      await openFreelancersGuild(user)

      expect(readTownMessage()).toBe("Only visiting heroes may use the Freelancer's Guild.")
      expect(queryFreelancersGuild()).toBeNull()
    })

    test('Done closes the window back to the town screen', async () => {
      const { user } = await startInTheGuild()

      await closeMarketplace(user)

      expect(queryFreelancersGuild()).toBeNull()
      expect(queryTownScreen()).toBeTruthy()
    })

    test('Escape closes the window back to the town screen', async () => {
      const { user } = await startInTheGuild()

      await user.keyboard('{Escape}')

      expect(queryFreelancersGuild()).toBeNull()
      expect(queryTownScreen()).toBeTruthy()
    })
  })

  describe('the rates', () => {
    test('picking a stack shows what one Marketplace pays for it in each resource', async () => {
      const { user } = await startInTheGuild()

      await pickCreaturesToSell(user, 'Troll')

      expect(readTradeRates()).toContain('Gold 30')
      expect(readTradeRates()).toContain('Wood 1/8')
      expect(readTradeRates()).toContain('Gems 1/17')
    })

    test('picking a stack and Gold shows the offer for one creature', async () => {
      const { user } = await startInTheGuild()

      await pickSale(user, 'Troll', 'Gold')

      expect(readMerchantLine()).toBe('I can offer you 30 units of Gold for 1 Troll.')
    })

    test('picking a stack and Wood shows the offer for the creatures one Wood costs', async () => {
      const { user } = await startInTheGuild()

      await pickSale(user, 'Troll', 'Wood')

      expect(readMerchantLine()).toBe('I can offer you 1 unit of Wood for 8 Trolls.')
    })

    test("two Marketplaces in the player's towns sell a creature for 45 gold", async () => {
      const { user } = await startInTheGuild(aGuildScenario({ otherTowns: otherMarketTowns(1) }))

      await pickCreaturesToSell(user, 'Troll')

      expect(readTradeRates()).toContain('Gold 45')
    })

    test('eight Marketplaces sell a creature for its whole gold cost', async () => {
      const { user } = await startInTheGuild(aGuildScenario({ otherTowns: otherMarketTowns(7) }))

      await pickCreaturesToSell(user, 'Troll')

      expect(readTradeRates()).toContain(`Gold ${CREATURE_PRICE}`)
    })

    test("another player's Marketplaces don't improve the rate", async () => {
      const { user } = await startInTheGuild(
        aGuildScenario({ otherTowns: [aGuildTown(1, 'Bluefort', ['MARKETPLACE']).ownedBy('blue')] })
      )

      await pickCreaturesToSell(user, 'Troll')

      expect(readTradeRates()).toContain('Gold 30')
    })

    test("only the gold part of a creature's cost counts", async () => {
      const { user } = await startInTheGuild(
        aGuildScenario({ army: [{ creature: 'GEM_GOLEM', count: 5 }] })
      )

      await pickCreaturesToSell(user, 'Gem Golem')

      expect(readTradeRates()).toContain('Gold 30')
    })
  })

  describe('selling', () => {
    test('selling four creatures for gold takes them from the stack and adds 120 gold', async () => {
      const { user } = await startInTheGuild()
      await pickSale(user, 'Troll', 'Gold')
      setTradeQuantity(4)

      await trade(user)

      expect(readCreaturesToSell()).toEqual(['Troll 6', 'Goblin 3'])
      expectResourceTotal('Gold', 1120)
    })

    test('selling a whole stack when the hero has others clears its slot', async () => {
      const { user } = await startInTheGuild()
      await pickSale(user, 'Goblin', 'Gold')
      setTradeQuantity(3)

      await trade(user)

      expect(readCreaturesToSell()).toEqual(['Troll 10'])
      expectResourceTotal('Gold', 1090)
    })

    test("Max on the hero's only stack sells all but one creature", async () => {
      const { user } = await startInTheGuild(
        aGuildScenario({ army: [{ creature: 'TROLL', count: 10 }] })
      )
      await pickSale(user, 'Troll', 'Gold')

      await clickTradeMax(user)
      await trade(user)

      expect(readCreaturesToSell()).toEqual(['Troll 1'])
      expectResourceTotal('Gold', 1270)
    })

    test("a stack smaller than one lot can't be sold", async () => {
      const { user } = await startInTheGuild(
        aGuildScenario({
          army: [
            { creature: 'TROLL', count: 5 },
            { creature: 'GOBLIN', count: 1 }
          ]
        })
      )
      await pickSale(user, 'Troll', 'Wood')

      await clickTradeMax(user)

      expect(readTradeQuantity()).toBe(0)
      expect(getTradeButton().disabled).toBe(true)
    })

    test('after a sale the merchant says it was a bargain and both picks are cleared', async () => {
      const { user } = await startInTheGuild()
      await pickSale(user, 'Troll', 'Gold')
      setTradeQuantity(1)

      await trade(user)

      expect(readMerchantLine()).toBe(QUITE_A_BARGAIN)
      expect(readPickedResourceToReceive()).toBeUndefined()
      expect(readTradeRates()).toContain('Gold')
    })

    test("a sale is kept after a reload, in the hero's army and the resources", async () => {
      const scenario = aGuildScenario()
      const eventLog = createMemoryEventLog()
      const { user } = await startInTheGuild(scenario, { eventLog })
      await pickSale(user, 'Troll', 'Gold')
      setTradeQuantity(4)
      await trade(user)

      await startInTheGuild(scenario, { eventLog })

      expect(readCreaturesToSell()).toEqual(['Troll 6', 'Goblin 3'])
      expectResourceTotal('Gold', 1120)
    })
  })

  describe('switching between the Marketplace and the Guild', () => {
    test("the Marketplace's Freelancer's Guild button opens the Guild, and its Marketplace button goes back", async () => {
      const { user } = await startInTheTown()
      await openMarketplace(user)

      await switchTradingWindow(user, "Freelancer's Guild")
      expect(queryFreelancersGuild()).toBeTruthy()

      await switchTradingWindow(user, 'Marketplace')
      expect(queryMarketplace()).toBeTruthy()
    })

    test("with no visiting hero the Marketplace has no Freelancer's Guild button", async () => {
      const { user } = await startInTheTown(aGuildScenario({ heroTile: OUTSIDE_THE_TOWN }))

      await openMarketplace(user)

      expect(queryTradingWindowButton("Freelancer's Guild")).toBeNull()
    })
  })
})
