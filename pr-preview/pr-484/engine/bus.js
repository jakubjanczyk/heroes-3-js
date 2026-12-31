export function createBus({
  debug = false,
  log = null,
  eventLog = null,
  shouldLogEvent = () => false,
  beforeDispatch = () => {}
} = {}) {
  const listenersByType = new Map()
  const writeLog = typeof log === 'function' ? log : () => {}
  const recordEvent = typeof eventLog?.record === 'function' ? eventLog.record.bind(eventLog) : null
  let isSilent = false
  let isClosed = false

  function debugLog(entry) {
    if (!debug) {
      return
    }

    writeLog(entry)
  }

  function addEventListener(type, handler) {
    const listeners = listenersByType.get(type) ?? new Set()
    listeners.add(handler)
    listenersByType.set(type, listeners)

    debugLog({
      action: 'subscribe',
      type,
      subscribers: listeners.size
    })
  }

  function removeEventListener(type, handler) {
    const listeners = listenersByType.get(type)
    if (!listeners) {
      return
    }

    listeners.delete(handler)
    if (listeners.size === 0) {
      listenersByType.delete(type)
    }

    debugLog({
      action: 'unsubscribe',
      type,
      subscribers: listenersByType.get(type)?.size ?? 0
    })
  }

  function record(type, detail, options) {
    const shouldRecord = options?.log !== false && shouldLogEvent(type, detail)
    if (isClosed || !shouldRecord || !recordEvent) {
      return
    }

    const logDetail =
      typeof structuredClone === 'function'
        ? (() => {
            try {
              return structuredClone(detail)
            } catch {
              return detail
            }
          })()
        : detail

    void recordEvent({ type, detail: logDetail }).catch((error) => {
      debugLog({
        action: 'log-error',
        type,
        detail: {
          message: error instanceof Error ? error.message : String(error)
        },
        subscribers: listenersByType.get(type)?.size ?? 0
      })
    })
  }

  function notify(event) {
    const listeners = [...(listenersByType.get(event.type) ?? [])]

    debugLog({
      action: 'emit',
      type: event.type,
      detail: event.detail,
      subscribers: listeners.length
    })

    if (isSilent) {
      return
    }

    for (const handler of listeners) {
      handler(event)
    }
  }

  // Every event of a commit is recorded and passed to beforeDispatch before any listener hears the
  // first, so no listener sees a decision half applied.
  function dispatchCommit(commit) {
    const events = commit.map(({ type, detail, options }) => {
      record(type, detail, options)
      const event = { type, detail }
      beforeDispatch(event)
      return event
    })

    for (const event of events) {
      notify(event)
    }
  }

  function emit(type, detail, options = {}) {
    dispatchCommit([{ type, detail, options }])
  }

  function emitAll(events, options = {}) {
    dispatchCommit(events.map(({ type, detail }) => ({ type, detail, options })))
  }

  // A walk under way still emits its next step after the app has stopped; it must not be saved.
  function close() {
    isClosed = true
    listenersByType.clear()
  }

  return {
    addEventListener,
    removeEventListener,
    close,
    emit,
    emitAll,
    get silent() {
      return isSilent
    },
    set silent(value) {
      isSilent = Boolean(value)
    }
  }
}
