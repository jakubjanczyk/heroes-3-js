// @vitest-environment jsdom
import { fireEvent } from '@testing-library/dom'
import { describe, expect, test } from 'vitest'
import {
  confirmTileClickByDispatch,
  expectHeroAt,
  expectResourcePresent,
  getMapViewCentreTile,
  holdMouseOverMap,
  hoverTile,
  isTileExplored,
  panCamera
} from './adventure-map.utils.js'
import {
  answerMessage,
  clickEndTurn,
  closeInteractionModal,
  expectResourceTotal,
  expectStatusBarText,
  getDateInResourceBar,
  getHeroInHeroList,
  readMessage
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import { aBonusObject, aHero, aResource, aScenario } from './builders.js'
import { GRASS, LAVA, ROCK, SUBTERRANEAN, WATER } from './terrain-codes.js'

const WATCHTOWER = {
  name: 'Watchtower',
  visits: 'always',
  reveals: { radius: 8 },
  messages: { gives: 'You see distant lands.' }
}
const WATCHTOWER_TILE = { x: 2, y: 1 }
const FARTHEST_REVEALED = { x: 10, y: 1 }
const JUST_BEYOND_IT = { x: 11, y: 1 }

const isExplored = ({ x, y }) => isTileExplored(x, y)

async function setupWatchtowerApp() {
  const session = {
    eventLog: createMemoryEventLog(),
    loadGameOptions: aScenario()
      .withFogOfWar(true)
      .withSize(30, 3)
      .withEntities(
        aHero().at(2, 2),
        aBonusObject().withType('WATCHTOWER').at(WATCHTOWER_TILE.x, WATCHTOWER_TILE.y)
      )
      .withDefinitions({ bonusObjects: { WATCHTOWER } })
      .build()
  }
  const { user } = await setupMovementBehaviorApp(session)
  return { user, reload: () => setupMovementBehaviorApp(session) }
}

async function visitTheWatchtower() {
  confirmTileClickByDispatch(WATCHTOWER_TILE.x, WATCHTOWER_TILE.y)
  await flushMicrotasks()
}

describe('objects that reveal the map', () => {
  test("a visit reveals the tiles within the object's radius and none beyond it", async () => {
    const { user } = await setupWatchtowerApp()

    await visitTheWatchtower()
    await closeInteractionModal(user)

    expect(isExplored(FARTHEST_REVEALED)).toBe(true)
    expect(isExplored(JUST_BEYOND_IT)).toBe(false)
  })

  test("the tiles are revealed while the visit's message is still open", async () => {
    await setupWatchtowerApp()

    await visitTheWatchtower()

    expect(readMessage()).toBe('You see distant lands.')
    expect(isExplored(FARTHEST_REVEALED)).toBe(true)
  })

  test('the revealed tiles are still explored after a reload', async () => {
    const { user, reload } = await setupWatchtowerApp()
    await visitTheWatchtower()
    await closeInteractionModal(user)

    await reload()

    expect(isExplored(FARTHEST_REVEALED)).toBe(true)
    expect(isExplored(JUST_BEYOND_IT)).toBe(false)
  })
})

const SEER_HUT = {
  name: 'Seer Hut',
  visits: 'always',
  reveals: { radius: 7, around: 'FAR_EYE' },
  messages: { gives: 'He tells you of places near and far.' }
}
const FAR_EYE = { name: 'Far Eye', visits: 'always', messages: { gives: 'It studies you.' } }
const NOTICE_BOARD = { name: 'Notice Board', visits: 'always', messages: { gives: 'Keep Out' } }
const HUT_TILE = { x: 12, y: 10 }
const NOTICE_BOARD_TILE = { x: 13, y: 10 }
const FIRST_EYE_TILE = { x: 56, y: 14 }
const SECOND_EYE_TILE = { x: 34, y: 9 }
const FARTHEST_FROM_FIRST_EYE = { x: 63, y: 14 }
const JUST_BEYOND_FIRST_EYE = { x: 64, y: 14 }
const FARTHEST_FROM_SECOND_EYE = { x: 41, y: 9 }
const JUST_BEYOND_SECOND_EYE = { x: 42, y: 9 }
const BESIDE_HUT_OUT_OF_HERO_SIGHT = { x: 5, y: 10 }
const EYE_SHOWN_MS = 2000

const anEye = (id, { x, y }) => aBonusObject().withId(id).withType('FAR_EYE').at(x, y)

const TWO_EYES = [anEye('eye-1', FIRST_EYE_TILE), anEye('eye-2', SECOND_EYE_TILE)]

async function setupHutApp({ eyes = TWO_EYES } = {}) {
  const session = {
    eventLog: createMemoryEventLog(),
    viewportSize: { width: 640, height: 480 },
    loadGameOptions: aScenario()
      .withFogOfWar(true)
      .withSize(70, 24)
      .withEntities(
        aHero().at(11, 10),
        aBonusObject().withId('hut-1').withType('SEER_HUT').at(HUT_TILE.x, HUT_TILE.y),
        aBonusObject()
          .withId('board-1')
          .withType('NOTICE_BOARD')
          .at(NOTICE_BOARD_TILE.x, NOTICE_BOARD_TILE.y),
        ...eyes
      )
      .withDefinitions({ bonusObjects: { SEER_HUT, FAR_EYE, NOTICE_BOARD } })
      .build()
  }
  const { user } = await setupMovementBehaviorApp(session)
  return { user, reload: () => setupMovementBehaviorApp(session) }
}

async function walkTo({ x, y }) {
  confirmTileClickByDispatch(x, y)
  await flushMicrotasks()
}

async function closeMessage(user) {
  await closeInteractionModal(user)
  takePointerOffTheMapEdge()
}

const takePointerOffTheMapEdge = () => fireEvent.mouseLeave(document.querySelector('.viewport'))

async function visitTheHut(user) {
  await walkTo(HUT_TILE)
  await closeMessage(user)
}

const waitForBothEyes = () => waitMs(2 * EYE_SHOWN_MS)

describe('an object that reveals the map around others', () => {
  test('a visit reveals the tiles within the radius of every eye on the map and none beyond it', async () => {
    const { user } = await setupHutApp()

    await visitTheHut(user)

    expect(isExplored(FARTHEST_FROM_FIRST_EYE)).toBe(true)
    expect(isExplored(JUST_BEYOND_FIRST_EYE)).toBe(false)
    expect(isExplored(FARTHEST_FROM_SECOND_EYE)).toBe(true)
    expect(isExplored(JUST_BEYOND_SECOND_EYE)).toBe(false)
  })

  test('a visit reveals nothing more around the hut itself', async () => {
    const { user } = await setupHutApp()

    await visitTheHut(user)

    expect(isExplored(BESIDE_HUT_OUT_OF_HERO_SIGHT)).toBe(false)
  })

  test('the tiles around the eyes are still explored after a reload', async () => {
    const { user, reload } = await setupHutApp()
    await visitTheHut(user)

    await reload()

    expect(isExplored(FARTHEST_FROM_FIRST_EYE)).toBe(true)
    expect(isExplored(FARTHEST_FROM_SECOND_EYE)).toBe(true)
  })
})

describe('showing the eyes', () => {
  test('the view stays on the hero while the message is open', async () => {
    await setupHutApp()

    await walkTo(HUT_TILE)
    await waitMs(EYE_SHOWN_MS)

    expect(readMessage()).toBe('He tells you of places near and far.')
    expect(getMapViewCentreTile()).toEqual(HUT_TILE)
  })

  test('once the message is closed the view goes to each eye in turn', async () => {
    const { user } = await setupHutApp()

    await visitTheHut(user)

    expect(getMapViewCentreTile()).toEqual(FIRST_EYE_TILE)
    await waitMs(EYE_SHOWN_MS - 1)
    expect(getMapViewCentreTile()).toEqual(FIRST_EYE_TILE)
    await waitMs(1)
    expect(getMapViewCentreTile()).toEqual(SECOND_EYE_TILE)
  })

  test('after the last eye the view goes back to the hero', async () => {
    const { user } = await setupHutApp()
    await visitTheHut(user)

    await waitForBothEyes()

    expect(getMapViewCentreTile()).toEqual(HUT_TILE)
  })

  test("the map doesn't scroll while the eyes are shown", async () => {
    const { user } = await setupHutApp()
    await visitTheHut(user)

    panCamera('ArrowRight', 3)
    expect(getMapViewCentreTile()).toEqual(FIRST_EYE_TILE)

    await holdMouseOverMap(10, 240)
    expect(getMapViewCentreTile()).toEqual(FIRST_EYE_TILE)
  })

  test('End Turn does nothing while the eyes are shown', async () => {
    const { user } = await setupHutApp()
    await visitTheHut(user)
    const dateBefore = getDateInResourceBar().textContent

    await clickEndTurn(user)
    await waitForBothEyes()

    expect(readMessage()).toBeNull()
    expect(getDateInResourceBar().textContent).toBe(dateBefore)
  })

  test('the hero can walk on once the view is back', async () => {
    const { user } = await setupHutApp()
    await visitTheHut(user)
    await waitForBothEyes()

    await walkTo(NOTICE_BOARD_TILE)

    expectHeroAt(NOTICE_BOARD_TILE.x, NOTICE_BOARD_TILE.y)
  })

  test('a second visit shows the eyes again', async () => {
    const { user } = await setupHutApp()
    await visitTheHut(user)
    await waitForBothEyes()
    await walkTo({ x: 11, y: 10 })

    await visitTheHut(user)

    expect(getMapViewCentreTile()).toEqual(FIRST_EYE_TILE)
  })

  test('with no eye on the map the view stays on the hero once the message is closed', async () => {
    const { user } = await setupHutApp({ eyes: [] })

    await visitTheHut(user)

    expect(getMapViewCentreTile()).toEqual(HUT_TILE)
  })

  test("after a reload, closing another message doesn't show the eyes", async () => {
    const { user, reload } = await setupHutApp()
    await visitTheHut(user)
    await waitForBothEyes()
    const { user: userAfterReload } = await reload()

    await walkTo(NOTICE_BOARD_TILE)
    await closeMessage(userAfterReload)

    expect(getMapViewCentreTile()).toEqual(NOTICE_BOARD_TILE)
  })
})

const MAP_SELLER = {
  name: 'Map Seller',
  visits: 'oncePerPlayerOfKind',
  cost: { GOLD_PILE: 700 },
  asksFirst: true,
  reveals: { terrain: 'land' },
  messages: {
    offer: 'A map for 700 gold?',
    tooPoor: 'Come back with 700 gold.',
    visited: 'You have all my maps.'
  }
}
const SEA_MAP_SELLER = {
  ...MAP_SELLER,
  name: 'Sea Map Seller',
  reveals: { terrain: 'water' },
  messages: { ...MAP_SELLER.messages, offer: 'A map of the sea for 700 gold?' }
}
const FIRST_SELLER_TILE = { x: 1, y: 0 }
const BELOW_FIRST_SELLER = { x: 1, y: 1 }
const SECOND_SELLER_TILE = { x: 4, y: 0 }
const FAR_GRASS = { x: 20, y: 0 }
const FAR_LAVA = { x: 21, y: 0 }
const FAR_WATER = { x: 22, y: 0 }
const FAR_ROCK = { x: 23, y: 0 }
const FAR_SUBTERRANEAN = { x: 24, y: 0 }
const SELLER_MAP_WIDTH = 25
const SELLER_MAP_TILES = [
  ...new Array(FAR_LAVA.x).fill(GRASS),
  ...[LAVA, WATER, ROCK, SUBTERRANEAN],
  ...new Array(SELLER_MAP_WIDTH).fill(GRASS)
]

async function setupMapSellersApp({
  firstSeller = 'MAP_SELLER',
  secondSeller = 'MAP_SELLER',
  gold = 1000
} = {}) {
  const optionsWithMapPrice = (price) =>
    aScenario()
      .withFogOfWar(true)
      .withSize(SELLER_MAP_WIDTH, 2)
      .withTiles(SELLER_MAP_TILES)
      .withStartingResources({ GOLD_PILE: gold })
      .withEntities(
        aHero().at(BELOW_FIRST_SELLER.x, BELOW_FIRST_SELLER.y),
        aHero().withId('hero-2').withName('Valeska').at(4, 1),
        aBonusObject()
          .withId('seller-1')
          .withType(firstSeller)
          .at(FIRST_SELLER_TILE.x, FIRST_SELLER_TILE.y),
        aBonusObject()
          .withId('seller-2')
          .withType(secondSeller)
          .at(SECOND_SELLER_TILE.x, SECOND_SELLER_TILE.y)
      )
      .withDefinitions({
        bonusObjects: {
          MAP_SELLER: { ...MAP_SELLER, cost: { GOLD_PILE: price } },
          SEA_MAP_SELLER
        },
        resources: readGameData('resources.json')
      })
      .build()
  const session = {
    eventLog: createMemoryEventLog(),
    loadGameOptions: optionsWithMapPrice(MAP_SELLER.cost.GOLD_PILE)
  }
  const { user } = await setupMovementBehaviorApp(session)
  return {
    user,
    reload: () => setupMovementBehaviorApp(session),
    reloadWithMapPrice: (price) =>
      setupMovementBehaviorApp({
        ...session,
        loadGameOptions: optionsWithMapPrice(price)
      })
  }
}

async function answerTheFirstSeller(user, answer) {
  await walkTo(FIRST_SELLER_TILE)
  await answerMessage(user, answer)
}

describe('an object that sells a map', () => {
  test('buying the map reveals all the land for its price', async () => {
    const { user } = await setupMapSellersApp()

    await answerTheFirstSeller(user, 'Yes')

    expect(isExplored(FAR_GRASS)).toBe(true)
    expect(isExplored(FAR_LAVA)).toBe(true)
    expect(isExplored(FAR_WATER)).toBe(false)
    expect(isExplored(FAR_ROCK)).toBe(false)
    expect(isExplored(FAR_SUBTERRANEAN)).toBe(false)
    expectResourceTotal('Gold', 300)
  })

  test('buying a map of the sea reveals all the water and nothing else', async () => {
    const { user } = await setupMapSellersApp({ firstSeller: 'SEA_MAP_SELLER' })

    await answerTheFirstSeller(user, 'Yes')

    expect(isExplored(FAR_WATER)).toBe(true)
    expect(isExplored(FAR_GRASS)).toBe(false)
    expect(isExplored(FAR_LAVA)).toBe(false)
    expect(isExplored(FAR_ROCK)).toBe(false)
    expect(isExplored(FAR_SUBTERRANEAN)).toBe(false)
  })

  test("a player who bought the land's map can still buy the sea's", async () => {
    const { user } = await setupMapSellersApp({ secondSeller: 'SEA_MAP_SELLER', gold: 1400 })
    await answerTheFirstSeller(user, 'Yes')

    await user.click(getHeroInHeroList('Valeska'))
    await walkTo(SECOND_SELLER_TILE)
    expect(readMessage()).toBe('A map of the sea for 700 gold?')
    await answerMessage(user, 'Yes')

    expect(isExplored(FAR_WATER)).toBe(true)
    expectResourceTotal('Gold', 0)
  })

  test('saying No leaves the map for sale', async () => {
    const { user } = await setupMapSellersApp()

    await answerTheFirstSeller(user, 'No')

    expect(isExplored(FAR_GRASS)).toBe(false)
    expectResourceTotal('Gold', 1000)
    await walkTo(BELOW_FIRST_SELLER)
    await hoverTile(user, FIRST_SELLER_TILE.x, FIRST_SELLER_TILE.y)
    expectStatusBarText('Map Seller (Not visited)')
    await walkTo(FIRST_SELLER_TILE)
    expect(readMessage()).toBe('A map for 700 gold?')
  })

  test("once bought, every object of that kind is sold out for all the player's heroes", async () => {
    const { user } = await setupMapSellersApp()
    await answerTheFirstSeller(user, 'Yes')
    await walkTo(BELOW_FIRST_SELLER)

    await hoverTile(user, FIRST_SELLER_TILE.x, FIRST_SELLER_TILE.y)
    expectStatusBarText('Map Seller (Visited)')
    await hoverTile(user, SECOND_SELLER_TILE.x, SECOND_SELLER_TILE.y)
    expectStatusBarText('Map Seller (Visited)')

    await user.click(getHeroInHeroList('Valeska'))
    await walkTo(SECOND_SELLER_TILE)
    expect(readMessage()).toBe('You have all my maps.')
  })

  test('after a reload the map is still bought', async () => {
    const { user, reload } = await setupMapSellersApp()
    await answerTheFirstSeller(user, 'Yes')

    const { user: userAfterReload } = await reload()

    expect(isExplored(FAR_GRASS)).toBe(true)
    await hoverTile(userAfterReload, SECOND_SELLER_TILE.x, SECOND_SELLER_TILE.y)
    expectStatusBarText('Map Seller (Visited)')
  })

  test('given a map bought before its price changed when the page reloads then the gold is what was left after paying the old price', async () => {
    const { user, reloadWithMapPrice } = await setupMapSellersApp()
    await answerTheFirstSeller(user, 'Yes')

    await reloadWithMapPrice(100)

    expectResourceTotal('Gold', 300)
  })
})

const SHROUD_STONE = {
  name: 'Shroud Stone',
  visits: 'always',
  covers: { radius: 7 },
  messages: { gives: 'A haze covers the land.' }
}
const SHROUD_STONE_TILE = { x: 1, y: 0 }
const COMPUTER_TURN_MS = 2000

const OUT_OF_SIGHT_OF_THE_KNOWN_PILE = 20
const EXPLORED_AWAY_FROM_THE_COVER = 35

const aPile = (id, x) => aResource().withId(id).at(x, 0)

async function setupShroudStoneApp() {
  const { user } = await setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withFogOfWar(true)
      .withSize(60)
      .withEntities(
        aHero().at(2, 0),
        aBonusObject().withType('SHROUD_STONE').at(SHROUD_STONE_TILE.x, SHROUD_STONE_TILE.y),
        aHero().withId('hero-2').ownedBy('blue').at(9, 0),
        aPile('known-pile', 4),
        aPile('pile-1', 13),
        aPile('pile-2', 16),
        aPile('pile-3', 19),
        aPile('pile-4', 21)
      )
      .withDefinitions({
        bonusObjects: { SHROUD_STONE },
        resources: { GOLD_PILE: { name: 'Gold', amount: 100 } }
      })
      .build()
  })
  return {
    user,
    endTurn: async () => {
      await clickEndTurn(user)
      await waitMs(COMPUTER_TURN_MS)
    }
  }
}

async function visitTheShroudStone(user) {
  confirmTileClickByDispatch(SHROUD_STONE_TILE.x, SHROUD_STONE_TILE.y)
  await flushMicrotasks()
  await closeInteractionModal(user)
}

describe('an object that covers the land around it', () => {
  test('a visit leaves the tiles around it explored for the visiting player', async () => {
    const outOfTheHerosSight = { x: 8, y: 0 }
    const { user } = await setupShroudStoneApp()
    confirmTileClickByDispatch(3, 0)
    await flushMicrotasks()

    await visitTheShroudStone(user)

    expect(isExplored(outOfTheHerosSight)).toBe(true)
  })

  test('a blue hero no longer goes for a pile the visit covered', async () => {
    const { user, endTurn } = await setupShroudStoneApp()
    await endTurn()
    expectHeroAt(OUT_OF_SIGHT_OF_THE_KNOWN_PILE, 0, 'hero-2')

    await visitTheShroudStone(user)
    await endTurn()

    expectHeroAt(EXPLORED_AWAY_FROM_THE_COVER, 0, 'hero-2')
    expectResourcePresent('known-pile')
  })
})
