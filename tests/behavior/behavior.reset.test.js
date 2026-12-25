// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { confirmTileClickByDispatch, expectHeroAt } from './adventure-map.utils.js'
import {
  clickResetSession,
  endTurns,
  expectCalendarDate,
  expectMovementPoints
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

describe('reset session behavior', () => {
  test('given persisted progress when player clicks Reset then session is cleared and next boot starts from initial scenario', async () => {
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

    await clickResetSession(firstSession.user)

    expect(reloadCalls).toHaveLength(1)

    await setupMovementBehaviorApp({
      ...sharedOptions,
      envWindow: window
    })

    expectHeroAt(0, 0)
    expectMovementPoints(1500)
  })
  test('given days have passed when player clicks Reset then next boot starts on Month 1, Week 1, Day 1', async () => {
    const eventLog = createMemoryEventLog()
    const { envWindow } = createWindowWithReloadSpy()
    const sharedOptions = { eventLog, loadGameOptions: aScenario().withSize(4).build() }

    const firstSession = await setupMovementBehaviorApp({ ...sharedOptions, envWindow })
    await endTurns(firstSession.user, 8)
    expectCalendarDate({ month: 1, week: 2, day: 2 })

    await clickResetSession(firstSession.user)
    await setupMovementBehaviorApp(sharedOptions)

    expectCalendarDate({ month: 1, week: 1, day: 1 })
  })

  test('given a saved game when player clicks Reset then the saved game is still in the list', async () => {
    const { envWindow } = createWindowWithReloadSpy()
    const sharedOptions = {
      eventLog: createMemoryEventLog(),
      savedGames: createMemorySavedGames(),
      loadGameOptions: aScenario().build()
    }
    const firstSession = await setupMovementBehaviorApp({ ...sharedOptions, envWindow })
    await saveGameAs(firstSession.user, 'Castle')

    await clickResetSession(firstSession.user)
    const { user } = await setupMovementBehaviorApp(sharedOptions)

    await openLoadScreen(user)
    expect(readSavedGamesList()).toEqual(['Castle Month: 1, Week: 1, Day: 1'])
  })
})
