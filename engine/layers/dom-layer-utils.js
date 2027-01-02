export function clearLayerContainer(container) {
  if (typeof container.replaceChildren === 'function') {
    container.replaceChildren()
    return
  }

  if (Array.isArray(container.children)) {
    container.children.length = 0
  }
}

export function getLayerElementFactory(createElement) {
  if (typeof createElement === 'function') {
    return createElement
  }

  return (tagName) => document.createElement(tagName)
}

export function setStyleVar(element, name, value) {
  element?.style?.setProperty?.(name, value)
}

// Keep independent tiles on small boards. From 64 × 64 on, the three tile
// layers alone would allocate up to 12,288 elements before drawing a single unit.
export function compactMap(map) {
  return map.width * map.height >= 4096
}

// Adjacent equal tiles share a single element. The last interval ends at width.
export function forEachTileRun(map, valueAt, visit, bounds = {}) {
  const { left = 0, right = map.width, compact = compactMap(map) } = bounds
  if (left >= right) return
  let start = left
  let value = valueAt(left)
  for (let x = left + 1; x < right; x++) {
    const next = valueAt(x)
    if (compact && next === value) continue
    visit(start, x - start, value)
    value = next
    start = x
  }
  visit(start, right - start, value)
}

// Extend a horizontal run downwards only while both ends and the value match.
// A row of different terrain closes the previous rectangles at that boundary.
export function forEachTileRegion(map, valueAt, visit, bounds = {}) {
  const { left, right, top = 0, bottom = map.height, compact = compactMap(map) } = bounds
  let above = new Map()
  for (let y = top; y < bottom; y++) {
    const current = new Map()
    forEachTileRun(
      map,
      (x) => valueAt(x, y),
      (x, width, value) => {
        if (!compact) {
          visit({ x, y, width, height: 1, value })
          return
        }
        const region = above.get(x)
        if (region?.width === width && region.value === value) {
          region.height++
          above.delete(x)
          current.set(x, region)
        } else current.set(x, { x, y, width, height: 1, value })
      },
      { left, right, compact }
    )
    for (const region of above.values()) visit(region)
    above = current
  }
  for (const region of above.values()) visit(region)
}

// Input treats data-x and data-y as an exact hit. A run must use the
// pointer position and camera offset instead of snapping to its first tile.
export function setTileSpan(element, map, x, y, width, height = 1) {
  if (width > 1 || height > 1) {
    element.style.inlineSize = `${map.tileWidth * width}px`
    element.style.blockSize = `${map.tileHeight * height}px`
  } else {
    element.dataset.x = String(x)
    element.dataset.y = String(y)
  }
}
