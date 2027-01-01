export function observeVisibleSprites(layer, batchSprites) {
  const sprites = layer.querySelectorAll?.('[data-sprite]')
  if (!sprites?.length) return
  const Observer = layer.ownerDocument?.defaultView?.IntersectionObserver
  if (!Observer) {
    for (const sprite of sprites) sprite.dataset.nearby = ''
    return
  }
  const observer = spriteObserver(layer, batchSprites)
  for (const sprite of sprites) observer.add(sprite)
  return observer
}

export function spriteObserver(layer, batchSprites) {
  const Observer = layer.ownerDocument.defaultView.IntersectionObserver
  const batch = batchSprites?.(layer)
  const nearby = new Observer(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (target.parentNode !== layer) continue
        target.toggleAttribute('data-nearby', isIntersecting)
        batch?.change(target, isIntersecting)
      }
      batch?.update()
    },
    { root: layer.closest('.viewport'), rootMargin: '24px' }
  )
  return {
    add(sprite) {
      nearby.observe(sprite)
    },
    remove(sprite, defer = false) {
      nearby.unobserve(sprite)
      batch?.change(sprite, false)
      if (!defer) batch?.update()
    },
    update() {
      batch?.update()
    },
    disconnect() {
      nearby.disconnect()
      batch?.disconnect()
    }
  }
}
