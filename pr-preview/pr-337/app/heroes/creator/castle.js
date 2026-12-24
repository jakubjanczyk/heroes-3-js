import { sizes } from '../presentation/castle-sites.js'
import { parseRecipe } from './recipe.js'

const preparations = new WeakMap()

function paintSizes() {
  return Object.entries(sizes)
    .map(
      ([id, [, , width, height]]) =>
        `[data-castle-art="${id}"]{--building:${id};--piece-width:${width}px;--piece-height:${height}px}`
    )
    .join('')
}

function gradients(view, name, season, keep) {
  return new Promise((resolve, reject) => {
    const worker = new view.Worker(new URL('./castle-gradients.js', import.meta.url), {
      type: 'module'
    })
    worker.onmessage = ({ data }) => {
      worker.terminate()
      if (data) resolve(data)
      else reject(Error('Castle drawing failed'))
    }
    worker.onerror = (error) => {
      worker.terminate()
      reject(error)
    }
    const recipe =
      name === 'units'
        ? parseRecipe(new URLSearchParams(view.location.search).get('griffin'))
        : null
    worker.postMessage({ name, season, keep, recipe })
  })
}

async function install(document) {
  const view = document.defaultView
  const params = new URLSearchParams(view.location.search)
  const season = Math.max(0, ['day', 'sunset', 'winter'].indexOf(params.get('castle')))
  const keep = params.get('keep') === 'wasm'
  const entry = keep ? '../paint/keep/register.js' : '../paint/register.js'
  const registration = view.CSS.paintWorklet.addModule(new URL(entry, import.meta.url))
  const styles =
    params.get('townArt') === 'paint'
      ? paintSizes()
      : gradients(view, 'castle', season, keep).catch((error) => {
          console.error(error)
          return paintSizes()
        })
  const [, css] = await Promise.all([registration, styles])
  await adopt(document, css)
  if (keep) document.documentElement.dataset.keep = 'wasm'
  document.documentElement.style.setProperty('--castle-season', season)
}

export function prepareCastle(document) {
  if (!document.defaultView?.CSS?.paintWorklet) return null
  const previous = preparations.get(document)
  if (previous) return previous
  const painting = {
    state: 'pending',
    dispose() {
      painting.onLoad = painting.onError = null
    }
  }
  preparations.set(document, painting)
  install(document).then(
    () => {
      painting.state = 'ready'
      painting.onLoad?.()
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
  const sheet = new document.defaultView.CSSStyleSheet()
  await sheet.replace(css)
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
}

const unitSheets = new WeakMap()

export function prepareUnits(document, moving = false) {
  const view = document?.defaultView
  if (!view?.Worker || !view.CSSStyleSheet?.prototype.replace) return
  if (!unitSheets.has(document)) unitSheets.set(document, new Map())
  const sheets = unitSheets.get(document)
  const name = moving ? 'motion' : 'units'
  if (!sheets.has(name)) {
    const base = moving ? prepareUnits(document) : null
    const loaded = Promise.all([gradients(view, name), base])
      .then(([css]) => adopt(document, css))
      .catch((error) => {
        if (!moving) document.documentElement.dataset.unitFallback = ''
        sheets.delete(name)
        console.error(error)
      })
    sheets.set(name, loaded)
  }
  return sheets.get(name)
}
