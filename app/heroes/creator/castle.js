const preparations = new WeakMap()

export function prepareCastle(document) {
  const view = document.defaultView
  if (!view?.Worker) return null
  const previous = preparations.get(document)
  if (previous) return previous

  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.dataset.castle = ''
  let worker
  let url
  const painting = {
    state: 'pending',
    dispose() {
      worker?.terminate()
      link.remove()
      if (url) view.URL.revokeObjectURL(url)
      link.onload = link.onerror = null
      preparations.delete(document)
      painting.state = 'disposed'
    }
  }
  preparations.set(document, painting)
  function fail() {
    if (painting.state !== 'pending') return
    painting.dispose()
    painting.state = 'failed'
    painting.onError?.()
  }
  function finish() {
    if (painting.state !== 'pending') return
    painting.state = 'ready'
    view.URL.revokeObjectURL(url)
    url = null
    painting.onLoad?.()
  }
  function install({ data }) {
    worker.terminate()
    if (painting.state !== 'pending') return
    if (!data) return fail()
    url = view.URL.createObjectURL(data)
    link.onload = finish
    link.onerror = fail
    link.href = url
    document.head.append(link)
  }
  try {
    worker = new view.Worker(new URL('./castle-worker.js', import.meta.url), { type: 'module' })
    worker.onmessage = install
    worker.onerror = worker.onmessageerror = fail
    worker.postMessage(new URLSearchParams(view.location.search).get('castle'))
  } catch {
    queueMicrotask(fail)
  }
  return painting
}
