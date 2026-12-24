export function observeVisibleSprites(layer, batchSprites) {
  const sprites = layer.querySelectorAll?.('[data-sprite]')
  if (!sprites?.length) return
  const Observer = layer.ownerDocument?.defaultView?.IntersectionObserver
  if (!Observer) {
    for (const sprite of sprites) sprite.dataset.nearby = ''
    return
  }
  const batch = batchSprites?.(layer)
  const nearby = new Observer(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        target.toggleAttribute('data-nearby', isIntersecting)
        batch?.change(target, isIntersecting)
      }
      batch?.update()
    },
    { rootMargin: '24px', scrollMargin: '24px' }
  )
  for (const sprite of sprites) nearby.observe(sprite)
  return {
    remove(sprite) {
      nearby.unobserve(sprite)
      batch?.change(sprite, false)
      batch?.update()
    },
    disconnect() {
      nearby.disconnect()
      batch?.disconnect()
    }
  }
}
