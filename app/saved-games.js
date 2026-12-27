import { downloadFile } from '../engine/download-file.js'
import {
  APP_COMMAND_AUTOSAVE_TOGGLE_REQUESTED,
  APP_COMMAND_GAME_AUTOSAVE_REQUESTED,
  APP_COMMAND_GAME_DELETE_REQUESTED,
  APP_COMMAND_GAME_FILE_LOAD_REQUESTED,
  APP_COMMAND_GAME_FILE_OPEN_REQUESTED,
  APP_COMMAND_GAME_FILE_SAVE_REQUESTED,
  APP_COMMAND_GAME_LOAD_REQUESTED,
  APP_COMMAND_GAME_SAVE_REQUESTED,
  APP_COMMAND_SAVED_GAMES_LIST_REQUESTED,
  APP_FACT_WORLD_READY,
  APP_UI_AUTOSAVE_STATE_CHANGED,
  APP_UI_GAME_DELETE_FAILED,
  APP_UI_GAME_FILE_OPEN_FAILED,
  APP_UI_GAME_FILE_OPENED,
  APP_UI_GAME_FILE_SAVED,
  APP_UI_GAME_LOAD_FAILED,
  APP_UI_GAME_SAVE_FAILED,
  APP_UI_GAME_SAVED,
  APP_UI_SAVED_GAMES_LIST_FAILED,
  APP_UI_SAVED_GAMES_LISTED
} from './events.js'
import { savedGameFileName, savedGameFromText, savedGameToText } from './saved-game-file.js'

const AUTOSAVE_NAME = 'AUTOSAVE'
const AUTOSAVE_STORAGE_KEY = 'heroes-3-js.autosave'

function readAutosavePreference(storage) {
  try {
    return storage?.getItem(AUTOSAVE_STORAGE_KEY) !== 'false'
  } catch {
    return true
  }
}

function writeAutosavePreference(storage, enabled) {
  try {
    storage?.setItem(AUTOSAVE_STORAGE_KEY, String(enabled))
  } catch {}
}

export function setupSavedGamesListeners({
  appBus,
  appEventLog,
  savedGames,
  document,
  getState,
  restartGame,
  storage = null
}) {
  let scenarioName = ''
  let isAutosaveEnabled = readAutosavePreference(storage)

  async function list() {
    let games = []
    try {
      games = await savedGames.list()
    } catch {
      appBus.emit(APP_UI_SAVED_GAMES_LIST_FAILED, {})
      return
    }
    appBus.emit(APP_UI_SAVED_GAMES_LISTED, {
      games: games.toSorted((a, b) => b.savedAt - a.savedAt)
    })
  }

  async function currentGame(name) {
    const { turnNumber } = getState().date
    const facts = await appEventLog.getAllWritten()
    return { name, turnNumber, scenarioName, facts }
  }

  async function save({ name }) {
    try {
      await savedGames.save(await currentGame(name))
    } catch {
      appBus.emit(APP_UI_GAME_SAVE_FAILED, { name })
      return
    }
    appBus.emit(APP_UI_GAME_SAVED, { name })
  }

  async function saveToFile({ name }) {
    try {
      const game = await currentGame(name)
      downloadFile({
        document,
        fileName: savedGameFileName(name),
        text: savedGameToText({ ...game, savedAt: Date.now() }),
        type: 'application/json'
      })
    } catch {
      appBus.emit(APP_UI_GAME_SAVE_FAILED, { name })
      return
    }
    appBus.emit(APP_UI_GAME_FILE_SAVED, { name })
  }

  async function openFile({ file }) {
    let game = null
    try {
      game = savedGameFromText(await file.text())
    } catch {
      appBus.emit(APP_UI_GAME_FILE_OPEN_FAILED, { file })
      return
    }
    appBus.emit(APP_UI_GAME_FILE_OPENED, { file, game })
  }

  async function autosave() {
    if (!isAutosaveEnabled) {
      return
    }
    try {
      await savedGames.save(await currentGame(AUTOSAVE_NAME))
    } catch {}
  }

  function toggleAutosave() {
    isAutosaveEnabled = !isAutosaveEnabled
    writeAutosavePreference(storage, isAutosaveEnabled)
    appBus.emit(APP_UI_AUTOSAVE_STATE_CHANGED, { enabled: isAutosaveEnabled })
  }

  async function startSavedGame(name, readFacts) {
    let facts = null
    try {
      if (!appEventLog.isStored()) {
        throw new Error('The reload would lose the loaded game')
      }
      facts = await readFacts()
    } catch {
      appBus.emit(APP_UI_GAME_LOAD_FAILED, { name })
      return
    }
    await restartGame(() => appEventLog.replaceAll(facts))
  }

  const load = ({ name }) => startSavedGame(name, () => savedGames.read(name))
  const loadFromFile = ({ game }) => startSavedGame(game.name, () => game.facts)

  async function remove({ name }) {
    try {
      await savedGames.remove(name)
    } catch {
      appBus.emit(APP_UI_GAME_DELETE_FAILED, { name })
      return
    }
    await list()
  }

  const handlers = [
    [
      APP_FACT_WORLD_READY,
      (event) => {
        scenarioName = event.detail.scenario?.meta?.name ?? ''
        appBus.emit(APP_UI_AUTOSAVE_STATE_CHANGED, { enabled: isAutosaveEnabled })
      }
    ],
    [APP_COMMAND_SAVED_GAMES_LIST_REQUESTED, () => void list()],
    [APP_COMMAND_GAME_SAVE_REQUESTED, (event) => void save(event.detail)],
    [APP_COMMAND_GAME_AUTOSAVE_REQUESTED, () => void autosave()],
    [APP_COMMAND_AUTOSAVE_TOGGLE_REQUESTED, toggleAutosave],
    [APP_COMMAND_GAME_LOAD_REQUESTED, (event) => void load(event.detail)],
    [APP_COMMAND_GAME_FILE_SAVE_REQUESTED, (event) => void saveToFile(event.detail)],
    [APP_COMMAND_GAME_FILE_OPEN_REQUESTED, (event) => void openFile(event.detail)],
    [APP_COMMAND_GAME_FILE_LOAD_REQUESTED, (event) => void loadFromFile(event.detail)],
    [APP_COMMAND_GAME_DELETE_REQUESTED, (event) => void remove(event.detail)]
  ]
  for (const [type, handler] of handlers) {
    appBus.addEventListener(type, handler)
  }

  return () => {
    for (const [type, handler] of handlers) {
      appBus.removeEventListener(type, handler)
    }
  }
}
