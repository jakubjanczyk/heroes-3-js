export function observeVisibleSprites(layer) {
  const sprites = layer.querySelectorAll?.('[data-sprite]')
  if (!sprites?.length) return
  const Observer = layer.ownerDocument?.defaultView?.IntersectionObserver
  if (!Observer) {
    for (const sprite of sprites) sprite.dataset.nearby = ''
    return
  }
  const nearby = new Observer(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        target.toggleAttribute('data-nearby', isIntersecting)
      }
    },
    { rootMargin: '24px', scrollMargin: '24px' }
  )
  for (const sprite of sprites) nearby.observe(sprite)
  return nearby
}
