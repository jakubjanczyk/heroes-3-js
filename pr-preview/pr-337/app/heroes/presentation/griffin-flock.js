// A moving layer per wing is expensive on crowded maps. Three shared layers
// change pose together, with different starting poses for neighbouring stacks.
export function griffinFlock(layer) {
  const document = layer.ownerDocument
  const custom = document.documentElement.hasAttribute('data-custom-griffin')
  const nearby = new Map()
  let planes
  function mount(sprite) {
    const sequence = (Number(sprite.dataset.tileX) + 2 * Number(sprite.dataset.tileY)) % 3
    const wings = planes.map((plane, index) => {
      const wing = document.createElement('span')
      wing.className = 'griffin-wing'
      wing.dataset.feathers = sprite.dataset.sprite
      wing.dataset.angle = String((index + sequence) % 3)
      wing.style.transform = sprite.style.transform
      plane.append(wing)
      return wing
    })
    nearby.set(sprite, wings)
    sprite.dataset.flock = ''
  }
  function release(sprite) {
    for (const wing of nearby.get(sprite) ?? []) wing.remove()
    sprite.removeAttribute('data-flock')
  }
  function clear() {
    for (const plane of planes) plane.remove()
    layer.removeAttribute('data-grouped-wings')
    planes = null
    for (const sprite of nearby.keys()) {
      sprite.removeAttribute('data-flock')
      nearby.set(sprite, null)
    }
  }
  function update() {
    if (planes && nearby.size < 32) clear()
    if (planes || nearby.size < 48) return
    // A flag changes only when the flock forms or disperses. Checking siblings
    // in CSS would invalidate the other guards whenever a region enters the map.
    layer.dataset.groupedWings = ''
    planes = [0, 1, 2].map((phase) => {
      const plane = document.createElement('div')
      plane.className = 'griffin-flight'
      plane.dataset.phase = String(phase)
      plane.setAttribute('aria-hidden', 'true')
      layer.append(plane)
      return plane
    })
    for (const sprite of nearby.keys()) mount(sprite)
  }
  return {
    change(sprite, visible) {
      const kind = sprite.dataset.sprite
      if (kind !== 'royal_griffin' && (kind !== 'griffin' || custom)) return
      if (visible && sprite.parentNode === layer) {
        if (nearby.has(sprite)) return
        const { tileX, tileY } = sprite.dataset
        sprite.style.setProperty('--flap-start', `-${(Number(tileX) + 3 * Number(tileY)) % 4}s`)
        if (planes) mount(sprite)
        else nearby.set(sprite, null)
      } else if (nearby.has(sprite)) {
        release(sprite)
        nearby.delete(sprite)
      }
    },
    update,
    disconnect() {
      if (planes) clear()
      nearby.clear()
    }
  }
}
