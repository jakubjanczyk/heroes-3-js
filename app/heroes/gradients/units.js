import { creatures } from '../presentation/creatures/index.js'
import { adopt, gradients } from './loader.js'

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
