import {
  APP_COMMAND_GAME_LOAD_REQUESTED,
  APP_COMMAND_GAME_SAVE_REQUESTED,
  APP_COMMAND_SAVED_GAMES_LIST_REQUESTED,
  APP_FACT_WORLD_READY,
  APP_UI_GAME_LOAD_FAILED,
  APP_UI_GAME_SAVE_FAILED,
  APP_UI_GAME_SAVED,
  APP_UI_SAVED_GAMES_LIST_FAILED,
  APP_UI_SAVED_GAMES_LISTED
} from './events.js'

export function setupSavedGamesListeners({
  appBus,
  appEventLog,
  savedGames,
  getState,
  restartGame
}) {
  let scenarioName = ''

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

  async function save({ name }) {
    const { turnNumber } = getState().date
    try {
      const facts = await appEventLog.getAllWritten()
      await savedGames.save({ name, turnNumber, scenarioName, facts })
    } catch {
      appBus.emit(APP_UI_GAME_SAVE_FAILED, { name })
      return
    }
    appBus.emit(APP_UI_GAME_SAVED, { name })
  }

  async function load({ name }) {
    let facts = null
    try {
      if (!appEventLog.isStored()) {
        throw new Error('The reload would lose the loaded game')
      }
      facts = await savedGames.read(name)
    } catch {
      appBus.emit(APP_UI_GAME_LOAD_FAILED, { name })
      return
    }
    await restartGame(() => appEventLog.replaceAll(facts))
  }

  const handlers = [
    [
      APP_FACT_WORLD_READY,
      (event) => {
        scenarioName = event.detail.scenario?.meta?.name ?? ''
      }
    ],
    [APP_COMMAND_SAVED_GAMES_LIST_REQUESTED, () => void list()],
    [APP_COMMAND_GAME_SAVE_REQUESTED, (event) => void save(event.detail)],
    [APP_COMMAND_GAME_LOAD_REQUESTED, (event) => void load(event.detail)]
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
