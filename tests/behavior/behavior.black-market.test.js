// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import {
  confirmTileClickByDispatch,
  dispatchTileClick,
  expectHeroAt,
  expectNoPreview,
  holdRightButtonOn,
  hoverTile,
  readInfoPopupLines
} from './adventure-map.utils.js'
import {
  closeInteractionModal,
  expectResourceTotal,
  expectStatusBarText,
  pressEnterOnMessage,
  readMessage,
  readMessageDetails
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  setupMovementBehaviorApp
} from './app.utils.js'
import { aBlackMarket, aHero, anArtifactDefinition, aScenario } from './builders.js'
import {
  clickHeroInHeroList,
  closeHeroScreen,
  readHeroScreenArtifacts,
  readHeroScreenBackpack
} from './hero-screen.utils.js'
import {
  closeMarketplace,
  getTradeButton,
  pickArtifactToBuy,
  pickResourceToGive,
  queryBlackMarket,
  readAmountToGive,
  readArtifactPlaces,
  readArtifactsForSale,
  readMerchantLine,
  trade
} from './town-screen.utils.js'

const aWeapon = (name, cost) =>
  anArtifactDefinition().withName(name).withSlot('WEAPON').withCost(cost)
const aRing = (name, cost) => anArtifactDefinition().withName(name).withSlot('RING').withCost(cost)

const ARTIFACTS = {
  DAGGER: aWeapon('Dagger', 1000).withClass('TREASURE').build(),
  COPPER_RING: aRing('Copper Ring', 500).withClass('TREASURE').build(),
  IRON_RING: aRing('Iron Ring', 1500).withClass('TREASURE').build(),
  AXE: aWeapon('Axe', 3000).withClass('MINOR').build(),
  MACE: aWeapon('Mace', 4000).withClass('MINOR').build(),
  SILVER_RING: aRing('Silver Ring', 5000).withClass('MINOR').build(),
  SWORD: aWeapon('Sword', 6000).withClass('MAJOR').build(),
  RELIC_BLADE: aWeapon('Relic Blade', 20000).withClass('RELIC').build(),
  SPELL_SCROLL: aRing('Spell Scroll', 20).withClass('SCROLL').build(),
  ONE_RING: aRing('One Ring', 30000)
    .withClass('RELIC')
    .withParts(['COPPER_RING', 'DAGGER'])
    .build(),
  BALLISTA: { name: 'Ballista', slot: 'BALLISTA', warMachine: true }
}

const SET_STOCK = ['DAGGER', 'COPPER_RING', 'IRON_RING', 'AXE', 'MACE', 'SILVER_RING', 'SWORD']

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  marketplace: readGameData('marketplace.json'),
  artifacts: ARTIFACTS,
  markets: {
    BLACK_MARKET: {
      name: 'Black Market',
      footprint: [{ x: -1, y: 0 }],
      marketplaces: 5,
      sells: 'artifacts',
      stock: ['TREASURE', 'TREASURE', 'TREASURE', 'MINOR', 'MINOR', 'MINOR', 'MAJOR']
    }
  }
}

const INSPECT_OUR_WARES =
  'Please inspect our fine wares.  If you feel like offering a trade, click on the items you wish to trade with and for.'
const QUITE_A_BARGAIN =
  'You have received quite a bargain.  I expect to make no profit on the deal.  Can I interest you in any of my other wares?'

const HERO = 'Sir Christian'
const ENTRANCE = { x: 2, y: 5 }
const BLOCKED_TILE = { x: 1, y: 5 }
const BELOW_THE_ENTRANCE = { x: 2, y: 6 }
const BACKPACK_CAPACITY = 64
const FIRST_OF_EACH_CLASS = () => 0
const LAST_OF_EACH_CLASS = () => 0.99

function aBlackMarketScenario({ stock = SET_STOCK, worn = [], gold = 10000, wood = 25 } = {}) {
  const market = aBlackMarket().at(ENTRANCE.x, ENTRANCE.y)
  if (stock) {
    market.offering(...stock)
  }
  return aScenario()
    .withSize(16, 7)
    .withEntities(
      aHero().withName(HERO).withArtifacts(worn).at(BELOW_THE_ENTRANCE.x, BELOW_THE_ENTRANCE.y),
      market
    )
    .withDefinitions(gameDefinitions)
    .withStartingResources({ GOLD_PILE: gold, WOOD_PILE: wood })
}

function setupApp(scenario = aBlackMarketScenario(), { eventLog, random } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { interactionModalTransitionMs: 0, ...(random ? { random } : {}) },
    eventLog
  })
}

async function walkTo({ x, y }) {
  confirmTileClickByDispatch(x, y)
  await flushMicrotasks()
}

async function startInBlackMarket(scenario, options) {
  const app = await setupApp(scenario, options)
  await walkTo(ENTRANCE)
  return app
}

async function comeBackToTheMarket() {
  await walkTo(BELOW_THE_ENTRANCE)
  await walkTo(ENTRANCE)
}

async function buyWithGold(user, artifactName) {
  await pickResourceToGive(user, 'Gold')
  await pickArtifactToBuy(user, artifactName)
  await trade(user)
}

async function readHeroArtifacts(user) {
  await clickHeroInHeroList(user, HERO)
  const artifacts = { worn: readHeroScreenArtifacts(), backpack: readHeroScreenBackpack() }
  await closeHeroScreen(user)
  return artifacts
}

describe('black market behavior', () => {
  describe('on the map', () => {
    test('the status bar names it', async () => {
      const { user } = await setupApp()

      await hoverTile(user, ENTRANCE.x, ENTRANCE.y)

      expectStatusBarText('Black Market')
    })

    test('the right-click popup shows only its name', async () => {
      const { user } = await setupApp()

      await holdRightButtonOn(user, ENTRANCE.x, ENTRANCE.y)

      expect(readInfoPopupLines()).toEqual(['Black Market'])
    })

    test('shows no route to the tile west of the entrance, which it blocks', async () => {
      await setupApp()

      dispatchTileClick(BLOCKED_TILE.x, BLOCKED_TILE.y)

      expectNoPreview()
    })
  })

  describe('visiting', () => {
    test('stepping onto the entrance opens its window straight away, with its seven artifacts', async () => {
      await startInBlackMarket()

      expect(queryBlackMarket()).toBeTruthy()
      expect(readMessage()).toBeNull()
      expect(readArtifactsForSale()).toEqual([
        'Dagger',
        'Copper Ring',
        'Iron Ring',
        'Axe',
        'Mace',
        'Silver Ring',
        'Sword'
      ])
    })

    test('before anything is picked the merchant asks to inspect the wares', async () => {
      await startInBlackMarket()

      expect(readMerchantLine()).toBe(INSPECT_OUR_WARES)
    })

    test('Done closes the window, with the hero on the entrance', async () => {
      const { user } = await startInBlackMarket()

      await closeMarketplace(user)

      expect(queryBlackMarket()).toBeNull()
      expectHeroAt(ENTRANCE.x, ENTRANCE.y)
    })
  })

  describe('the price', () => {
    test('with Gold picked each artifact shows two and a half times its cost', async () => {
      const { user } = await startInBlackMarket()

      await pickResourceToGive(user, 'Gold')

      expect(readArtifactsForSale()).toEqual([
        'Dagger 2500',
        'Copper Ring 1250',
        'Iron Ring 3750',
        'Axe 7500',
        'Mace 10000',
        'Silver Ring 12500',
        'Sword 15000'
      ])
    })

    test('with Gold and an artifact picked the merchant makes an offer', async () => {
      const { user } = await startInBlackMarket()

      await pickResourceToGive(user, 'Gold')
      await pickArtifactToBuy(user, 'Dagger')

      expect(readMerchantLine()).toBe('I can offer you the Dagger for 2500 units of Gold.')
    })

    test('with only a resource picked the price box is empty', async () => {
      const { user } = await startInBlackMarket()

      await pickResourceToGive(user, 'Gold')

      expect(readAmountToGive()).toBe('')
    })

    test('Trade is off when the player cannot pay the price', async () => {
      const { user } = await startInBlackMarket(aBlackMarketScenario({ gold: 2499 }))

      await pickResourceToGive(user, 'Gold')
      await pickArtifactToBuy(user, 'Dagger')

      expect(getTradeButton().disabled).toBe(true)
    })

    test('an artifact can be paid for with Wood, at a fiftieth of its cost', async () => {
      const { user } = await startInBlackMarket()
      await pickResourceToGive(user, 'Wood')
      await pickArtifactToBuy(user, 'Dagger')

      await trade(user)

      expectResourceTotal('Wood', 5)
      expect((await readHeroArtifacts(user)).worn).toEqual({ Weapon: 'Dagger' })
    })
  })

  describe('buying', () => {
    test('takes the gold and leaves the place empty, and the merchant calls it a bargain', async () => {
      const { user } = await startInBlackMarket()

      await buyWithGold(user, 'Copper Ring')

      expectResourceTotal('Gold', 8750)
      expect(readArtifactPlaces()).toEqual([
        'Dagger',
        null,
        'Iron Ring',
        'Axe',
        'Mace',
        'Silver Ring',
        'Sword'
      ])
      expect(readMerchantLine()).toBe(QUITE_A_BARGAIN)
    })

    test('the hero wears the artifact when its slot is free', async () => {
      const { user } = await startInBlackMarket()

      await buyWithGold(user, 'Dagger')
      await closeMarketplace(user)

      expect(await readHeroArtifacts(user)).toEqual({ worn: { Weapon: 'Dagger' }, backpack: [] })
    })

    test('the artifact goes to the backpack when its slot is taken', async () => {
      const { user } = await startInBlackMarket(aBlackMarketScenario({ worn: ['SWORD'] }))

      await buyWithGold(user, 'Dagger')
      await closeMarketplace(user)

      expect(await readHeroArtifacts(user)).toEqual({
        worn: { Weapon: 'Sword' },
        backpack: ['Dagger']
      })
    })

    test('with the slot taken and the backpack full nothing is bought', async () => {
      const { user } = await startInBlackMarket(
        aBlackMarketScenario({ worn: new Array(1 + BACKPACK_CAPACITY).fill('SWORD') })
      )

      await buyWithGold(user, 'Dagger')

      expect(readMessage()).toBe('There is not enough room in your backpack.')
      await closeInteractionModal(user)
      expectResourceTotal('Gold', 10000)
      expect(readArtifactPlaces()[0]).toMatch(/^Dagger/)
    })

    test('Enter closes the message about the backpack and leaves the market open', async () => {
      const { user } = await startInBlackMarket(
        aBlackMarketScenario({ worn: new Array(1 + BACKPACK_CAPACITY).fill('SWORD') })
      )
      await buyWithGold(user, 'Dagger')

      await pressEnterOnMessage(user)

      expect(readMessage()).toBeNull()
      expect(queryBlackMarket()).toBeTruthy()
    })

    test('buying the last part of a combination asks whether to assemble it', async () => {
      const { user } = await startInBlackMarket(aBlackMarketScenario({ worn: ['COPPER_RING'] }))

      await buyWithGold(user, 'Dagger')

      expect(readMessageDetails()).toEqual([
        'You possess all of the components needed to assemble the One Ring.  Do you wish to assemble this artifact?'
      ])
    })

    test("buying the artifact the scenario's goal asks for wins the game", async () => {
      const { user } = await startInBlackMarket(
        aBlackMarketScenario().withVictoryCondition({ type: 'findArtifact', artifact: 'DAGGER' })
      )

      await buyWithGold(user, 'Dagger')
      await flushMicrotasks()

      expect(readMessage()).toBe(
        'Congratulations! You have found the Dagger, and can claim victory!'
      )
    })

    test('after a reload the artifact is still bought and the rest of the stock is the same', async () => {
      const scenario = aBlackMarketScenario()
      const eventLog = createMemoryEventLog()
      const { user } = await startInBlackMarket(scenario, { eventLog })
      await buyWithGold(user, 'Dagger')

      const { user: userAfterReload } = await setupApp(scenario, { eventLog })
      const heroArtifacts = await readHeroArtifacts(userAfterReload)
      await comeBackToTheMarket()

      expectResourceTotal('Gold', 7500)
      expect(heroArtifacts.worn).toEqual({ Weapon: 'Dagger' })
      expect(readArtifactPlaces()).toEqual([
        null,
        'Copper Ring',
        'Iron Ring',
        'Axe',
        'Mace',
        'Silver Ring',
        'Sword'
      ])
    })
  })

  describe('the stock', () => {
    test.each([
      { roll: 'the first', random: FIRST_OF_EACH_CLASS, stock: ['Dagger', 'Axe', 'Sword'] },
      { roll: 'the last', random: LAST_OF_EACH_CLASS, stock: ['Iron Ring', 'Silver Ring', 'Sword'] }
    ])('rolls three treasure, three minor and one major artifact, here $roll of each class', async ({
      random,
      stock: [treasure, minor, major]
    }) => {
      await startInBlackMarket(aBlackMarketScenario({ stock: null }), { random })

      expect(readArtifactsForSale()).toEqual([
        treasure,
        treasure,
        treasure,
        minor,
        minor,
        minor,
        major
      ])
    })

    test('the rolled stock is the same on the next visit', async () => {
      const rolls = [0, 0.5, 0.99, 0, 0.5, 0.99]
      const { user } = await startInBlackMarket(aBlackMarketScenario({ stock: null }), {
        random: () => rolls.shift() ?? 0
      })
      await closeMarketplace(user)

      await comeBackToTheMarket()

      expect(readArtifactsForSale()).toEqual([
        'Dagger',
        'Copper Ring',
        'Iron Ring',
        'Axe',
        'Mace',
        'Silver Ring',
        'Sword'
      ])
    })

    test('the rolled stock is the same after a reload', async () => {
      const scenario = aBlackMarketScenario({ stock: null })
      const eventLog = createMemoryEventLog()
      await startInBlackMarket(scenario, { eventLog, random: FIRST_OF_EACH_CLASS })

      await setupApp(scenario, { eventLog, random: LAST_OF_EACH_CLASS })
      await comeBackToTheMarket()

      expect(readArtifactsForSale()).toEqual([
        'Dagger',
        'Dagger',
        'Dagger',
        'Axe',
        'Axe',
        'Axe',
        'Sword'
      ])
    })
  })
})
