import { entityRenderer } from '../../engine/layers/entity-layer.js'
import { spriteObserver } from './visible-sprites.js'

// Store scenario indices so that overlapping objects retain their original
// paint order whichever direction the camera arrives from.
const side = 8
const margin = 2

function spatialIndex(entities, offsets, definitions, map) {
  const fixed = []
  const buckets = new Map()
  const columns = Math.ceil(map.width / side)
  for (const [index, entity] of entities.entries()) {
    const parts = offsets(entity, definitions)
    if (!parts?.length) {
      fixed.push(index)
      continue
    }
    for (const part of parts) {
      const x = entity.tile.x + part.x
      const y = entity.tile.y + part.y
      if (x < 0 || y < 0 || x >= map.width || y >= map.height) continue
      const key = Math.floor(y / side) * columns + Math.floor(x / side)
      if (!buckets.has(key)) buckets.set(key, [])
      buckets.get(key).push(index)
    }
  }

  return ({ left, top, right, bottom }) => {
    const indices = new Set(fixed)
    for (let y = top; y < bottom; y++) {
      for (let x = left; x < right; x++) {
        const bucket = buckets.get(y * columns + x)
        if (bucket) for (const index of bucket) indices.add(index)
      }
    }
    return indices
  }
}

function bounds(map, { offset, viewportSize }) {
  const x = -offset.x / map.tileWidth
  const y = -offset.y / map.tileHeight
  const right = x + viewportSize.width / map.tileWidth
  const bottom = y + viewportSize.height / map.tileHeight
  return {
    left: Math.floor(Math.max(0, x - margin) / side),
    top: Math.floor(Math.max(0, y - margin) / side),
    right: Math.ceil(Math.min(map.width, right + margin) / side),
    bottom: Math.ceil(Math.min(map.height, bottom + margin) / side)
  }
}

export function windowEntities(options, presentation, definitions, camera) {
  const { container, entities, map } = options
  const end = container.ownerDocument.createComment('End of map objects')
  container.replaceChildren(end)
  const render = entityRenderer(options)
  const visible = spatialIndex(entities, presentation.windowOffsets, definitions, map)
  const sprites = spriteObserver(container, presentation.batchSprites)
  const mounted = new Map()
  const removed = new Set()
  let previous

  function mount(index, anchor) {
    const entity = entities[index]
    if (removed.has(entity.id)) return
    const element = render(entity)
    if (!element) return
    container.insertBefore(element, anchor)
    mounted.set(index, element)
    if (element.dataset.sprite) sprites.add(element)
    return element
  }

  function update(indices) {
    for (const [index, element] of mounted) {
      if (indices.has(index)) continue
      if (element.dataset.sprite) sprites.remove(element, true)
      element.remove()
      mounted.delete(index)
    }
    let anchor = end
    for (const index of [...indices].sort((a, b) => b - a)) {
      anchor = mounted.get(index) ?? mount(index, anchor) ?? anchor
    }
    sprites.update()
  }

  function pan(next) {
    camera = next
    const area = bounds(map, camera)
    if (previous && Object.keys(area).every((key) => previous[key] === area[key])) return
    previous = area
    update(visible(area))
  }

  const resize = new container.ownerDocument.defaultView.ResizeObserver(([entry]) => {
    if (entry.contentRect.width && entry.contentRect.height) {
      pan({ offset: camera.offset, viewportSize: entry.contentRect })
    }
  })
  resize.observe(container)
  pan(camera)
  return {
    pan,
    forget(id) {
      removed.add(id)
      for (const index of mounted.keys()) {
        if (entities[index].id === id) mounted.delete(index)
      }
    },
    remove: sprites.remove,
    disconnect() {
      resize.disconnect()
      sprites.disconnect()
    }
  }
}
