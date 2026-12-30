const loadedByDocument = new WeakMap()

export function ensureStyle(document, href, { layered = true } = {}) {
  if (!document?.head || !document.defaultView) return
  let loaded = loadedByDocument.get(document)
  if (!loaded) {
    loaded = new Set()
    loadedByDocument.set(document, loaded)
  }
  const url = new URL(href, document.baseURI).href
  if (loaded.has(url)) return
  loaded.add(url)
  if (layered) {
    const style = document.createElement('style')
    style.textContent = `@import url("${url}") layer(ui);`
    document.head.append(style)
    return
  }
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = url
  document.head.append(link)
}
