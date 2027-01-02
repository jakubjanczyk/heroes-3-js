const loadedByDocument = new WeakMap()

async function adoptLayeredStyle(document, url) {
  const response = await document.defaultView.fetch(url)
  if (!response.ok) return false
  const css = await response.text()
  const sheet = new document.defaultView.CSSStyleSheet({ baseURL: url })
  await sheet.replace(`@layer ui {\n${css}\n}`)
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
  return true
}

export function ensureStyle(document, href, { layered = true } = {}) {
  if (!document?.head || !document.defaultView || document.getElementById('app-styles')) return
  let loaded = loadedByDocument.get(document)
  if (!loaded) {
    loaded = new Map()
    loadedByDocument.set(document, loaded)
  }
  const url = new URL(href, document.baseURI).href
  const existing = loaded.get(url)
  if (existing && (existing === true || existing.isConnected)) return
  const view = document.defaultView
  if (layered && typeof view.CSSStyleSheet === 'function' && typeof view.fetch === 'function') {
    loaded.set(url, true)
    adoptLayeredStyle(document, url)
      .then((ok) => {
        if (!ok) loaded.delete(url)
      })
      .catch(() => {
        loaded.delete(url)
      })
    return
  }
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = url
  link.dataset.lazyStyle = ''
  document.head.append(link)
  loaded.set(url, link)
}
