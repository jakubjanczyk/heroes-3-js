const preparations = new WeakMap()

async function install(document, { module, css }) {
  const view = document.defaultView
  if (module) {
    const url = view.URL.createObjectURL(module)
    try {
      await view.CSS.paintWorklet.addModule(url)
    } finally {
      view.URL.revokeObjectURL(url)
    }
  }
  const style = document.createElement('style')
  style.dataset.castle = ''
  style.textContent = css
  document.head.append(style)
}

export function prepareCastle(document) {
  const view = document.defaultView
  if (!view?.Worker) return null
  const previous = preparations.get(document)
  if (previous) return previous

  let worker
  const painting = {
    state: 'pending',
    dispose() {
      // Paint registrations last for the document. Reuse them across game restarts.
      painting.onLoad = painting.onError = null
    }
  }
  preparations.set(document, painting)
  function fail() {
    if (painting.state !== 'pending') return
    worker?.terminate()
    preparations.delete(document)
    painting.state = 'failed'
    painting.onError?.()
  }
  async function finish({ data }) {
    worker.terminate()
    if (!data) return fail()
    try {
      await install(document, data)
    } catch (error) {
      console.error(error)
      return fail()
    }
    painting.state = 'ready'
    painting.onLoad?.()
  }
  try {
    worker = new view.Worker(new URL('./castle-worker.js', import.meta.url), { type: 'module' })
    worker.onmessage = finish
    worker.onerror = worker.onmessageerror = fail
    worker.postMessage({
      style: new URLSearchParams(view.location.search).get('castle'),
      worklet: Boolean(view.CSS?.paintWorklet && Uint8Array.fromBase64)
    })
  } catch {
    queueMicrotask(fail)
  }
  return painting
}
