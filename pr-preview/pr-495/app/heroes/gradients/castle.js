import { creatures } from '../presentation/creatures/index.js'

const castlePreparations = new WeakMap()
const rampartPreparations = new WeakMap()

const workers = new WeakMap()

function workerFor(view) {
  let entry = workers.get(view)
  if (entry) return entry
  const worker = new view.Worker(new URL('./castle-gradients.js', import.meta.url), {
    type: 'module'
  })
  const pending = new Map()
  let nextId = 1
  worker.onmessage = ({ data }) => {
    const { requestId, blob } = data ?? {}
    const task = pending.get(requestId)
    if (!task) return
    pending.delete(requestId)
    if (blob) task.resolve(blob)
    else task.reject(Error('Castle drawing failed'))
  }
  worker.onerror = (error) => {
    workers.delete(view)
    worker.terminate()
    for (const task of pending.values()) task.reject(error)
    pending.clear()
  }
  entry = {
    request(payload) {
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

function gradients(view, name, { season, ids } = {}) {
  return workerFor(view).request({ name, season, ids })
}

const cardPreparations = new WeakMap()

function castleSeason(view) {
  const params = new URLSearchParams(view.location.search)
  return Math.max(0, ['day', 'sunset', 'winter'].indexOf(params.get('castle')))
}

async function install(document, name = 'castle') {
  const view = document.defaultView
  const css = await gradients(view, name, { season: castleSeason(view) })
  await adopt(document, css)
}

const portraitPreparations = new WeakMap()

export function prepareHeroPortraits(document) {
  return prepareSheet(document, 'hero-portraits', portraitPreparations)
}

export function prepareCastleCards(document) {
  return prepareSheet(document, 'castle-cards', cardPreparations)
}

function prepareSheet(document, name, preparations) {
  const view = document?.defaultView
  if (!view?.Worker) return null
  const previous = preparations.get(document)
  if (previous) return previous
  const loading = install(document, name).catch((error) => {
    preparations.delete(document)
    console.error(error)
  })
  preparations.set(document, loading)
  return loading
}

export function prepareCastle(document) {
  return prepareLandscape(document, 'castle', castlePreparations)
}

export function prepareRampart(document) {
  return prepareLandscape(document, 'rampart', rampartPreparations)
}

function prepareLandscape(document, name, preparations) {
  const view = document?.defaultView
  if (!view?.Worker) return null
  const previous = preparations.get(document)
  if (previous) return previous
  const painting = {
    state: 'pending',
    dispose() {
      painting.onLoad = painting.onError = null
    }
  }
  preparations.set(document, painting)
  install(document, name).then(
    () => {
      painting.state = 'ready'
      painting.onLoad?.()
      if (name !== 'castle') return
      const defer = view.requestIdleCallback ?? ((fn) => view.setTimeout(fn, 50))
      defer(() => prepareCastleCards(document))
    },
    (error) => {
      console.error(error)
      preparations.delete(document)
      painting.state = 'failed'
      painting.onError?.()
    }
  )
  return painting
}

async function adopt(document, css) {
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
    if (loaded) return
    link.remove()
  } finally {
    view.URL.revokeObjectURL(url)
  }
  // Sites that block blob URLs can still use the same gradient rules.
  const sheet = new view.CSSStyleSheet()
  await sheet.replace(await css.text())
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
}

const unitSheets = new WeakMap()

export function prepareUnits(document, id) {
  const view = document?.defaultView
  if (!view?.Worker) return
  let sheets = unitSheets.get(document)
  if (!sheets) {
    const base = gradients(view, 'units')
      .then((css) => adopt(document, css))
      .catch((error) => {
        unitSheets.delete(document)
        console.error(error)
      })
    sheets = { base, motion: new Map() }
    unitSheets.set(document, sheets)
  }
  if (!id || id === 'GRIFFIN') return sheets.base
  if (sheets.motion.has(id)) return sheets.motion.get(id)

  // A battle creates many stacks in one turn. Run one worker and install one
  // stylesheet for that batch, even when both armies have the same unit.
  if (!sheets.batch) {
    const ids = []
    const loaded = Promise.resolve().then(async () => {
      sheets.batch = null
      try {
        const fullRoster = creatures.every(({ id }) => id === 'GRIFFIN' || ids.includes(id))
        const css = await gradients(view, 'motion', fullRoster ? {} : { ids })
        await sheets.base
        await adopt(document, css)
      } catch (error) {
        for (const key of ids) sheets.motion.delete(key)
        console.error(error)
      }
    })
    sheets.batch = { ids, loaded }
  }
  sheets.batch.ids.push(id)
  sheets.motion.set(id, sheets.batch.loaded)
  return sheets.batch.loaded
}
