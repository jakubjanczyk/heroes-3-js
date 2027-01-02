// @vitest-environment jsdom
import { beforeEach, describe, expect, test } from 'vitest'

import {
  clickTile,
  expectHeroAt,
  getHeroEntity,
  getMapViewCentreTile,
  holdMouseOverMap
} from './adventure-map.utils.js'
import { clickEndTurn, openSystemOptions } from './adventure-panels.utils.js'
import { setupMovementBehaviorApp, waitMs } from './app.utils.js'
import { aHero, aResource, aScenario } from './builders.js'
import { pickSpeed, readPickedSpeeds } from './map-speeds.utils.js'

const HERO_SPEED = 'Hero Speed'
const MAP_SCROLL_SPEED = 'Map Scroll Speed'

const WALK_STEP_MS = 200
const ROUTE_STEPS = 4
const ROUTE_END = { x: ROUTE_STEPS, y: 0 }
const MOMENT_MS = 10

const MAP_CENTRE = { x: 100, y: 20 }
const LEFT_EDGE = { x: 0, y: 350 }
const SCROLLING_MS = 1000

const aRowScenario = () => aScenario().withSize(20, 3).withEntities(aHero().at(0, 0))

const aScenarioWithBlueWalking = () =>
  aScenario()
    .withSize(20, 3)
    .withEntities(
      aHero().at(0, 0),
      aHero().withId('hero-2').ownedBy('blue').at(5, 2),
      aResource().withId('pile').at(12, 2)
    )

const aWideScenario = () =>
  aScenario().withSize(200, 40).withEntities(aHero().at(MAP_CENTRE.x, MAP_CENTRE.y))

const openGame = (scenario) =>
  setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    movementStepDelayMs: WALK_STEP_MS,
    viewportSize: { width: 1000, height: 700 }
  })

async function startWalkToRouteEnd(user) {
  await clickTile(user, ROUTE_END.x, ROUTE_END.y)
  await clickTile(user, ROUTE_END.x, ROUTE_END.y)
}

async function expectWalkToTake(durationMs) {
  await waitMs(durationMs - MOMENT_MS)
  expect(Number(getHeroEntity().dataset.tileX)).toBeLessThan(ROUTE_END.x)
  await waitMs(2 * MOMENT_MS)
  expectHeroAt(ROUTE_END.x, ROUTE_END.y)
}

async function readTilesScrolledAtEdge() {
  const before = getMapViewCentreTile().x
  await holdMouseOverMap(LEFT_EDGE.x, LEFT_EDGE.y)
  await waitMs(SCROLLING_MS)
  return before - getMapViewCentreTile().x
}

async function readTilesScrolledAt(speed) {
  const { user } = await openGame(aWideScenario())
  await pickSpeed(user, MAP_SCROLL_SPEED, speed)
  return readTilesScrolledAtEdge()
}

beforeEach(() => {
  window.localStorage.clear()
})

describe('map speeds behavior', () => {
  describe('Hero Speed', () => {
    test('given a first visit when the player opens System options then Hero Speed is Walk', async () => {
      const { user } = await openGame(aRowScenario())

      await openSystemOptions(user)

      expect(readPickedSpeeds(HERO_SPEED)).toEqual(['Walk'])
    })

    test.each([
      { speed: 'Canter', share: 'half', stepMs: 100 },
      { speed: 'Gallop', share: 'a quarter', stepMs: 50 }
    ])('given Hero Speed is $speed when the hero walks then the walk takes $share of the time it takes at Walk', async ({
      speed,
      stepMs
    }) => {
      const { user } = await openGame(aRowScenario())
      await pickSpeed(user, HERO_SPEED, speed)

      await startWalkToRouteEnd(user)

      await expectWalkToTake(ROUTE_STEPS * stepMs)
    })

    test('given Hero Speed is Jump when the player moves the hero then they are at the end of the route at once', async () => {
      const { user } = await openGame(aRowScenario())
      await pickSpeed(user, HERO_SPEED, 'Jump')

      await startWalkToRouteEnd(user)

      expectHeroAt(ROUTE_END.x, ROUTE_END.y)
    })

    test('given Hero Speed is Gallop when a blue hero walks in sight then it walks no faster', async () => {
      const { user } = await openGame(aScenarioWithBlueWalking())
      await pickSpeed(user, HERO_SPEED, 'Gallop')

      await clickEndTurn(user)
      await waitMs(2.5 * WALK_STEP_MS)

      expectHeroAt(7, 2, 'hero-2')
    })

    test('given the player picked Gallop when the page reloads then the hero walks at Gallop', async () => {
      const { user } = await openGame(aRowScenario())
      await pickSpeed(user, HERO_SPEED, 'Gallop')

      const { user: userAfterReload } = await openGame(aRowScenario())
      await startWalkToRouteEnd(userAfterReload)

      await expectWalkToTake(ROUTE_STEPS * 50)
    })
  })

  describe('Map Scroll Speed', () => {
    test('given a first visit when the player opens System options then Map Scroll Speed is Medium', async () => {
      const { user } = await openGame(aRowScenario())

      await openSystemOptions(user)

      expect(readPickedSpeeds(MAP_SCROLL_SPEED)).toEqual(['Medium'])
    })

    test('given Map Scroll Speed is Slow when the mouse stays at the map edge then the map scrolls less than at Medium in the same time', async () => {
      const atMedium = await readTilesScrolledAt('Medium')

      const atSlow = await readTilesScrolledAt('Slow')

      expect(atSlow).toBeGreaterThan(0)
      expect(atSlow).toBeLessThan(atMedium)
    })

    test('given Map Scroll Speed is Fast when the mouse stays at the map edge then the map scrolls more than at Medium in the same time', async () => {
      const atMedium = await readTilesScrolledAt('Medium')

      const atFast = await readTilesScrolledAt('Fast')

      expect(atFast).toBeGreaterThan(atMedium)
    })

    test('given the player picked Fast when the page reloads then Map Scroll Speed is Fast', async () => {
      const { user } = await openGame(aRowScenario())
      await pickSpeed(user, MAP_SCROLL_SPEED, 'Fast')

      const { user: userAfterReload } = await openGame(aRowScenario())
      await openSystemOptions(userAfterReload)

      expect(readPickedSpeeds(MAP_SCROLL_SPEED)).toEqual(['Fast'])
    })
  })
})
