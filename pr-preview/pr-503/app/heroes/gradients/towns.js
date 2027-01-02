import { install, sheetLoader } from './loader.js'

const castlePreparations = new WeakMap()
const rampartPreparations = new WeakMap()

const loadCards = sheetLoader('castle-cards')

function castleSeason(view) {
  const params = new URLSearchParams(view.location.search)
  return Math.max(0, ['day', 'sunset', 'winter'].indexOf(params.get('castle')))
}

export function prepareCastleCards(document) {
  if (!document?.defaultView?.Worker) return null
  return loadCards(document, { season: castleSeason(document.defaultView) })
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
  install(document, name, { season: name === 'castle' ? castleSeason(view) : -1 }).then(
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
