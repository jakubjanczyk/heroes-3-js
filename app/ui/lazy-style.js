const loadedByDocument = new WeakMap()

export function ensureStyle(document, href, { layered = true } = {}) {
  if (!document?.head || !document.defaultView || document.getElementById('app-styles')) return
  let loaded = loadedByDocument.get(document)
  if (!loaded) {
    loaded = new Map()
    loadedByDocument.set(document, loaded)
  }
  const url = new URL(href, document.baseURI).href
  if (loaded.get(url)?.isConnected) return
  if (layered) {
    const style = document.createElement('style')
    style.dataset.lazyStyle = ''
    style.textContent = `@layer base, shell, layers, ui;\n@import url("${url}") layer(ui);`
    const anchor = document.head.querySelector('link[rel="stylesheet"][href$="styles.css"]')
    if (anchor) anchor.before(style)
    else document.head.append(style)
    loaded.set(url, style)
    return
  }
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = url
  link.dataset.lazyStyle = ''
  document.head.append(link)
  loaded.set(url, link)
}
