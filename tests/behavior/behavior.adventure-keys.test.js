// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { clickTile, expectHeroAt } from './adventure-map.utils.js'
import {
  clickEndTurn,
  END_TURN_REMINDER,
  expectCalendarDate,
  getSleepHeroButton,
  openSystemOptions,
  queryAdventureOptions,
  querySystemOptions,
  readMessage,
  readSelectedHeroInHeroList
} from './adventure-panels.utils.js'
import { holdKey, pressKey, readGameData, setupMovementBehaviorApp, waitMs } from './app.utils.js'
import { aHero, aResource, aScenario } from './builders.js'
import { querySpellBook } from './spell-book.utils.js'

const STEP_MS = 100
const DURING_A_WALK = STEP_MS + STEP_MS / 2
const LONG_ENOUGH_TO_FINISH_ANY_WALK = 20 * STEP_MS
const ROUTE_END = { x: 5, y: 0 }
const GAME_DEFINITIONS = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  resources: readGameData('resources.json'),
  spells: readGameData('spells.json')
}

const CHRISTIAN = () => aHero().withId('hero-1').withName('Sir Christian').at(0, 0)
const VALESKA = () => aHero().withId('hero-2').withName('Valeska').at(0, 2)

const aMapWith = (...entities) =>
  aScenario()
    .withSize(20, 3)
    .withEntities(...entities)
    .withDefinitions(GAME_DEFINITIONS)

async function setupApp(scenario = aMapWith(CHRISTIAN())) {
  return setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    movementStepDelayMs: STEP_MS
  })
}

describe('adventure map keys behavior', () => {
  test('given the only hero sleeps when the player presses E then the next day starts', async () => {
    const { user } = await setupApp()
    await user.click(getSleepHeroButton())

    await pressKey(user, 'e')

    expectCalendarDate({ month: 1, week: 1, day: 2 })
  })

  test('given a hero can still move when the player presses E then it asks whether to end the turn', async () => {
    const { user } = await setupApp()

    await pressKey(user, 'e')

    expect(readMessage()).toBe(END_TURN_REMINDER)
  })

  test('given two heroes when the player presses H then the next hero is selected', async () => {
    const { user } = await setupApp(aMapWith(CHRISTIAN(), VALESKA()))

    await pressKey(user, 'h')

    expect(readSelectedHeroInHeroList()).toEqual(['Valeska'])
  })

  test('given a planned route when the player presses M then the hero walks to its end', async () => {
    const { user } = await setupApp()
    await clickTile(user, ROUTE_END.x, ROUTE_END.y)

    await pressKey(user, 'm')
    await waitMs(LONG_ENOUGH_TO_FINISH_ANY_WALK)

    expectHeroAt(ROUTE_END.x, ROUTE_END.y)
  })

  test('given no planned route when the player presses M then the hero stays', async () => {
    const { user } = await setupApp()

    await pressKey(user, 'm')
    await waitMs(LONG_ENOUGH_TO_FINISH_ANY_WALK)

    expectHeroAt(0, 0)
  })

  test('given a planned route when the player holds M down then the hero walks to its end', async () => {
    const { user } = await setupApp()
    await clickTile(user, ROUTE_END.x, ROUTE_END.y)

    await holdKey('m')
    await waitMs(LONG_ENOUGH_TO_FINISH_ANY_WALK)

    expectHeroAt(ROUTE_END.x, ROUTE_END.y)
  })

  test('given a hero with a spell book when the player presses C then the spell book opens', async () => {
    const { user } = await setupApp(aMapWith(CHRISTIAN().withSpellBook(true)))

    await pressKey(user, 'c')

    expect(querySpellBook()).toBeTruthy()
  })

  test('given the map when the player presses A then Adventure options open', async () => {
    const { user } = await setupApp()

    await pressKey(user, 'a')

    expect(queryAdventureOptions()).toBeTruthy()
  })

  test('given the map when the player presses O then System options open', async () => {
    const { user } = await setupApp()

    await pressKey(user, 'o')

    expect(querySystemOptions()).toBeTruthy()
  })

  test('given a window is open over the map when the player presses E then the day stays the same', async () => {
    const { user } = await setupApp()
    await user.click(getSleepHeroButton())
    await openSystemOptions(user)

    await pressKey(user, 'e')

    expectCalendarDate({ month: 1, week: 1, day: 1 })
  })

  test('given a blue hero walks in its own turn when the player presses E then the game does not ask to end the turn', async () => {
    const { user } = await setupApp(
      aMapWith(
        CHRISTIAN(),
        aHero().withId('hero-2').ownedBy('blue').at(5, 2),
        aResource().withId('pile').at(12, 2)
      )
    )
    await clickEndTurn(user)
    await waitMs(DURING_A_WALK)

    await pressKey(user, 'e')

    expect(readMessage()).not.toBe(END_TURN_REMINDER)
  })
})
