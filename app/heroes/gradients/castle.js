import { creatures } from '../presentation/creatures/index.js'

const WORKER_IDLE_MS = 5000

const landscapeStates = {
  castle: new WeakMap(),
  rampart: new WeakMap()
}
const unitSheets = new WeakMap()
const workers = new WeakMap()

function workerFor(view) {
  let entry = workers.get(view)
  if (entry) return entry
  const worker = new view.Worker(new URL('./castle-gradients.js', import.meta.url), {
    type: 'module'
  })
  const pending = new Map()
  let nextId = 1
  let idleTimer = null

  function shutdown() {
    view.clearTimeout(idleTimer)
    idleTimer = null
    if (workers.get(view) === entry) workers.delete(view)
    worker.terminate()
  }

  function scheduleIdleShutdown() {
    view.clearTimeout(idleTimer)
    if (pending.size > 0) return
    idleTimer = view.setTimeout(shutdown, WORKER_IDLE_MS)
  }

  worker.onmessage = ({ data }) => {
    const { requestId, blob } = data ?? {}
    const task = pending.get(requestId)
    if (!task) return
    pending.delete(requestId)
    if (blob) task.resolve(blob)
    else task.reject(Error('Castle drawing failed'))
    scheduleIdleShutdown()
  }
  worker.onerror = (error) => {
    shutdown()
    for (const task of pending.values()) task.reject(error)
    pending.clear()
  }
  entry = {
    request(payload) {
      view.clearTimeout(idleTimer)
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

function gradients(view, name, { season, ids } = {}) {
  return workerFor(view).request({ name, season, ids })
}

function castleSeason(view) {
  const params = new URLSearchParams(view.location.search)
  return Math.max(0, ['day', 'sunset', 'winter'].indexOf(params.get('castle')))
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
    if (loaded) return () => link.remove()
    link.remove()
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

function landscapeStateFor(document, name) {
  const store = landscapeStates[name]
  let state = store.get(document)
  if (!state) {
    state = { generation: 0, painting: null, cards: null, disposers: [] }
    store.set(document, state)
  }
  return state
}

async function installLandscapeSheet(document, state, generation, name) {
  const view = document.defaultView
  const css = await gradients(view, name, { season: castleSeason(view) })
  if (state.generation !== generation) return
  const dispose = await adopt(document, css)
  if (state.generation !== generation) {
    dispose()
    return
  }
  state.disposers.push(dispose)
}

export function prepareCastleCards(document) {
  const view = document?.defaultView
  if (!view?.Worker) return null
  const state = landscapeStateFor(document, 'castle')
  if (state.cards) return state.cards
  const generation = state.generation
  const loading = installLandscapeSheet(document, state, generation, 'castle-cards').catch(
    (error) => {
      if (state.cards === loading) state.cards = null
      console.error(error)
    }
  )
  state.cards = loading
  return loading
}

function prepareLandscape(document, name) {
  const view = document?.defaultView
  if (!view?.Worker) return null
  const state = landscapeStateFor(document, name)
  if (state.painting) return state.painting
  const generation = state.generation
  const painting = {
    state: 'pending',
    dispose() {
      painting.onLoad = painting.onError = null
    }
  }
  state.painting = painting
  installLandscapeSheet(document, state, generation, name).then(
    () => {
      if (state.generation !== generation) return
      painting.state = 'ready'
      painting.onLoad?.()
      if (name !== 'castle') return
      const defer = view.requestIdleCallback ?? ((fn) => view.setTimeout(fn, 50))
      defer(() => {
        if (state.generation === generation) prepareCastleCards(document)
      })
    },
    (error) => {
      console.error(error)
      if (state.painting === painting) state.painting = null
      painting.state = 'failed'
      painting.onError?.()
    }
  )
  return painting
}

export function prepareCastle(document) {
  return prepareLandscape(document, 'castle')
}

export function prepareRampart(document) {
  return prepareLandscape(document, 'rampart')
}

function releaseLandscape(document, name) {
  const state = landscapeStates[name].get(document)
  if (!state) return
  state.generation += 1
  state.painting?.dispose()
  state.painting = null
  state.cards = null
  for (const dispose of state.disposers) dispose()
  state.disposers = []
}

export function releaseCastle(document) {
  releaseLandscape(document, 'castle')
}

export function releaseRampart(document) {
  releaseLandscape(document, 'rampart')
}

function unitStateFor(document) {
  let state = unitSheets.get(document)
  if (!state) {
    state = {
      map: null,
      all: null,
      screen: null,
      portraits: new Map(),
      portraitBatch: null,
      motion: new Map(),
      motionBatch: null,
      motionDisposers: [],
      motionGeneration: 0
    }
    unitSheets.set(document, state)
  }
  return state
}

export function prepareMapUnits(document) {
  const view = document?.defaultView
  if (!view?.Worker) return null
  const state = unitStateFor(document)
  if (state.map || state.all) return state.map ?? state.all
  state.map = gradients(view, 'map-units')
    .then((css) => adopt(document, css))
    .catch((error) => {
      state.map = null
      console.error(error)
    })
  return state.map
}

export function prepareAllUnits(document) {
  const view = document?.defaultView
  if (!view?.Worker) return null
  const state = unitStateFor(document)
  if (state.all) return state.all
  state.all = gradients(view, 'units')
    .then((css) => adopt(document, css))
    .catch((error) => {
      state.all = null
      console.error(error)
    })
  return state.all
}

export function preparePortrait(document, id) {
  const view = document?.defaultView
  if (!view?.Worker || !id) return null
  const state = unitStateFor(document)
  if (state.all) return state.all
  if (state.portraits.has(id)) return state.portraits.get(id)

  if (!state.portraitBatch) {
    const ids = []
    const loaded = Promise.resolve().then(async () => {
      state.portraitBatch = null
      try {
        const css = await gradients(view, 'portraits', { ids })
        await adopt(document, css)
      } catch (error) {
        for (const key of ids) state.portraits.delete(key)
        console.error(error)
      }
    })
    state.portraitBatch = { ids, loaded }
  }
  state.portraitBatch.ids.push(id)
  state.portraits.set(id, state.portraitBatch.loaded)
  return state.portraitBatch.loaded
}

function ensureScreenUnits(document, view, state) {
  if (state.all) return state.all
  if (!state.screen) {
    state.screen = gradients(view, 'units-screen')
      .then((css) => adopt(document, css))
      .catch((error) => {
        state.screen = null
        console.error(error)
      })
  }
  return state.screen
}

async function loadMotionBatch(document, view, state, base, ids, generation) {
  try {
    const fullRoster = creatures.every(
      ({ id: unitId }) => unitId === 'GRIFFIN' || ids.includes(unitId)
    )
    const css = await gradients(view, 'motion', fullRoster ? {} : { ids })
    await base
    if (state.motionGeneration !== generation) return
    const dispose = await adopt(document, css)
    if (state.motionGeneration !== generation) {
      dispose()
      return
    }
    state.motionDisposers.push(dispose)
  } catch (error) {
    for (const key of ids) state.motion.delete(key)
    console.error(error)
  }
}

export function prepareUnits(document, id) {
  const view = document?.defaultView
  if (!view?.Worker) return
  const state = unitStateFor(document)
  const base = ensureScreenUnits(document, view, state)
  if (!id || id === 'GRIFFIN') return base
  if (state.motion.has(id)) return state.motion.get(id)

  // A battle creates many stacks in one turn. Run one worker and install one
  // stylesheet for that batch, even when both armies have the same unit.
  if (!state.motionBatch) {
    const ids = []
    const generation = state.motionGeneration
    const loaded = Promise.resolve().then(() => {
      state.motionBatch = null
      return loadMotionBatch(document, view, state, base, ids, generation)
    })
    state.motionBatch = { ids, loaded }
  }
  state.motionBatch.ids.push(id)
  state.motion.set(id, state.motionBatch.loaded)
  return state.motionBatch.loaded
}

export function releaseUnitMotion(document) {
  const state = unitSheets.get(document)
  if (!state) return
  state.motionGeneration += 1
  state.motion.clear()
  state.motionBatch = null
  for (const dispose of state.motionDisposers) dispose()
  state.motionDisposers = []
}
