import { install } from './loader.js'

const landscapeStates = {
  castle: new WeakMap(),
  rampart: new WeakMap()
}

function castleSeason(view) {
  const params = new URLSearchParams(view.location.search)
  return Math.max(0, ['day', 'sunset', 'winter'].indexOf(params.get('castle')))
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

async function installLandscapeSheet(document, state, generation, name, options) {
  const dispose = await install(document, name, options)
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
  const loading = installLandscapeSheet(document, state, generation, 'castle-cards', {
    season: castleSeason(view)
  }).catch((error) => {
    if (state.cards === loading) state.cards = null
    console.error(error)
  })
  state.cards = loading
  return loading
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
  const options = { season: name === 'castle' ? castleSeason(view) : -1 }
  installLandscapeSheet(document, state, generation, name, options).then(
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
