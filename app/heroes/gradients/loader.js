const WORKER_IDLE_MS = 5000

const workers = new WeakMap()

function workerFor(view) {
  let entry = workers.get(view)
  if (entry) return entry
  const worker = new view.Worker(new URL('./gradient-worker.js', import.meta.url), {
    type: 'module'
  })
  const pending = new Map()
  let nextId = 1
  let idleTimer = null

  function shutdown() {
    view.clearTimeout?.(idleTimer)
    idleTimer = null
    if (workers.get(view) === entry) workers.delete(view)
    worker.terminate?.()
  }

  function scheduleIdleShutdown() {
    view.clearTimeout?.(idleTimer)
    if (pending.size > 0 || !view.setTimeout) return
    idleTimer = view.setTimeout(shutdown, WORKER_IDLE_MS)
  }

  worker.onmessage = ({ data }) => {
    const { requestId, blob } = data ?? {}
    const task = pending.get(requestId)
    if (!task) return
    pending.delete(requestId)
    if (blob) task.resolve(blob)
    else task.reject(Error('Gradient drawing failed'))
    scheduleIdleShutdown()
  }
  worker.onerror = (error) => {
    shutdown()
    for (const task of pending.values()) task.reject(error)
    pending.clear()
  }
  entry = {
    request(payload) {
      view.clearTimeout?.(idleTimer)
      idleTimer = null
      const requestId = nextId++
      return new Promise((resolve, reject) => {
        pending.set(requestId, { resolve, reject })
        worker.postMessage({ ...payload, requestId })
      })
    }
  }
  workers.set(view, entry)
  return entry
}

export function gradients(view, name, { season, ids } = {}) {
  return workerFor(view).request({ name, season, ids })
}

export async function install(document, name, options) {
  const css = await gradients(document.defaultView, name, options)
  return adopt(document, css)
}

export function sheetLoader(name) {
  const preparations = new WeakMap()
  return function prepareSheet(document, options) {
    const view = document?.defaultView
    if (!view?.Worker) return null
    const previous = preparations.get(document)
    if (previous) return previous
    const loading = install(document, name, options).catch((error) => {
      preparations.delete(document)
      console.error(error)
    })
    preparations.set(document, loading)
    return loading
  }
}

export async function adopt(document, css) {
  // A linked sheet lets Chrome defer parsing unused declarations.
  const view = document.defaultView
  const link = document.createElement('link')
  const url = view.URL.createObjectURL(css)
  try {
    link.rel = 'stylesheet'
    link.href = url
    const loaded = await new Promise((resolve) => {
      link.onload = () => resolve(true)
      link.onerror = () => resolve(false)
      document.head.append(link)
    })
    if (loaded) return () => link.remove?.()
    link.remove?.()
  } finally {
    view.URL.revokeObjectURL(url)
  }
  // Sites that block blob URLs can still use the same gradient rules.
  const sheet = new view.CSSStyleSheet()
  await sheet.replace(await css.text())
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
  return () => {
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== sheet)
  }
}
