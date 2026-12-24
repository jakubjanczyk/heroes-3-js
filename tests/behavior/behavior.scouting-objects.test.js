// @vitest-environment jsdom
import { fireEvent } from '@testing-library/dom'
import { describe, expect, test } from 'vitest'
import {
  confirmTileClickByDispatch,
  expectHeroAt,
  getMapViewCentreTile,
  holdMouseOverMap,
  isTileExplored,
  panCamera
} from './adventure-map.utils.js'
import {
  clickEndTurn,
  closeInteractionModal,
  getDateInResourceBar,
  readMessage
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import { aBonusObject, aHero, aScenario } from './builders.js'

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
