import { creatures } from '../presentation/creatures/index.js'

const preparations = new WeakMap()

function gradients(view, name, { season, ids } = {}) {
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
    worker.postMessage({ name, season, ids })
  })
}

async function install(document) {
  const view = document.defaultView
  const params = new URLSearchParams(view.location.search)
  const season = Math.max(0, ['day', 'sunset', 'winter'].indexOf(params.get('castle')))
  const css = await gradients(view, 'castle', { season })
  await adopt(document, css)
}

export function prepareCastle(document) {
  if (!document.defaultView?.Worker) return null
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
