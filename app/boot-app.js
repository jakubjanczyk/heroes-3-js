import { createBus } from '../engine/bus.js'
import { createEventLog } from '../engine/eventlog.js'
import { createSavedGames } from '../engine/saved-games.js'
import {
  createDisposer,
  createGameRestart,
  createWorld,
  setupResetListener
} from './boot-lifecycle.js'
import {
  APP_COMMAND_APP_START,
  APP_COMMAND_GAME_SETUP_REQUESTED,
  APP_UI_DEV_FOG_OF_WAR_CHANGED
} from './events.js'
import { createGameStateStore, savedFactTypes } from './game-state.js'
import { heroesAppContent } from './heroes/content.js'
import { createDevViewState } from './modules/dev/dev-view-state.js'
import { registerModules } from './modules/register-modules.js'
import { createReplayState } from './replay-state.js'
import { restoreSession } from './restore-session.js'
import { setupSavedGamesListeners } from './saved-games.js'
import { createScreenState } from './screen-state.js'
import { ensureStyle } from './ui/lazy-style.js'

const MAX_MOVEMENT_POINTS = 1500

function defaultBusLogger(entry) {
  const { action, type = '-', subscribers = 0 } = entry
  console.log(`[bus] ${action} ${type} (subscribers: ${subscribers})`, entry)
}

function composeBusLoggers(...loggers) {
  const enabled = loggers.filter((logger) => typeof logger === 'function')
  if (enabled.length < 1) {
    return null
  }

  return (entry) => {
    for (const logger of enabled) {
      logger(entry)
    }
  }
}

async function createDevTools({ busDebug, document, window }) {
  if (!busDebug) return { busPanel: null, fpsOverlay: null, setFpsToggle: () => {} }
  ensureStyle(document, './app/modules/dev/bus-dev-panel.css')
  ensureStyle(document, './app/modules/dev/fps-overlay.css')
  const [{ createBusDevPanel }, { createFpsOverlay }] = await Promise.all([
    import('./modules/dev/bus-dev-panel.js'),
    import('./modules/dev/fps-overlay.js')
  ])
  const busPanel = createBusDevPanel({ document })
  let fpsToggle = null
  const fpsOverlay = createFpsOverlay({
    document,
    window,
    onHide: () => fpsToggle?.setChecked(false)
  })
  return {
    busPanel,
    fpsOverlay,
    setFpsToggle: (toggle) => {
      fpsToggle = toggle
    }
  }
}

async function setupAppBus({
  busDebug,
  document,
  window,
  busLogger,
  appEventLog,
  savedFacts,
  beforeDispatch,
  devViewState
}) {
  const { busPanel, fpsOverlay, setFpsToggle } = await createDevTools({
    busDebug,
    document,
    window
  })
  const activeBusLogger = composeBusLoggers(busLogger, busPanel?.log)

  const bus = createBus({
    debug: busDebug,
    log: activeBusLogger,
    eventLog: appEventLog,
    shouldLogEvent: (type) => savedFacts.has(type),
    beforeDispatch
  })

  busPanel?.addToggle({
    label: 'Fog of war',
    checked: true,
    onChange: (enabled) => {
      devViewState.setFogOfWar(enabled)
      bus.emit(APP_UI_DEV_FOG_OF_WAR_CHANGED, { enabled })
    }
  })

  if (fpsOverlay) {
    setFpsToggle(
      busPanel?.addToggle({
        label: 'FPS tracker',
        checked: fpsOverlay.isVisible(),
        onChange: (enabled) => fpsOverlay.setVisible(enabled)
      })
    )
  }

  return {
    bus,
    dispose() {
      fpsOverlay?.destroy()
      busPanel?.destroy()
    }
  }
}

function loadScreenStyles(document, screenStyles, type) {
  const styles = screenStyles?.[type]
  if (!styles) return
  for (const href of styles) ensureStyle(document, href)
}

export async function bootApp({
  fetch = globalThis.fetch,
  document = globalThis.document,
  window = globalThis.window,
  AudioCtor = globalThis.Audio,
  eventLog = null,
  savedGames = createSavedGames(),
  busDebug = false,
  busLogger = defaultBusLogger,
  config: configOverride = {},
  musicTracks,
  musicManifestUrl = '/assets/music/tracks.json'
} = {}) {
  const appEventLog = eventLog ?? createEventLog()
  await appEventLog.init?.()

  const env = {
    fetch,
    document,
    window,
    AudioCtor
  }
  const config = {
    content: heroesAppContent,
    maxMovementPoints: MAX_MOVEMENT_POINTS,
    musicTracks,
    musicManifestUrl,
    ...configOverride
  }
  const store = createGameStateStore({ content: config.content, config })
  const devViewState = createDevViewState(store.get)
  const screen = createScreenState()
  const replay = createReplayState()
  const { bus: appBus, dispose: disposeDevTools } = await setupAppBus({
    busDebug,
    document,
    window,
    busLogger,
    appEventLog,
    savedFacts: savedFactTypes(config.content),
    beforeDispatch: (event) => {
      loadScreenStyles(document, config.content.screenStyles, event.type)
      store.apply(event)
      screen.apply(event)
      replay.apply(event)
    },
    devViewState
  })

  const lifecycle = createDisposer()
  const restartGame = createGameRestart({ window, stopApp: lifecycle.dispose })

  try {
    lifecycle.add(disposeDevTools)
    lifecycle.add(appBus.close)
    lifecycle.add(
      registerModules({
        bus: appBus,
        env,
        config,
        state: { get: devViewState.get },
        screen,
        replay
      })
    )
    lifecycle.add(setupResetListener(appBus, appEventLog, restartGame))
    lifecycle.add(
      setupSavedGamesListeners({
        appBus,
        appEventLog,
        savedGames,
        document,
        getState: store.get,
        restartGame,
        storage: window?.localStorage
      })
    )

    const worldPromise = createWorld(appBus)
    appBus.emit(APP_COMMAND_APP_START, {})

    const world = await worldPromise
    await restoreSession({
      persistedFacts: appEventLog?.getAll?.(),
      appBus
    })
    // Rolls what each game rolls once, such as a Tree of Knowledge's price. Runs after the replay,
    // so on a reload the saved rolls are already in place and only what is missing gets rolled.
    appBus.emit(APP_COMMAND_GAME_SETUP_REQUESTED, {})

    return {
      ...world,
      bus: appBus,
      eventLog: appEventLog,
      dispose: lifecycle.dispose
    }
  } catch (error) {
    lifecycle.dispose()
    throw error
  }
}
