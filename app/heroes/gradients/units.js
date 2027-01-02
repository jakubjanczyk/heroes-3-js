import { creatures } from '../presentation/creatures/index.js'
import { adopt, gradients } from './loader.js'

const unitSheets = new WeakMap()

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
  if (state.screen) return state.screen
  state.screen = gradients(view, 'units-screen')
    .then((css) => adopt(document, css))
    .catch((error) => {
      state.screen = null
      console.error(error)
    })
  return state.screen
}

async function loadMotionBatch({ document, view, state, base, ids, generation }) {
  state.motionBatch = null
  try {
    const fullRoster = creatures.every(({ id }) => id === 'GRIFFIN' || ids.includes(id))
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
    const loaded = Promise.resolve().then(() =>
      loadMotionBatch({ document, view, state, base, ids, generation })
    )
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
  state.motionBatch = null
  state.motion.clear()
  for (const dispose of state.motionDisposers) dispose()
  state.motionDisposers = []
}
