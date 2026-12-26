import { griffinFlock } from './griffin-flock.js'

// The gallery uses the same keyframes in creature-art.css. On a busy map
// wake only at a pose change, with neighbouring stacks half a cycle apart.
const cycle = 5300
const phases = 16
const watch = [
  [70, 7],
  [86, 0]
]
const flap = [
  [64, 1],
  [69, 2],
  [74, 3],
  [78, 2],
  [82, 1],
  [86, 0]
]

function stagger(frames) {
  return Array.from({ length: phases }, (_, index) => ({
    offset: (index * cycle) / phases,
    frames,
    sprites: new Set(),
    pose: 0
  }))
}

// Spread repaints over time while keeping each one local. Each 8 × 4
// block has two groups arranged like the squares of a chessboard.
function phaseAt(x, y) {
  const block = 7 * Math.floor(x / 8) + 13 * Math.floor(y / 4)
  return (block + ((x + y) % 2) * (phases / 2)) % phases
}

function show(sprite, pose) {
  if (pose) sprite.style.setProperty('--pose', String(pose))
  else sprite.style.removeProperty('--pose')
}

function track(group, sprite, visible) {
  if (visible) {
    group.sprites.add(sprite)
    if (group.pose) show(sprite, group.pose)
  } else if (group.sprites.delete(sprite)) show(sprite, 0)
}

function advance(group, now, running) {
  const time = (now + group.offset) % cycle
  let pose = 0
  let delay = Infinity
  if (running && group.sprites.size) {
    for (const [percent, next] of group.frames) {
      const remaining = (percent * cycle) / 100 - time
      if (remaining > 0) {
        delay = remaining
        break
      }
      pose = next
    }
    if (delay === Infinity) delay = cycle - time + (group.frames[0][0] * cycle) / 100
  }
  if (pose !== group.pose) {
    group.pose = pose
    for (const sprite of group.sprites) show(sprite, pose)
  }
  return delay
}

export function mapAnimations(layer) {
  const flock = griffinFlock(layer)
  const document = layer.ownerDocument
  const view = document.defaultView
  const reduced = view.matchMedia('(prefers-reduced-motion: reduce)')
  const guards = stagger(watch)
  const custom = document.documentElement.hasAttribute('data-custom-griffin') && stagger(flap)
  const groups = custom ? guards.concat(custom) : guards
  let timer

  function sync() {
    view.clearTimeout(timer)
    const running = !reduced.matches && !document.hidden
    const now = view.performance.now()
    const delay = Math.min(...groups.map((group) => advance(group, now, running)))
    if (Number.isFinite(delay)) timer = view.setTimeout(sync, Math.ceil(delay))
  }

  reduced.addEventListener('change', sync)
  document.addEventListener('visibilitychange', sync)
  return {
    change(sprite, visible) {
      const { sprite: kind, tileX, tileY } = sprite.dataset
      if (!kind || !sprite.classList.contains('entity--monster')) return
      if (kind === 'royal_griffin' || (kind === 'griffin' && !custom)) {
        flock.change(sprite, visible)
        return
      }
      const sequence = kind === 'griffin' ? custom : guards
      const group = sequence[phaseAt(Number(tileX), Number(tileY))]
      if (visible && document.documentElement.hasAttribute('data-unit-fallback')) {
        sprite.style.setProperty('--watch-delay', `-${group.offset}ms`)
      }
      track(group, sprite, visible && sprite.parentNode === layer)
    },
    update() {
      sync()
      flock.update()
    },
    disconnect() {
      view.clearTimeout(timer)
      reduced.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
      for (const group of groups) {
        advance(group, 0, false)
        group.sprites.clear()
      }
      flock.disconnect()
    }
  }
}
