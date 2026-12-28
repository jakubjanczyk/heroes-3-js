// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest'
import {
  confirmTileClickByDispatch,
  expectHeroAt,
  getMapViewCentreTile,
  panCamera
} from './adventure-map.utils.js'
import {
  answerMessage,
  clickEndTurn,
  clickEndTurnButton,
  endTurns,
  expectCalendarDate,
  expectResourceTotal,
  queryGameEndWindow,
  queryKingdomOverview,
  readMessage
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  createWindowWithReloadSpy,
  flushMicrotasks,
  pressKey,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import { aHero, aResource, aScenario } from './builders.js'
import {
  answerSavedGamesQuestion,
  clickDelete,
  clickLoad,
  clickSave,
  closeSavedGamesScreen,
  createMemorySavedGames,
  deletePickedGame,
  getAutosaveButton,
  getDeleteButton,
  getLoadButton,
  getNameField,
  getSaveButton,
  loadGame,
  openLoadScreen,
  openLoadScreenFromDefeated,
  openSaveScreen,
  overwriteGame,
  pickSavedGame,
  pressCtrlDelete,
  queryGameEndLoadButton,
  queryLoadScreen,
  querySaveScreen,
  readSavedGameDetail,
  readSavedGamesList,
  saveGameAs,
  toggleAutosave,
  typeName
} from './saved-games.utils.js'

afterEach(() => {
  window.localStorage.clear()
})

const LOAD_QUESTION = 'Are you sure you want to load a new game? (Your current game will be lost)'
const STEP_MS = 100
const SLOW_READ_MS = 5000
const LONGER_THAN_THE_WALK_MS = 2000

async function walkTo(x, y) {
  confirmTileClickByDispatch(x, y)
  await flushMicrotasks()
}

// `reload` starts the app again on the same browser storage, as reloading the page does.
async function startGame({ scenario = aScenario(), savedGames, ...options } = {}) {
  const { envWindow, reloadCalls } = createWindowWithReloadSpy()
  const appOptions = {
    loadGameOptions: scenario.build(),
    eventLog: createMemoryEventLog(),
    savedGames: savedGames ?? createMemorySavedGames(),
    envWindow,
    ...options
  }
  const reload = async () => (await setupMovementBehaviorApp(appOptions)).user

  return { user: await reload(), reload, reloadCalls }
}

describe('saving a game', () => {
  test('given the adventure map when the player picks Save Game in System options then the save screen opens', async () => {
    const { user } = await startGame()

    await openSaveScreen(user)

    expect(querySaveScreen()).toBeTruthy()
  })

  test('given nothing is saved yet when the save screen opens then the name is NEWGAME', async () => {
    const { user } = await startGame()

    await openSaveScreen(user)

    expect(getNameField().value).toBe('NEWGAME')
  })

  test("given saved games when the save screen opens then the name is the newest save's", async () => {
    const { user } = await startGame()
    await saveGameAs(user, 'Older')
    await waitMs(1000)
    await saveGameAs(user, 'Newer')

    await openSaveScreen(user)

    expect(getNameField().value).toBe('Newer')
  })

  test('given a name when the player clicks Save then a message says the game was saved and the map is back', async () => {
    const { user } = await startGame()
    await openSaveScreen(user)
    await typeName(user, 'First steps')

    await clickSave(user)

    expect(readMessage()).toBe('First steps saved successfully.')
    expect(querySaveScreen()).toBeNull()
  })

  test('given the name field when the player presses Enter then the game is saved', async () => {
    const { user } = await startGame()
    await openSaveScreen(user)
    await typeName(user, 'First steps')

    await pressKey(user, '{Enter}')
    await flushMicrotasks()

    expect(readMessage()).toBe('First steps saved successfully.')
  })

  test('given a name of spaces only when the save screen is open then Save is greyed out', async () => {
    const { user } = await startGame()
    await openSaveScreen(user)

    await typeName(user, '   ')

    expect(getSaveButton().disabled).toBe(true)
  })

  test('given saved games when the player picks one in the list then its name is in the field', async () => {
    const { user } = await startGame()
    await saveGameAs(user, 'Older')
    await waitMs(1000)
    await saveGameAs(user, 'Newer')
    await openSaveScreen(user)

    await pickSavedGame(user, 'Older')

    expect(getNameField().value).toBe('Older')
  })

  test.each([
    'Castle',
    'CASTLE'
  ])('given a game saved as Castle when the player saves as %s then the game asks whether to overwrite it', async (name) => {
    const { user } = await startGame()
    await saveGameAs(user, 'Castle')
    await openSaveScreen(user)
    await typeName(user, name)

    await clickSave(user)

    expect(readMessage()).toBe(`${name} exists.  Overwrite?`)
  })

  test('given the overwrite question when the player answers Yes then the old save is replaced', async () => {
    const { user } = await startGame()
    await saveGameAs(user, 'Castle')
    await clickEndTurn(user)
    await waitMs(1000)

    await overwriteGame(user, 'CASTLE')

    await openLoadScreen(user)
    expect(readSavedGamesList()).toEqual([
      'CASTLE Month: 1, Week: 1, Day: 2',
      'AUTOSAVE Month: 1, Week: 1, Day: 1'
    ])
  })

  test('given the overwrite question when the player answers No then the old save is kept', async () => {
    const { user } = await startGame()
    await saveGameAs(user, 'Castle')
    await waitMs(1000)
    await clickEndTurn(user)
    await openSaveScreen(user)
    await clickSave(user)

    await answerSavedGamesQuestion(user, 'No')

    expect(querySaveScreen()).toBeTruthy()
    expect(readSavedGamesList()).toEqual([
      'AUTOSAVE Month: 1, Week: 1, Day: 1',
      'Castle Month: 1, Week: 1, Day: 1'
    ])
  })

  test('given the overwrite question when the player presses Escape then the save screen stays open', async () => {
    const { user } = await startGame()
    await saveGameAs(user, 'Castle')
    await openSaveScreen(user)
    await clickSave(user)

    document.querySelector('dialog[open] button').focus()
    await pressKey(user, '{Escape}')

    expect(querySaveScreen()).toBeTruthy()
  })

  test('given the browser cannot store the game when the player saves then a message says so', async () => {
    const savedGames = {
      ...createMemorySavedGames(),
      save: () => Promise.reject(new Error('The storage is full'))
    }
    const { user } = await startGame({ savedGames })
    await openSaveScreen(user)
    await typeName(user, 'Castle')

    await clickSave(user)

    expect(readMessage()).toBe('Could not save game as "Castle".')
    expect(querySaveScreen()).toBeTruthy()
  })

  test('given the saves cannot be read when the save screen opens then a message says so and nothing can be saved', async () => {
    const savedGames = {
      ...createMemorySavedGames(),
      list: () => Promise.reject(new Error('The storage is gone'))
    }
    const { user } = await startGame({ savedGames })

    await openSaveScreen(user)

    expect(readMessage()).toBe('Could not read the saved games.')
    await answerSavedGamesQuestion(user, 'OK')
    await typeName(user, 'Castle')
    expect(getSaveButton().disabled).toBe(true)
  })

  test('given the saves are still being read when the player types a name then it can be saved only once they are', async () => {
    const memorySavedGames = createMemorySavedGames()
    const savedGames = {
      ...memorySavedGames,
      async list() {
        await new Promise((resolve) => setTimeout(resolve, SLOW_READ_MS))
        return memorySavedGames.list()
      }
    }
    await memorySavedGames.save({ name: 'Castle', turnNumber: 1, scenarioName: '', facts: [] })
    await waitMs(1000)
    await memorySavedGames.save({ name: 'Newer', turnNumber: 1, scenarioName: '', facts: [] })
    const { user } = await startGame({ savedGames })
    await openSaveScreen(user)

    await typeName(user, 'Castle')

    expect(getSaveButton().disabled).toBe(true)
    await waitMs(SLOW_READ_MS)
    expect(getNameField().value).toBe('Castle')
    await clickSave(user)
    expect(readMessage()).toBe('Castle exists.  Overwrite?')
  })

  test('given the save screen when the player closes it then nothing is saved', async () => {
    const { user } = await startGame()
    await openSaveScreen(user)

    await closeSavedGamesScreen(user)

    expect(querySaveScreen()).toBeNull()
    await openLoadScreen(user)
    expect(readSavedGamesList()).toEqual([])
  })
})

describe('loading a game', () => {
  test('given the adventure map when the player picks Load Game in System options then the load screen opens', async () => {
    const { user } = await startGame()

    await openLoadScreen(user)

    expect(queryLoadScreen()).toBeTruthy()
  })

  test('given games saved on different days when the load screen opens then it lists them with their dates, the newest first', async () => {
    const { user } = await startGame()
    await saveGameAs(user, 'Zebra')
    await endTurns(user, 1)
    await waitMs(1000)
    await saveGameAs(user, 'Apple')
    await waitMs(1000)
    await endTurns(user, 1)
    await waitMs(1000)
    await saveGameAs(user, 'Mango')

    await openLoadScreen(user)

    expect(readSavedGamesList()).toEqual([
      'Mango Month: 1, Week: 1, Day: 3',
      'AUTOSAVE Month: 1, Week: 1, Day: 2',
      'Apple Month: 1, Week: 1, Day: 2',
      'Zebra Month: 1, Week: 1, Day: 1'
    ])
  })

  test('given saved games when the player picks one then its scenario, in-game date and saving time are shown', async () => {
    const { user } = await startGame({ scenario: aScenario().withName('The Lost Isle') })
    vi.setSystemTime(new Date(2026, 4, 3, 14, 5))
    await saveGameAs(user, 'Older')
    await endTurns(user, 1)
    vi.setSystemTime(new Date(2026, 4, 4, 9, 30))
    await saveGameAs(user, 'Newer')
    await openLoadScreen(user)

    await pickSavedGame(user, 'Older')

    expect(readSavedGameDetail('Scenario Name:')).toBe('The Lost Isle')
    expect(readSavedGameDetail('Date:')).toBe('Month: 1, Week: 1, Day: 1')
    expect(readSavedGameDetail('Saved:')).toBe('3 May 2026, 14:05')
  })

  test('given nothing is saved when the load screen opens then Load is greyed out', async () => {
    const { user } = await startGame()

    await openLoadScreen(user)

    expect(getLoadButton().disabled).toBe(true)
  })

  test('given a picked game when the player clicks Load then the game asks first', async () => {
    const { user, reloadCalls } = await startGame()
    await saveGameAs(user, 'Castle')
    await openLoadScreen(user)

    await clickLoad(user)

    expect(readMessage()).toBe(LOAD_QUESTION)
    expect(reloadCalls).toHaveLength(0)
  })

  test('given the load question when the player answers No then the current game goes on', async () => {
    const { user, reload, reloadCalls } = await startGame()
    await saveGameAs(user, 'Castle')
    await walkTo(2, 0)
    await openLoadScreen(user)
    await clickLoad(user)

    await answerSavedGamesQuestion(user, 'No')

    expect(reloadCalls).toHaveLength(0)
    await reload()
    expectHeroAt(2, 0)
  })

  test('given a saved game when the player loads it later then the hero, resources and day are as saved', async () => {
    const { user, reload, reloadCalls } = await startGame({
      scenario: aScenario()
        .withStartingResources({ GOLD_PILE: 1000 })
        .withDefinitions({ resources: readGameData('resources.json') })
        .withEntities(aHero(), aResource().at(4, 0))
    })
    await walkTo(2, 0)
    await endTurns(user, 1)
    await saveGameAs(user, 'Castle')
    await walkTo(4, 0)
    await endTurns(user, 1)
    expectResourceTotal('Gold', 1100)

    await loadGame(user, 'Castle')

    expect(reloadCalls).toHaveLength(1)
    await reload()
    expectHeroAt(2, 0)
    expectResourceTotal('Gold', 1000)
    expectCalendarDate({ month: 1, week: 1, day: 2 })
  })

  test('given a loaded game when the player plays on then what they did is still there after a reload', async () => {
    const { user, reload } = await startGame()
    await walkTo(1, 0)
    await saveGameAs(user, 'Castle')
    await walkTo(2, 0)
    await loadGame(user, 'Castle')
    await reload()

    await walkTo(3, 0)

    await reload()
    expectHeroAt(3, 0)
  })

  test('given a loaded game played on when the player loads the save again then it is as it was saved', async () => {
    const { user, reload } = await startGame()
    await walkTo(1, 0)
    await saveGameAs(user, 'Castle')
    await loadGame(user, 'Castle')
    const userAfterLoading = await reload()
    await walkTo(3, 0)

    await loadGame(userAfterLoading, 'Castle')

    await reload()
    expectHeroAt(1, 0)
  })

  test("given a walking hero when the player loads a game then none of the walk's steps are in it", async () => {
    const { user, reload } = await startGame({ movementStepDelayMs: STEP_MS })
    await saveGameAs(user, 'Castle')
    confirmTileClickByDispatch(5, 0)
    await waitMs(STEP_MS * 1.5)

    await loadGame(user, 'Castle')
    await waitMs(LONGER_THAN_THE_WALK_MS)

    await reload()
    expectHeroAt(0, 0)
  })

  test('given the load screen when the player presses Escape then the current game goes on', async () => {
    const { user } = await startGame()
    await openLoadScreen(user)

    await pressKey(user, '{Escape}')

    expect(queryLoadScreen()).toBeNull()
    await walkTo(2, 0)
    expectHeroAt(2, 0)
  })

  test('given a save that cannot be read when the player loads it then a message says so and the current game goes on', async () => {
    const savedGames = {
      ...createMemorySavedGames(),
      read: () => Promise.reject(new Error('The storage is gone'))
    }
    const { user, reloadCalls } = await startGame({ savedGames })
    await saveGameAs(user, 'Castle')

    await loadGame(user, 'Castle')

    expect(readMessage()).toBe('Could not load game "Castle".')
    expect(reloadCalls).toHaveLength(0)
    await answerSavedGamesQuestion(user, 'OK')
    await closeSavedGamesScreen(user)
    await walkTo(2, 0)
    expectHeroAt(2, 0)
  })
})

describe('deleting a saved game', () => {
  async function startWithSaves(names, options) {
    const game = await startGame(options)
    for (const name of names) {
      await saveGameAs(game.user, name)
      await waitMs(1000)
    }
    return game
  }

  test('given a picked game when the player clicks Delete then it asks whether to delete it, by name', async () => {
    const { user } = await startWithSaves(['Castle', 'Newer'])
    await openLoadScreen(user)
    await pickSavedGame(user, 'Castle')

    await clickDelete(user)

    expect(readMessage()).toBe('Are you sure you want to delete Castle?')
  })

  test('given the delete question when the player answers Yes then the game is gone from the list', async () => {
    const { user } = await startWithSaves(['Castle', 'Newer'])
    await openLoadScreen(user)
    await pickSavedGame(user, 'Castle')
    await clickDelete(user)

    await answerSavedGamesQuestion(user, 'Yes')

    expect(readSavedGamesList()).toEqual(['Newer Month: 1, Week: 1, Day: 1'])
  })

  test('given the delete question when the player answers No then the game is still in the list', async () => {
    const { user } = await startWithSaves(['Castle'])
    await openLoadScreen(user)
    await clickDelete(user)

    await answerSavedGamesQuestion(user, 'No')

    expect(readSavedGamesList()).toEqual(['Castle Month: 1, Week: 1, Day: 1'])
  })

  test('given the load screen when the player deletes the picked game then the newest one left is picked', async () => {
    const { user } = await startWithSaves(['Oldest', 'Middle', 'Newest'])
    await openLoadScreen(user)
    await pickSavedGame(user, 'Newest')

    await deletePickedGame(user)

    await clickDelete(user)
    expect(readMessage()).toBe('Are you sure you want to delete Middle?')
  })

  test('given the save screen when the player deletes the only save then the name is NEWGAME', async () => {
    const { user } = await startWithSaves(['Castle'])
    await openSaveScreen(user)
    await typeName(user, 'castle')

    await deletePickedGame(user)

    expect(getNameField().value).toBe('NEWGAME')
  })

  test('given nothing is saved when the load screen opens then Delete is greyed out', async () => {
    const { user } = await startGame()

    await openLoadScreen(user)

    expect(getDeleteButton().disabled).toBe(true)
  })

  test('given the save screen when the player types a name nothing is saved under then Delete is greyed out', async () => {
    const { user } = await startWithSaves(['Castle'])
    await openSaveScreen(user)

    await typeName(user, 'Tower')

    expect(getDeleteButton().disabled).toBe(true)
  })

  test('given a picked game when the player presses Ctrl+Delete then it asks whether to delete it', async () => {
    const { user } = await startWithSaves(['Castle', 'Newer'])
    await openLoadScreen(user)
    await pickSavedGame(user, 'Castle')

    await pressCtrlDelete(user)

    expect(readMessage()).toBe('Are you sure you want to delete Castle?')
  })

  test('given the name field holds the name of a save when the player presses Ctrl+Delete in it then it asks whether to delete that save', async () => {
    const { user } = await startWithSaves(['Castle', 'Newer'])
    await openSaveScreen(user)
    await typeName(user, 'castle')

    await pressCtrlDelete(user)

    expect(readMessage()).toBe('Are you sure you want to delete Castle?')
  })

  test('given a deleted game when the player presses Ctrl+Delete again then it asks about the next one', async () => {
    const { user } = await startWithSaves(['Castle', 'Newer'])
    await openLoadScreen(user)
    await pickSavedGame(user, 'Newer')
    await pressCtrlDelete(user)
    await answerSavedGamesQuestion(user, 'Yes')

    await pressCtrlDelete(user)

    expect(readMessage()).toBe('Are you sure you want to delete Castle?')
  })

  test('given a game loaded from a save when the player deletes that save then the current game is still there after a reload', async () => {
    const { user, reload } = await startGame()
    await walkTo(2, 0)
    await saveGameAs(user, 'Castle')
    await loadGame(user, 'Castle')
    const loadedUser = await reload()
    await openLoadScreen(loadedUser)

    await deletePickedGame(loadedUser)

    expect(readSavedGamesList()).toEqual([])
    await reload()
    expectHeroAt(2, 0)
  })

  test('given the browser cannot delete the save when the player deletes it then a message says so and the game is still in the list', async () => {
    const savedGames = {
      ...createMemorySavedGames(),
      remove: () => Promise.reject(new Error('The storage is gone'))
    }
    const { user } = await startWithSaves(['Castle'], { savedGames })
    await openLoadScreen(user)

    await deletePickedGame(user)

    expect(readMessage()).toBe('Could not delete game "Castle".')
    expect(readSavedGamesList()).toEqual(['Castle Month: 1, Week: 1, Day: 1'])
  })
})

describe('loading when the browser does not keep the current game', () => {
  test('given a saved game when the player loads it then a message says it could not be loaded and the current game goes on', async () => {
    const eventLog = { ...createMemoryEventLog(), isStored: () => false }
    const { user, reloadCalls } = await startGame({ eventLog })
    await saveGameAs(user, 'Castle')

    await loadGame(user, 'Castle')

    expect(readMessage()).toBe('Could not load game "Castle".')
    expect(reloadCalls).toHaveLength(0)
  })
})

describe('keys while a saved games screen is open', () => {
  test("given the name field when the player types a letter of an adventure map button then the button isn't pressed", async () => {
    const { user } = await startGame()
    await openSaveScreen(user)

    await typeName(user, 'Knight')

    expect(getNameField().value).toBe('Knight')
    expect(queryKingdomOverview()).toBeNull()
  })

  test('given the save screen when the player presses arrow keys then the map does not scroll', async () => {
    const { user } = await startGame({
      scenario: aScenario().withSize(60, 40).withEntities(aHero().at(20, 15)),
      viewportSize: { width: 1000, height: 700 }
    })
    await openSaveScreen(user)

    panCamera('ArrowRight', 20)

    expect(getMapViewCentreTile()).toEqual({ x: 20, y: 15 })
  })
})

const COMPUTER_TURN_MS = 2000

async function loseByTimeLimit(user) {
  await clickEndTurn(user)
  await answerMessage(user, 'OK')
}

describe('autosave', () => {
  test('given the player ends their turn then AUTOSAVE is saved silently for that day', async () => {
    const { user } = await startGame()

    await clickEndTurn(user)

    expect(readMessage()).toBeNull()
    await openLoadScreen(user)
    expect(readSavedGamesList()).toEqual(['AUTOSAVE Month: 1, Week: 1, Day: 1'])
  })

  test('given the player moved before ending their turn when they load AUTOSAVE later then the hero, resources and day are as right before the turn ended', async () => {
    const { user, reload } = await startGame({
      scenario: aScenario()
        .withStartingResources({ GOLD_PILE: 1000 })
        .withDefinitions({ resources: readGameData('resources.json') })
        .withEntities(aHero(), aResource().at(4, 0))
    })
    await walkTo(2, 0)
    await clickEndTurn(user)
    await walkTo(4, 0)
    expectResourceTotal('Gold', 1100)
    expectCalendarDate({ month: 1, week: 1, day: 2 })

    await loadGame(user, 'AUTOSAVE')

    await reload()
    expectHeroAt(2, 0)
    expectResourceTotal('Gold', 1000)
    expectCalendarDate({ month: 1, week: 1, day: 1 })
  })

  test('given the player ends another turn then AUTOSAVE is replaced with the newer day', async () => {
    const { user } = await startGame()
    await clickEndTurn(user)

    await clickEndTurn(user)

    await openLoadScreen(user)
    expect(readSavedGamesList()).toEqual(['AUTOSAVE Month: 1, Week: 1, Day: 2'])
  })

  test('given a hero may still move when the player answers No to the end-turn reminder then AUTOSAVE is not written', async () => {
    const { user } = await startGame()
    await clickEndTurnButton(user)

    await answerMessage(user, 'No')

    await openLoadScreen(user)
    expect(readSavedGamesList()).toEqual([])
  })

  test("given a computer player acts after the player ends their turn then the computer's moves are not in AUTOSAVE", async () => {
    const scenario = aScenario()
      .withDefinitions({ resources: readGameData('resources.json') })
      .withEntities(
        aHero().withId('red-hero').at(0, 0),
        aHero().withId('blue-hero').ownedBy('blue').at(3, 0),
        aResource().withId('gold-pile').at(5, 0)
      )
    const { user, reload } = await startGame({ scenario })

    await clickEndTurn(user)
    await waitMs(COMPUTER_TURN_MS)
    expectHeroAt(4, 0, 'blue-hero')

    await loadGame(user, 'AUTOSAVE')

    await reload()
    expectHeroAt(3, 0, 'blue-hero')
    expectCalendarDate({ month: 1, week: 1, day: 1 })
  })

  test('given the browser cannot store the game when the player ends their turn then the turn still ends without a message', async () => {
    const savedGames = {
      ...createMemorySavedGames(),
      save: () => Promise.reject(new Error('The storage is full'))
    }
    const { user } = await startGame({ savedGames })

    await clickEndTurn(user)

    expect(readMessage()).toBeNull()
    expectCalendarDate({ month: 1, week: 1, day: 2 })
  })
})

describe('autosave option', () => {
  test('given System options is opened then Autosave is On by default', async () => {
    const { user } = await startGame()

    const button = await getAutosaveButton(user)

    expect(button.textContent).toBe('Autosave: On')
    expect(button.getAttribute('aria-pressed')).toBe('true')
  })

  test('given Autosave is turned Off when the player ends their turn then AUTOSAVE is not written', async () => {
    const { user } = await startGame()
    await toggleAutosave(user)

    await clickEndTurn(user)

    await openLoadScreen(user)
    expect(readSavedGamesList()).toEqual([])
  })

  test('given Autosave is turned Off then back On when the player ends their turn then AUTOSAVE is written', async () => {
    const { user } = await startGame()
    await toggleAutosave(user)
    await toggleAutosave(user)

    await clickEndTurn(user)

    await openLoadScreen(user)
    expect(readSavedGamesList()).toEqual(['AUTOSAVE Month: 1, Week: 1, Day: 1'])
  })

  test('given Autosave is turned Off when the page reloads then Autosave is still Off', async () => {
    const { user, reload } = await startGame()
    await toggleAutosave(user)

    const reloadedUser = await reload()

    const button = await getAutosaveButton(reloadedUser)
    expect(button.textContent).toBe('Autosave: Off')
    expect(button.getAttribute('aria-pressed')).toBe('false')
  })
})

describe('default selection with AUTOSAVE', () => {
  test('given only AUTOSAVE is saved when the save screen opens then the name is NEWGAME', async () => {
    const { user } = await startGame()
    await clickEndTurn(user)

    await openSaveScreen(user)

    expect(getNameField().value).toBe('NEWGAME')
  })

  test('given AUTOSAVE is newer than a named save when the save screen opens then the named save is picked', async () => {
    const { user } = await startGame()
    await saveGameAs(user, 'Castle')
    await waitMs(1000)
    await clickEndTurn(user)

    await openSaveScreen(user)

    expect(getNameField().value).toBe('Castle')
  })

  test('given AUTOSAVE is the newest save when the load screen opens then AUTOSAVE is picked', async () => {
    const { user } = await startGame()
    await saveGameAs(user, 'Castle')
    await waitMs(1000)
    await clickEndTurn(user)

    await openLoadScreen(user)

    expect(readSavedGameDetail('Date:')).toBe('Month: 1, Week: 1, Day: 1')
    expect(
      queryLoadScreen().querySelector('[aria-pressed="true"]').getAttribute('aria-label')
    ).toBe('AUTOSAVE Month: 1, Week: 1, Day: 1')
  })
})

describe('loading from the Defeated window', () => {
  const losingScenario = () =>
    aScenario().withEntities(aHero().at(0, 0)).withLossCondition({ type: 'timeExpires', days: 1 })

  const winningScenario = () =>
    aScenario()
      .withStartingResources({ GOLD_PILE: 900 })
      .withDefinitions({
        resources: readGameData('resources.json'),
        scoreRanks: readGameData('score-ranks.json')
      })
      .withEntities(aHero().at(0, 0), aResource().at(1, 0))
      .withVictoryCondition({
        type: 'gatherResource',
        resource: 'GOLD_PILE',
        amount: 1000,
        standardVictory: true,
        computerCanWin: false
      })

  test('given the player lost the game then the Defeated window has a Load Game button', async () => {
    const { user } = await startGame({ scenario: losingScenario() })

    await loseByTimeLimit(user)

    expect(queryGameEndLoadButton('Defeated')).toBeTruthy()
  })

  test('given the player won the game then the Victorious window has no Load Game button', async () => {
    const { user } = await startGame({ scenario: winningScenario() })
    await walkTo(1, 0)
    await answerMessage(user, 'OK')

    expect(queryGameEndWindow('Victorious')).toBeTruthy()
    expect(queryGameEndLoadButton('Victorious')).toBeNull()
  })

  test('given the Defeated window when the player loads AUTOSAVE then the game is back before the turn ended', async () => {
    const { user, reload, reloadCalls } = await startGame({ scenario: losingScenario() })
    await walkTo(2, 0)
    await loseByTimeLimit(user)

    await openLoadScreenFromDefeated(user)
    await clickLoad(user)
    await answerSavedGamesQuestion(user, 'Yes')

    expect(reloadCalls).toHaveLength(1)
    await reload()
    expectHeroAt(2, 0)
    expectCalendarDate({ month: 1, week: 1, day: 1 })
    expect(queryGameEndWindow('Defeated')).toBeNull()
  })

  test('given the Load screen opened from the Defeated window when the player goes back then the Defeated window is still open and the map stays locked', async () => {
    const { user } = await startGame({ scenario: losingScenario() })
    await loseByTimeLimit(user)
    await openLoadScreenFromDefeated(user)

    await closeSavedGamesScreen(user)

    expect(queryLoadScreen()).toBeNull()
    expect(queryGameEndWindow('Defeated')).toBeTruthy()
    await walkTo(2, 0)
    expectHeroAt(0, 0)
  })
})
