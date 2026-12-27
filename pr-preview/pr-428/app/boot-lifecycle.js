import {
  APP_COMMAND_RESET_SESSION_REQUESTED,
  APP_FACT_WORLD_LOAD_FAILED,
  APP_FACT_WORLD_READY
} from './events.js'

export function createWorld(bus) {
  return new Promise((resolve, reject) => {
    const handleWorldReady = (event) => {
      cleanup()
      resolve(event.detail)
    }

    const handleWorldLoadFailed = (event) => {
      cleanup()
      reject(event.detail.error)
    }

    const cleanup = () => {
      bus.removeEventListener?.(APP_FACT_WORLD_READY, handleWorldReady)
      bus.removeEventListener?.(APP_FACT_WORLD_LOAD_FAILED, handleWorldLoadFailed)
    }

    bus.addEventListener(APP_FACT_WORLD_READY, handleWorldReady)
    bus.addEventListener(APP_FACT_WORLD_LOAD_FAILED, handleWorldLoadFailed)
  })
}

export function createDisposer() {
  let hasDisposed = false
  const disposers = []

  const dispose = () => {
    if (hasDisposed) {
      return
    }

    hasDisposed = true
    while (disposers.length > 0) {
      const disposer = disposers.pop()
      try {
        disposer()
      } catch {}
    }
  }

  const add = (disposer) => {
    if (typeof disposer !== 'function') {
      return
    }

    if (hasDisposed) {
      try {
        disposer()
      } catch {}
      return
    }

    disposers.push(disposer)
  }

  return {
    add,
    dispose
  }
}

export function createGameRestart({ window, stopApp }) {
  let hasStarted = false

  return async (changeSavedFacts) => {
    if (hasStarted) {
      return
    }

    hasStarted = true
    stopApp()
    try {
      await changeSavedFacts()
    } catch {
      // Nothing was changed, so the reload brings the current game back.
    }
    window?.location?.reload?.()
  }
}

export function setupResetListener(appBus, appEventLog, restartGame) {
  const handleResetRequested = () => {
    void restartGame(() => appEventLog.reset?.())
  }

  appBus.addEventListener(APP_COMMAND_RESET_SESSION_REQUESTED, handleResetRequested)

  return () => {
    appBus.removeEventListener?.(APP_COMMAND_RESET_SESSION_REQUESTED, handleResetRequested)
  }
}
