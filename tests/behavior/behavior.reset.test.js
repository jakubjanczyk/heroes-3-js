// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { confirmTileClickByDispatch, expectHeroAt } from './adventure-map.utils.js'
import {
  answerMessage,
  clickRestartScenario,
  endTurns,
  expectCalendarDate,
  expectMovementPoints,
  querySystemOptions,
  readMessage,
  readMessageButtons,
  restartScenario
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  createWindowWithReloadSpy,
  flushMicrotasks,
  setupMovementBehaviorApp
} from './app.utils.js'
import { aScenario } from './builders.js'
import {
  createMemorySavedGames,
  openLoadScreen,
  readSavedGamesList,
  saveGameAs
} from './saved-games.utils.js'

const RESTART_QUESTION = 'Are you sure you want to restart? (Your current game will be lost)'

describe('restart scenario behavior', () => {
  test('given System Options when the player clicks Restart Scenario then they close and it asks whether to restart', async () => {
    const { user } = await setupMovementBehaviorApp()

    await clickRestartScenario(user)

    expect(querySystemOptions()).toBeNull()
    expect(readMessage()).toBe(RESTART_QUESTION)
    expect(readMessageButtons()).toEqual(['Yes', 'No'])
  })

  test('given the restart question when the player answers No then the current game goes on', async () => {
    const { envWindow, reloadCalls } = createWindowWithReloadSpy()
    const sharedOptions = {
      eventLog: createMemoryEventLog(),
      loadGameOptions: aScenario().withSize(4).build()
    }
    const { user } = await setupMovementBehaviorApp({ ...sharedOptions, envWindow })
    confirmTileClickByDispatch(2, 0)
    await flushMicrotasks()

    await clickRestartScenario(user)
    await answerMessage(user, 'No')

    expect(readMessage()).toBeNull()
    expect(reloadCalls).toHaveLength(0)
    await setupMovementBehaviorApp(sharedOptions)
    expectHeroAt(2, 0)
    expectMovementPoints(1300)
  })

  test('given the restart question when the player answers Yes then the next boot starts from the initial scenario', async () => {
    const eventLog = createMemoryEventLog()
    const { envWindow, reloadCalls } = createWindowWithReloadSpy()

    const sharedOptions = {
      eventLog,
      envWindow,
      loadGameOptions: aScenario().withSize(4).build()
    }

    const firstSession = await setupMovementBehaviorApp(sharedOptions)
    confirmTileClickByDispatch(2, 0)
    await flushMicrotasks()

    expectHeroAt(2, 0)
    expectMovementPoints(1300)

    await restartScenario(firstSession.user)

    expect(reloadCalls).toHaveLength(1)

    await setupMovementBehaviorApp({
      ...sharedOptions,
      envWindow: window
    })

    expectHeroAt(0, 0)
    expectMovementPoints(1500)
  })

  test('given days have passed when the player restarts then the next boot starts on Month 1, Week 1, Day 1', async () => {
    const eventLog = createMemoryEventLog()
    const { envWindow } = createWindowWithReloadSpy()
    const sharedOptions = { eventLog, loadGameOptions: aScenario().withSize(4).build() }

    const firstSession = await setupMovementBehaviorApp({ ...sharedOptions, envWindow })
    await endTurns(firstSession.user, 8)
    expectCalendarDate({ month: 1, week: 2, day: 2 })

    await restartScenario(firstSession.user)
    await setupMovementBehaviorApp(sharedOptions)

    expectCalendarDate({ month: 1, week: 1, day: 1 })
  })

  test('given a saved game when the player restarts then the saved game is still in the list', async () => {
    const { envWindow } = createWindowWithReloadSpy()
    const sharedOptions = {
      eventLog: createMemoryEventLog(),
      savedGames: createMemorySavedGames(),
      loadGameOptions: aScenario().build()
    }
    const firstSession = await setupMovementBehaviorApp({ ...sharedOptions, envWindow })
    await saveGameAs(firstSession.user, 'Castle')

    await restartScenario(firstSession.user)
    const { user } = await setupMovementBehaviorApp(sharedOptions)

    await openLoadScreen(user)
    expect(readSavedGamesList()).toEqual(['Castle Month: 1, Week: 1, Day: 1'])
  })
})
