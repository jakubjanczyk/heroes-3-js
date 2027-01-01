import { griffinFlock } from './griffin-flock.js'

export function mapAnimations(layer) {
  const flock = griffinFlock(layer)
  return {
    change(sprite, visible) {
      const { sprite: kind } = sprite.dataset
      if (!kind || !sprite.classList.contains('entity--monster')) return
      if (kind === 'royal_griffin' || kind === 'griffin') {
        flock.change(sprite, visible)
      }
    },
    update() {
      flock.update()
    },
    disconnect() {
      flock.disconnect()
    }
  }
}
