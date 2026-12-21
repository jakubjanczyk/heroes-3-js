// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import {
  attackMonsterAt,
  confirmTileClickByDispatch,
  dispatchTileClick,
  expectNoPreview,
  holdRightButtonOn,
  hoverTile,
  readInfoPopupLines
} from './adventure-map.utils.js'
import {
  answerMessage,
  expectInteractionModalClosed,
  expectResourceTotal,
  expectStatusBarText,
  readMessage,
  readMessageTitle
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  pressKey,
  setupMovementBehaviorApp
} from './app.utils.js'
import { readBattleStacks } from './battle.utils.js'
import {
  aCreatureDefinition,
  aHero,
  aMonster,
  aScenario,
  aWarMachineDefinition,
  aWarMachineFactory
} from './builders.js'
import { clickHeroInHeroList, readHeroScreenWarMachines } from './hero-screen.utils.js'
import {
  cancelRecruiting,
  chooseRecruitCreature,
  clickRecruitMax,
  getRecruitButton,
  queryRecruitWindow,
  readAvailable,
  readChosenRecruitCreature,
  readCostPerTroop,
  readRecruitCount,
  readRecruitCreatures,
  recruit
} from './recruit-window.utils.js'

const HERO = 'Sir Christian'
const GOLD = 10000
const BALLISTA_PRICE = 2500
const TENT_PRICE = 750
const CART_PRICE = 1000
const QUESTION = 'Would you like to purchase War Machines?'

const aWarMachineCreature = (name, gold) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withSpeed(0)
    .withAbilities(['warMachine'])
    .withCost({ GOLD_PILE: gold })
    .build()

const aWarMachine = (name, id) =>
  aWarMachineDefinition().withName(name).withSlot(id).withCreature(id).build()

const gameDefinitions = {
  hero: { name: HERO },
  resources: { GOLD_PILE: { name: 'Gold' } },
  monsters: {
    BALLISTA: aWarMachineCreature('Ballista', BALLISTA_PRICE),
    FIRST_AID_TENT: aWarMachineCreature('First Aid Tent', TENT_PRICE),
    AMMO_CART: aWarMachineCreature('Ammo Cart', CART_PRICE),
    SKELETON: aCreatureDefinition().withName('Skeleton').withNamePlural('Skeletons').build()
  },
  artifacts: {
    BALLISTA: aWarMachine('Ballista', 'BALLISTA'),
    FIRST_AID_TENT: aWarMachine('First Aid Tent', 'FIRST_AID_TENT'),
    AMMO_CART: aWarMachine('Ammo Cart', 'AMMO_CART')
  },
  warMachineFactories: {
    WAR_MACHINE_FACTORY: {
      name: 'War Machine Factory',
      footprint: [{ x: 1, y: 0 }],
      sells: ['BALLISTA', 'FIRST_AID_TENT', 'AMMO_CART']
    }
  }
}

const ENTRANCE = { x: 3, y: 3 }
const BLOCKED_TILE = { x: 4, y: 3 }
const BELOW_THE_ENTRANCE = { x: 3, y: 4 }
const MONSTER_TILE = { x: 6, y: 1 }

const aFactoryScenario = ({ heroArtifacts = [], gold = GOLD, monster } = {}) =>
  aScenario()
    .withSize(8, 7)
    .withEntities(
      aHero()
        .withName(HERO)
        .withArtifacts(heroArtifacts)
        .at(BELOW_THE_ENTRANCE.x, BELOW_THE_ENTRANCE.y),
      aWarMachineFactory().at(ENTRANCE.x, ENTRANCE.y),
      ...(monster ? [monster] : [])
    )
    .withDefinitions(gameDefinitions)
    .withStartingResources({ GOLD_PILE: gold })

function setupApp(scenario = aFactoryScenario(), { eventLog } = {}) {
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

async function visitTheFactory(scenario, options) {
  const app = await setupApp(scenario, options)
  await walkTo(ENTRANCE)
  return app
}

async function openTheFactory(scenario, options) {
  const app = await visitTheFactory(scenario, options)
  await answerMessage(app.user, 'Yes')
  return app
}

async function buy(user, warMachine) {
  await chooseRecruitCreature(user, warMachine)
  await recruit(user)
}

async function readWarMachinesOnTheHeroScreen(user) {
  await clickHeroInHeroList(user, HERO)
  return readHeroScreenWarMachines()
}

describe('war machine factory behavior', () => {
  describe('visiting', () => {
    test('stepping onto the entrance asks whether to purchase war machines, with no title', async () => {
      await visitTheFactory()

      expect(readMessage()).toBe(QUESTION)
      expect(readMessageTitle()).toBeNull()
    })

    test('No closes the question and opens no window', async () => {
      const { user } = await visitTheFactory()

      await answerMessage(user, 'No')

      expectInteractionModalClosed()
      expect(queryRecruitWindow()).toBeNull()
    })

    test('Yes opens the recruit window with the Ballista, First Aid Tent and Ammo Cart', async () => {
      await openTheFactory()

      expect(readRecruitCreatures()).toEqual(['Ballista', 'First Aid Tent', 'Ammo Cart'])
    })

    test('the window starts on the Ballista', async () => {
      await openTheFactory()

      expect(readChosenRecruitCreature()).toBe('Ballista')
      expect(queryRecruitWindow('Recruit Ballista')).not.toBeNull()
    })

    test('a hero who steps off and comes back is asked again', async () => {
      const { user } = await visitTheFactory()
      await answerMessage(user, 'No')
      await walkTo(BELOW_THE_ENTRANCE)

      await walkTo(ENTRANCE)

      expect(readMessage()).toBe(QUESTION)
    })
  })

  describe('the offer', () => {
    test('each war machine shows its cost', async () => {
      const { user } = await openTheFactory()
      const ballista = readCostPerTroop()
      await chooseRecruitCreature(user, 'First Aid Tent')
      const tent = readCostPerTroop()
      await chooseRecruitCreature(user, 'Ammo Cart')
      const cart = readCostPerTroop()

      expect(ballista).toEqual([`${BALLISTA_PRICE} Gold`])
      expect(tent).toEqual([`${TENT_PRICE} Gold`])
      expect(cart).toEqual([`${CART_PRICE} Gold`])
    })

    test('a war machine the hero does not have shows one available and the slider at 1', async () => {
      await openTheFactory()

      expect(readAvailable()).toBe(1)
      expect(readRecruitCount()).toBe(1)
    })

    test('a war machine the hero already has shows none available and Recruit greyed out', async () => {
      const { user } = await openTheFactory(aFactoryScenario({ heroArtifacts: ['FIRST_AID_TENT'] }))

      await chooseRecruitCreature(user, 'First Aid Tent')

      expect(readAvailable()).toBe(0)
      expect(getRecruitButton().disabled).toBe(true)
    })

    test('with less gold than its cost the slider starts at 0 and Recruit is greyed out', async () => {
      await openTheFactory(aFactoryScenario({ gold: BALLISTA_PRICE - 1 }))

      expect(readRecruitCount()).toBe(0)
      expect(getRecruitButton().disabled).toBe(true)
    })

    test('Max picks no more than one', async () => {
      const { user } = await openTheFactory()

      await clickRecruitMax(user)

      expect(readRecruitCount()).toBe(1)
    })
  })

  describe('buying', () => {
    test('recruiting the Ballista spends its gold and puts it in its slot', async () => {
      const { user } = await openTheFactory()

      await recruit(user)
      await cancelRecruiting(user)

      expectResourceTotal('Gold', GOLD - BALLISTA_PRICE)
      expect(await readWarMachinesOnTheHeroScreen(user)).toEqual({ Ballista: 'Ballista' })
    })

    test('after buying the window stays open with none available of the one bought', async () => {
      const { user } = await openTheFactory()

      await recruit(user)

      expect(queryRecruitWindow()).not.toBeNull()
      expect(readAvailable()).toBe(0)
      expect(getRecruitButton().disabled).toBe(true)
    })

    test('a hero can buy all three on one visit', async () => {
      const { user } = await openTheFactory()

      await buy(user, 'Ballista')
      await buy(user, 'First Aid Tent')
      await buy(user, 'Ammo Cart')
      await cancelRecruiting(user)

      expectResourceTotal('Gold', GOLD - BALLISTA_PRICE - TENT_PRICE - CART_PRICE)
      expect(await readWarMachinesOnTheHeroScreen(user)).toEqual({
        Ballista: 'Ballista',
        'First Aid Tent': 'First Aid Tent',
        'Ammo Cart': 'Ammo Cart'
      })
    })

    test('Cancel closes the window without buying', async () => {
      const { user } = await openTheFactory()

      await cancelRecruiting(user)

      expect(queryRecruitWindow()).toBeNull()
      expectResourceTotal('Gold', GOLD)
    })

    test('Escape closes the window without buying', async () => {
      const { user } = await openTheFactory()

      await pressKey(user, '{Escape}')

      expect(queryRecruitWindow()).toBeNull()
      expectResourceTotal('Gold', GOLD)
    })

    test('Enter recruits the chosen war machine', async () => {
      const { user } = await openTheFactory()
      await chooseRecruitCreature(user, 'Ammo Cart')

      await pressKey(user, '{Enter}')

      expectResourceTotal('Gold', GOLD - CART_PRICE)
    })

    test('the bought war machines and the gold spent stay after a reload', async () => {
      const scenario = aFactoryScenario()
      const eventLog = createMemoryEventLog()
      const { user } = await openTheFactory(scenario, { eventLog })
      await buy(user, 'First Aid Tent')

      const reloaded = await setupApp(scenario, { eventLog })

      expectResourceTotal('Gold', GOLD - TENT_PRICE)
      expect(await readWarMachinesOnTheHeroScreen(reloaded.user)).toEqual({
        'First Aid Tent': 'First Aid Tent'
      })
    })

    test('a hero who bought a Ballista here has it in their next battle', async () => {
      const { user } = await openTheFactory(
        aFactoryScenario({ monster: aMonster().withStacks(1).at(MONSTER_TILE.x, MONSTER_TILE.y) })
      )
      await recruit(user)
      await cancelRecruiting(user)

      await attackMonsterAt(MONSTER_TILE.x, MONSTER_TILE.y)

      expect(readBattleStacks()).toContainEqual({ stack: 'Ballista 1', row: 4, column: 1 })
    })
  })

  describe('on the map', () => {
    test('shows no route to the tile right of the entrance', async () => {
      await setupApp()

      dispatchTileClick(BLOCKED_TILE.x, BLOCKED_TILE.y)

      expectNoPreview()
    })

    test('the status bar names it', async () => {
      const { user } = await setupApp()

      await hoverTile(user, ENTRANCE.x, ENTRANCE.y)

      expectStatusBarText('War Machine Factory')
    })

    test('the right-click popup shows its name alone', async () => {
      const { user } = await setupApp()

      await holdRightButtonOn(user, ENTRANCE.x, ENTRANCE.y)

      expect(readInfoPopupLines()).toEqual(['War Machine Factory'])
    })
  })
})
