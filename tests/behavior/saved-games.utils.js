// The Save Game and Load Game screens.

import { screen, within } from '@testing-library/dom'

import { savedGameKey } from '../../engine/saved-games.js'
import { confirmTileClickByDispatch } from './adventure-map.utils.js'
import { answerMessage, openSystemOptions } from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  createWindowWithReloadSpy,
  flushMicrotasks,
  pressKey,
  setupMovementBehaviorApp
} from './app.utils.js'
import { aScenario } from './builders.js'

export function createMemorySavedGames() {
  const gamesByKey = new Map()

  return {
    async list() {
      return [...gamesByKey.values()].map(({ facts: _facts, ...game }) => game)
    },
    async read(name) {
      return structuredClone(gamesByKey.get(savedGameKey(name)).facts)
    },
    async save(game) {
      gamesByKey.set(savedGameKey(game.name), { ...structuredClone(game), savedAt: Date.now() })
    },
    async remove(name) {
      gamesByKey.delete(savedGameKey(name))
    }
  }
}

export async function walkTo(x, y) {
  confirmTileClickByDispatch(x, y)
  await flushMicrotasks()
}

// `reload` starts the app again on the same browser storage, as reloading the page does.
export async function startGame({ scenario = aScenario(), savedGames, ...options } = {}) {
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

export function querySaveScreen() {
  return screen.queryByRole('dialog', { name: 'Save the Current Game' })
}

export function queryLoadScreen() {
  return screen.queryByRole('dialog', { name: 'Load a Saved Game' })
}

const savedGamesScreen = () => querySaveScreen() ?? queryLoadScreen()

export function getNameField() {
  return within(querySaveScreen()).getByRole('textbox', { name: 'Name' })
}

export function getSaveButton() {
  return within(querySaveScreen()).getByRole('button', { name: 'Save' })
}

export function getLoadButton() {
  return within(queryLoadScreen()).getByRole('button', { name: 'Load' })
}

export function getDeleteButton() {
  return within(savedGamesScreen()).getByRole('button', { name: 'Delete' })
}

async function openFromSystemOptions(user, buttonName) {
  const systemOptions = await openSystemOptions(user)
  await user.click(within(systemOptions).getByRole('button', { name: buttonName }))
  await flushMicrotasks()
}

export async function openSaveScreen(user) {
  await openFromSystemOptions(user, 'Save Game')
}

export async function openLoadScreen(user) {
  await openFromSystemOptions(user, 'Load Game')
}

export async function closeSavedGamesScreen(user) {
  await user.click(within(savedGamesScreen()).getByRole('button', { name: 'Back' }))
}

export async function typeName(user, name) {
  await user.clear(getNameField())
  await user.type(getNameField(), name)
}

export async function clickSave(user) {
  await user.click(getSaveButton())
  await flushMicrotasks()
}

export async function clickLoad(user) {
  await user.click(getLoadButton())
}

export async function clickDelete(user) {
  await user.click(getDeleteButton())
}

export async function pressCtrlDelete(user) {
  await pressKey(user, '{Control>}{Delete}{/Control}')
}

export async function answerSavedGamesQuestion(user, answer) {
  await answerMessage(user, answer)
  await flushMicrotasks()
}

// Saves under a name nothing is saved under yet, and closes the message saying so.
export async function saveGameAs(user, name) {
  await openSaveScreen(user)
  await typeName(user, name)
  await clickSave(user)
  await answerMessage(user, 'OK')
}

// Saves over the game of that name, and closes the message saying so.
export async function overwriteGame(user, name) {
  await openSaveScreen(user)
  await typeName(user, name)
  await clickSave(user)
  await answerSavedGamesQuestion(user, 'Yes')
  await answerMessage(user, 'OK')
}

export async function pickSavedGame(user, name) {
  await user.click(
    within(savedGamesScreen()).getByRole('button', { name: new RegExp(`^${name} Month`) })
  )
}

export async function loadGame(user, name) {
  await openLoadScreen(user)
  await pickSavedGame(user, name)
  await clickLoad(user)
  await answerSavedGamesQuestion(user, 'Yes')
}

// Deletes the picked game.
export async function deletePickedGame(user) {
  await clickDelete(user)
  await answerSavedGamesQuestion(user, 'Yes')
}

// ['Day two Month: 1, Week: 1, Day: 2', ...] in the list's order.
export function readSavedGamesList() {
  const list = within(savedGamesScreen()).getByRole('list', { name: 'Saved games' })
  return within(list)
    .queryAllByRole('button')
    .map((button) => button.getAttribute('aria-label'))
}

export function readSavedGameDetail(label) {
  const term = within(savedGamesScreen())
    .getAllByRole('term')
    .find((candidate) => candidate.textContent === label)
  return term.nextElementSibling.textContent
}

export async function getAutosaveButton(user) {
  const systemOptions = await openSystemOptions(user)
  return within(systemOptions).getByRole('button', { name: /^Autosave:/ })
}

export async function toggleAutosave(user) {
  const button = await getAutosaveButton(user)
  await user.click(button)
  const systemOptions = screen.getByRole('dialog', { name: 'System options' })
  await user.click(within(systemOptions).getByRole('button', { name: 'Return to game' }))
}

export function queryGameEndLoadButton(name) {
  const dialog = screen.queryByRole('dialog', { name })
  return dialog ? within(dialog).queryByRole('button', { name: 'Load Game' }) : null
}

export async function openLoadScreenFromDefeated(user) {
  await user.click(queryGameEndLoadButton('Defeated'))
  await flushMicrotasks()
}

// Keeps the files the page downloads instead of saving them, until `stop` is called.
export function catchDownloads() {
  const originalCreate = URL.createObjectURL
  const originalRevoke = URL.revokeObjectURL
  const blobsByUrl = new Map()
  const files = []

  URL.createObjectURL = (blob) => {
    const url = `blob:download-${blobsByUrl.size}`
    blobsByUrl.set(url, blob)
    return url
  }
  URL.revokeObjectURL = () => {}

  function keepFile(event) {
    const link = event.target.closest?.('a[download]')
    if (link) {
      event.preventDefault()
      files.push(new File([blobsByUrl.get(link.href)], link.download, { type: 'application/json' }))
    }
  }
  window.addEventListener('click', keepFile, true)

  return {
    files,
    failFromNowOn() {
      URL.createObjectURL = () => {
        throw new Error('No room for the file')
      }
    },
    stop() {
      window.removeEventListener('click', keepFile, true)
      URL.createObjectURL = originalCreate
      URL.revokeObjectURL = originalRevoke
    }
  }
}

export function getPlaceOption(name) {
  return within(savedGamesScreen()).getByRole('radio', { name })
}

export async function choosePlace(user, name) {
  await user.click(getPlaceOption(name))
}

export async function saveToFile(user, name) {
  await openSaveScreen(user)
  await choosePlace(user, 'File')
  await typeName(user, name)
  await clickSave(user)
}

export async function chooseFile(user, file) {
  await user.upload(within(queryLoadScreen()).getByLabelText('Saved game file'), file)
  await flushMicrotasks()
}

export async function openLoadScreenWithFile(user, file) {
  await openLoadScreen(user)
  await choosePlace(user, 'File')
  await chooseFile(user, file)
}

export function readChosenFile() {
  return within(queryLoadScreen()).getByRole('status').textContent
}
