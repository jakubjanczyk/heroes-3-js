import { sizes } from '../presentation/castle-sites.js'
import { creatures } from '../presentation/creatures/index.js'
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

function gradients(view, name, { season, keep, ids } = {}) {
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
    worker.postMessage({ name, season, keep, recipe, ids })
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
      : gradients(view, 'castle', { season, keep }).catch((error) => {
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

export function prepareUnits(document, id) {
  const view = document?.defaultView
  if (!view?.Worker || !view.CSSStyleSheet?.prototype.replace) return
  let sheets = unitSheets.get(document)
  if (!sheets) {
    const base = gradients(view, 'units')
      .then((css) => adopt(document, css))
      .catch((error) => {
        document.documentElement.dataset.unitFallback = ''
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
