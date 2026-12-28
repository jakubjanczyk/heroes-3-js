// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { expectHeroAt } from './adventure-map.utils.js'
import {
  endTurns,
  expectCalendarDate,
  expectResourceTotal,
  readMessage
} from './adventure-panels.utils.js'
import { readGameData, waitMs } from './app.utils.js'
import { aHero, aResource, aScenario } from './builders.js'
import {
  answerSavedGamesQuestion,
  catchDownloads,
  chooseFile,
  choosePlace,
  clickLoad,
  clickSave,
  createMemorySavedGames,
  getLoadButton,
  getNameField,
  getPlaceOption,
  loadGame,
  openLoadScreen,
  openLoadScreenWithFile,
  openSaveScreen,
  pickSavedGame,
  pressCtrlDelete,
  queryLoadScreen,
  querySaveScreen,
  readChosenFile,
  readSavedGameDetail,
  readSavedGamesList,
  saveGameAs,
  saveToFile,
  startGame,
  typeName,
  walkTo
} from './saved-games.utils.js'

const LOAD_QUESTION = 'Are you sure you want to load a new game? (Your current game will be lost)'

let downloads = null

beforeEach(() => {
  downloads = catchDownloads()
})

afterEach(() => {
  downloads.stop()
  window.localStorage.clear()
})

describe('saving to a file', () => {
  test('given the save screen when it opens then This browser is chosen', async () => {
    const { user } = await startGame()

    await openSaveScreen(user)

    expect(getPlaceOption('This browser').checked).toBe(true)
  })

  test('given File is chosen when the player saves then the current game is downloaded as a file with the typed name', async () => {
    const { user } = await startGame()

    await saveToFile(user, 'Castle')

    expect(downloads.files.map((file) => file.name)).toEqual(['Castle.json'])
  })

  test("given File is chosen when the player saves then the screen closes and the browser's saves are as they were", async () => {
    const { user } = await startGame()
    await saveGameAs(user, 'Tower')

    await saveToFile(user, 'Castle')

    expect(querySaveScreen()).toBeNull()
    await openLoadScreen(user)
    expect(readSavedGamesList()).toEqual(['Tower Month: 1, Week: 1, Day: 1'])
  })

  test("given a name with characters a file name can't hold when the player saves to a file then the file name has _ in their place", async () => {
    const { user } = await startGame()

    await saveToFile(user, 'a/b\\c:d*e?f"g<h>i|j')

    expect(downloads.files[0].name).toBe('a_b_c_d_e_f_g_h_i_j.json')
  })

  test("given a browser save of the same name when the player saves to a file then the game doesn't ask whether to overwrite", async () => {
    const { user } = await startGame()
    await saveGameAs(user, 'Castle')

    await saveToFile(user, 'Castle')

    expect(readMessage()).toBeNull()
    expect(downloads.files).toHaveLength(1)
  })

  test('given a typed name when the player changes the choice then the name is still there', async () => {
    const { user } = await startGame()
    await openSaveScreen(user)
    await typeName(user, 'Castle')

    await choosePlace(user, 'File')

    expect(getNameField().value).toBe('Castle')
    await choosePlace(user, 'This browser')
    await clickSave(user)
    expect(readMessage()).toBe('Castle saved successfully.')
  })

  test("given the browser's saves can't be read when the player chooses File then the game can still be saved", async () => {
    const savedGames = {
      ...createMemorySavedGames(),
      list: () => Promise.reject(new Error('The storage is gone'))
    }
    const { user } = await startGame({ savedGames })
    await openSaveScreen(user)
    await answerSavedGamesQuestion(user, 'OK')
    await choosePlace(user, 'File')
    await typeName(user, 'Castle')

    await clickSave(user)

    expect(downloads.files).toHaveLength(1)
  })

  test("given the file can't be made when the player saves to a file then a message says the game could not be saved", async () => {
    const { user } = await startGame()
    downloads.failFromNowOn()

    await saveToFile(user, 'Castle')

    expect(readMessage()).toBe('Could not save game as "Castle".')
    expect(querySaveScreen()).toBeTruthy()
  })
})

describe('loading from a file', () => {
  async function downloadGame(user, name = 'Castle') {
    await saveToFile(user, name)
    return downloads.files.at(-1)
  }

  test('given the load screen when it opens then This browser is chosen', async () => {
    const { user } = await startGame()

    await openLoadScreen(user)

    expect(getPlaceOption('This browser').checked).toBe(true)
  })

  test('given File is chosen and no file yet then Load is greyed out', async () => {
    const { user } = await startGame()
    await saveGameAs(user, 'Castle')
    await openLoadScreen(user)

    await choosePlace(user, 'File')

    expect(getLoadButton().disabled).toBe(true)
  })

  test('given a game saved to a file on another device when the player chooses the file then its name, scenario, in-game date and saving time are shown', async () => {
    const otherDevice = await startGame({ scenario: aScenario().withName('The Lost Isle') })
    await endTurns(otherDevice.user, 1)
    vi.setSystemTime(new Date(2026, 4, 3, 14, 5))
    const file = await downloadGame(otherDevice.user, 'What now?')
    const { user } = await startGame()

    await openLoadScreenWithFile(user, file)

    expect(readChosenFile()).toBe('What now?')
    expect(readSavedGameDetail('Scenario Name:')).toBe('The Lost Isle')
    expect(readSavedGameDetail('Date:')).toBe('Month: 1, Week: 1, Day: 2')
    expect(readSavedGameDetail('Saved:')).toBe('3 May 2026, 14:05')
  })

  test('given a chosen file when the player clicks Load then the game asks first', async () => {
    const { user, reloadCalls } = await startGame()
    await openLoadScreenWithFile(user, await downloadGame(user))

    await clickLoad(user)

    expect(readMessage()).toBe(LOAD_QUESTION)
    expect(reloadCalls).toHaveLength(0)
  })

  test('given the load question for a file when the player answers No then the current game goes on', async () => {
    const { user, reload, reloadCalls } = await startGame()
    const file = await downloadGame(user)
    await walkTo(2, 0)
    await openLoadScreenWithFile(user, file)
    await clickLoad(user)

    await answerSavedGamesQuestion(user, 'No')

    expect(reloadCalls).toHaveLength(0)
    await reload()
    expectHeroAt(2, 0)
  })

  test('given the load question for a file when the player answers Yes then the hero, resources and day are as saved', async () => {
    const scenario = aScenario()
      .withStartingResources({ GOLD_PILE: 1000 })
      .withDefinitions({ resources: readGameData('resources.json') })
      .withEntities(aHero(), aResource().at(4, 0))
    const otherDevice = await startGame({ scenario })
    await walkTo(2, 0)
    await endTurns(otherDevice.user, 1)
    const file = await downloadGame(otherDevice.user)
    const { user, reload, reloadCalls } = await startGame({ scenario })
    await walkTo(4, 0)
    await openLoadScreenWithFile(user, file)
    await clickLoad(user)

    await answerSavedGamesQuestion(user, 'Yes')

    expect(reloadCalls).toHaveLength(1)
    await reload()
    expectHeroAt(2, 0)
    expectResourceTotal('Gold', 1000)
    expectCalendarDate({ month: 1, week: 1, day: 2 })
  })

  test("given a game loaded from a file when the load screen opens then the browser's list is as it was", async () => {
    const { user, reload } = await startGame()
    await saveGameAs(user, 'Tower')
    await openLoadScreenWithFile(user, await downloadGame(user))
    await clickLoad(user)
    await answerSavedGamesQuestion(user, 'Yes')
    const userAfterLoading = await reload()

    await openLoadScreen(userAfterLoading)

    expect(readSavedGamesList()).toEqual(['Tower Month: 1, Week: 1, Day: 1'])
  })

  test('given a browser save when the player loads it and saves it to a file then the file holds that game', async () => {
    const exporting = await startGame()
    await walkTo(1, 0)
    await saveGameAs(exporting.user, 'Castle')
    await walkTo(3, 0)
    await loadGame(exporting.user, 'Castle')
    const file = await downloadGame(await exporting.reload())
    const { user, reload } = await startGame()

    await openLoadScreenWithFile(user, file)
    await clickLoad(user)
    await answerSavedGamesQuestion(user, 'Yes')

    await reload()
    expectHeroAt(1, 0)
  })

  const withCommand = (text) => {
    const save = JSON.parse(text)
    return JSON.stringify({
      ...save,
      facts: [...save.facts, { type: 'command.session.reset.requested', detail: {} }]
    })
  }

  test.each([
    ['a text file', () => 'Dear diary'],
    ['JSON of another kind', () => '{"name":"Castle"}'],
    ['a save cut short', (text) => text.slice(0, -20)],
    ['a save holding a command', withCommand]
  ])('given %s when the player chooses it then a message says "File Corrupted" and Load is greyed out', async (_kind, contentsFrom) => {
    const { user } = await startGame()
    await walkTo(1, 0)
    const file = await downloadGame(user)
    await openLoadScreenWithFile(user, file)
    const brokenFile = new File([contentsFrom(await file.text())], 'Castle.json', {
      type: 'application/json'
    })

    await chooseFile(user, brokenFile)

    expect(readMessage()).toBe('File Corrupted')
    expect(getLoadButton().disabled).toBe(true)
  })

  test('given a picked browser save when the player chooses File and presses Ctrl+Delete then nothing is asked', async () => {
    const { user } = await startGame()
    await saveGameAs(user, 'Castle')
    await waitMs(1000)
    await openLoadScreen(user)
    await pickSavedGame(user, 'Castle')
    await choosePlace(user, 'File')

    await pressCtrlDelete(user)

    expect(readMessage()).toBeNull()
    expect(queryLoadScreen()).toBeTruthy()
  })
})
