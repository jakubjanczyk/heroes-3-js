const preparations = new WeakMap()

function selector(kind) {
  const closeUp = ':is([data-castle-art=SHIPYARD],[data-castle-art=PORTAL_OF_GLORY])'
  if (kind === 'LAND')
    return `.castle-landscape,.castle-scene .town-screen__buildings::after,.town-hall__picture:has(${closeUp})::before`
  if (kind === 'CARD')
    return `.town-hall__picture:has([data-castle-art]:not(${closeUp}))::before,.mage-guild__window.castle-view::before`
  return `[data-castle-art="${kind}"]`
}

async function install(document, { drawings, style, image }) {
  const view = document.defaultView
  const url = view.URL.createObjectURL(image)
  try {
    const atlas = new view.Image()
    atlas.src = url
    await Promise.all([
      atlas.decode(),
      view.CSS?.paintWorklet?.addModule(new URL('./castle-paint.js', import.meta.url))
    ])
    const rules = drawings.map(({ kind, width, height, left, top, outline }) => {
      const hit = outline
        ? `--site-outline:polygon(${outline.map(([x, y]) => `${x}px ${y}px`).join(',')});`
        : ''
      const background = `url("${url}") ${-left}px ${-top}px / ${atlas.naturalWidth}px ${atlas.naturalHeight}px no-repeat`
      return `${selector(kind)}{${hit}--piece-width:${width}px;--piece-height:${height}px;background:${background}}`
    })
    rules.push(`.castle-scene{--castle-season:${style}}`)
    const sheet = document.createElement('style')
    sheet.dataset.castle = ''
    sheet.textContent = rules.join('')
    document.head.append(sheet)
  } catch (error) {
    view.URL.revokeObjectURL(url)
    throw error
  }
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
      style: new URLSearchParams(view.location.search).get('castle')
    })
  } catch {
    queueMicrotask(fail)
  }
  return painting
}
