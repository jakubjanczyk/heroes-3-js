import { clearLayerContainer, getLayerElementFactory } from './dom-layer-utils.js'
import { getMapCenteredOrigin, getTileCenter } from './layout.js'

function setAttr(node, key, value) {
  if (typeof node.setAttribute === 'function') {
    node.setAttribute(key, value)
    return
  }

  if (!node.attributes) {
    node.attributes = {}
  }
  node.attributes[key] = String(value)
}

function setClass(node, className) {
  if (typeof node.setAttribute === 'function') {
    node.setAttribute('class', className)
    return
  }

  node.className = className
}

function classWithOverLimit(baseClass, isOverLimit) {
  if (!isOverLimit) {
    return baseClass
  }
  return `${baseClass} ${baseClass}-over-limit`
}

function getDashLength(map) {
  const tileSize = Math.min(map?.tileWidth ?? 32, map?.tileHeight ?? 32)
  return Math.max(10, Math.round(tileSize * 0.65))
}

function getTargetHalfSize(map) {
  const tileSize = Math.min(map?.tileWidth ?? 32, map?.tileHeight ?? 32)
  return Math.max(5, Math.round(tileSize * 0.22))
}

function createDashLine(createElement, fromPoint, toPoint, centerPoint, isOverLimit, dashLength) {
  const dash = createSvgNode(createElement, 'line')
  setClass(dash, classWithOverLimit('path-preview-dash', isOverLimit))
  const vx = toPoint.x - fromPoint.x
  const vy = toPoint.y - fromPoint.y
  const length = Math.hypot(vx, vy)
  if (length === 0) {
    setAttr(dash, 'x1', centerPoint.x - dashLength / 2)
    setAttr(dash, 'y1', centerPoint.y)
    setAttr(dash, 'x2', centerPoint.x + dashLength / 2)
    setAttr(dash, 'y2', centerPoint.y)
    return dash
  }

  const ux = vx / length
  const uy = vy / length
  const dashHalf = dashLength / 2
  setAttr(dash, 'x1', centerPoint.x - ux * dashHalf)
  setAttr(dash, 'y1', centerPoint.y - uy * dashHalf)
  setAttr(dash, 'x2', centerPoint.x + ux * dashHalf)
  setAttr(dash, 'y2', centerPoint.y + uy * dashHalf)
  return dash
}

function normalize(x, y) {
  const length = Math.hypot(x, y)
  if (length === 0) {
    return { x: 0, y: 0 }
  }
  return { x: x / length, y: y / length }
}

function quadraticPoint(p0, p1, p2, t) {
  const mt = 1 - t
  return {
    x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
    y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y
  }
}

function approximateQuadraticLength(p0, p1, p2, steps = 24) {
  let length = 0
  let prev = p0
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps
    const point = quadraticPoint(p0, p1, p2, t)
    length += Math.hypot(point.x - prev.x, point.y - prev.y)
    prev = point
  }
  return length
}

const quadraticUnitLengthByDirectionPair = new Map()

function toDirectionKey(direction) {
  return `${direction.x.toFixed(6)},${direction.y.toFixed(6)}`
}

function getQuadraticUnitLength(inDir, outDir) {
  const key = `${toDirectionKey(inDir)}|${toDirectionKey(outDir)}`
  const cached = quadraticUnitLengthByDirectionPair.get(key)
  if (typeof cached === 'number') {
    return cached
  }

  const unitStart = { x: -inDir.x, y: -inDir.y }
  const unitControl = { x: 0, y: 0 }
  const unitEnd = { x: outDir.x, y: outDir.y }
  const unitLength = approximateQuadraticLength(unitStart, unitControl, unitEnd)
  quadraticUnitLengthByDirectionPair.set(key, unitLength)
  return unitLength
}

function createCornerCurve(
  createElement,
  prevPoint,
  centerPoint,
  nextPoint,
  isOverLimit,
  dashLength
) {
  const inDir = normalize(centerPoint.x - prevPoint.x, centerPoint.y - prevPoint.y)
  const outDir = normalize(nextPoint.x - centerPoint.x, nextPoint.y - centerPoint.y)
  if (inDir.x === outDir.x && inDir.y === outDir.y) {
    return null
  }

  // Scale turn geometry so curved segment length matches straight dash length.
  const unitLength = getQuadraticUnitLength(inDir, outDir)
  const cornerRadius = unitLength === 0 ? dashLength / 2 : dashLength / unitLength

  const corner = createSvgNode(createElement, 'path')
  setClass(corner, classWithOverLimit('path-preview-corner', isOverLimit))
  const startX = centerPoint.x - inDir.x * cornerRadius
  const startY = centerPoint.y - inDir.y * cornerRadius
  const endX = centerPoint.x + outDir.x * cornerRadius
  const endY = centerPoint.y + outDir.y * cornerRadius
  const d = `M ${startX} ${startY} Q ${centerPoint.x} ${centerPoint.y} ${endX} ${endY}`
  setAttr(corner, 'd', d)
  return corner
}

function createSvgNode(createElement, tagName) {
  if (typeof document !== 'undefined' && typeof document.createElementNS === 'function') {
    return document.createElementNS('http://www.w3.org/2000/svg', tagName)
  }
  return createElement(tagName)
}

// A corner curve on each tile where the path turns and a dash on every other tile up to the
// target; steps past `maxAffordableSteps` are drawn over the limit.
function appendPathSegments(
  svg,
  path,
  { makeElement, map, origin, dashLength, maxAffordableSteps }
) {
  const points = path.map((tile) => getTileCenter({ map, tile, origin }))
  const isOverLimit = (index) => index > maxAffordableSteps
  const markTile = (node, index) => {
    setAttr(node, 'data-x', path[index].x)
    setAttr(node, 'data-y', path[index].y)
    svg.appendChild(node)
  }

  for (let i = 1; i < points.length - 1; i += 1) {
    const [previous, current, next] = [points[i - 1], points[i], points[i + 1]]
    const corner = createCornerCurve(
      makeElement,
      previous,
      current,
      next,
      isOverLimit(i),
      dashLength
    )
    const node =
      corner ?? createDashLine(makeElement, previous, current, current, isOverLimit(i), dashLength)
    markTile(node, i)
  }
}

function createTargetMarker(tile, className, { makeElement, map, origin }) {
  const center = getTileCenter({ map, tile, origin })
  const halfSize = getTargetHalfSize(map)
  const target = createSvgNode(makeElement, 'g')
  setClass(target, 'path-preview-target')
  setAttr(target, 'data-x', tile.x)
  setAttr(target, 'data-y', tile.y)

  for (const direction of [1, -1]) {
    const slash = createSvgNode(makeElement, 'line')
    setClass(slash, className)
    setAttr(slash, 'x1', center.x - direction * halfSize)
    setAttr(slash, 'y1', center.y - halfSize)
    setAttr(slash, 'x2', center.x + direction * halfSize)
    setAttr(slash, 'y2', center.y + halfSize)
    target.appendChild(slash)
  }

  return target
}

const previousRenderByContainer = new WeakMap()

function sameTile(a, b) {
  return Boolean(a && b && a.x === b.x && a.y === b.y)
}

function isOneStepAhead(previousPath, nextPath) {
  if (!Array.isArray(previousPath) || previousPath.length !== nextPath.length + 1) {
    return false
  }
  for (let i = 0; i < nextPath.length; i += 1) {
    if (!sameTile(previousPath[i + 1], nextPath[i])) {
      return false
    }
  }
  return true
}

function updateSegmentClasses(svg, segmentCount, maxAffordableSteps) {
  const children = svg.children
  for (let i = 0; i < segmentCount; i += 1) {
    const node = children[i]
    if (!node) break
    const base = node.tagName === 'path' ? 'path-preview-corner' : 'path-preview-dash'
    setClass(node, classWithOverLimit(base, i + 1 > maxAffordableSteps))
  }
  const target = children[segmentCount]
  if (!target?.children) return
  const targetClass = classWithOverLimit(
    'path-preview-target-line',
    segmentCount + 1 > maxAffordableSteps
  )
  for (const line of target.children) {
    setClass(line, targetClass)
  }
}

function isSamePath(a, b) {
  if (!Array.isArray(a) || a.length !== b.length) {
    return false
  }
  for (let i = 0; i < b.length; i += 1) {
    if (!sameTile(a[i], b[i])) {
      return false
    }
  }
  return true
}

function tryAdvanceExistingPreview(container, { path, effectiveTarget, maxAffordableSteps }) {
  const prev = previousRenderByContainer.get(container)
  if (!prev || prev.svg.parentNode !== container || !sameTile(prev.targetTile, effectiveTarget)) {
    return false
  }
  const same = isSamePath(prev.path, path)
  const stepped = !same && isOneStepAhead(prev.path, path)
  if (!same && !stepped) {
    return false
  }
  if (stepped && prev.path.length >= 3 && prev.svg.firstElementChild) {
    prev.svg.firstElementChild.remove()
  }
  const segmentCount = Math.max(0, path.length - 2)
  const expectedAffordable = stepped ? prev.maxAffordableSteps - 1 : prev.maxAffordableSteps
  const prevRemainingOver = prev.path.length - 1 > prev.maxAffordableSteps
  const nextRemainingOver = path.length - 1 > maxAffordableSteps
  if (expectedAffordable !== maxAffordableSteps || prevRemainingOver !== nextRemainingOver) {
    updateSegmentClasses(prev.svg, segmentCount, maxAffordableSteps)
  }
  previousRenderByContainer.set(container, {
    svg: prev.svg,
    path: path.slice(),
    targetTile: effectiveTarget,
    maxAffordableSteps
  })
  return true
}

export function renderPathPreviewLayer({
  container,
  map,
  path = null,
  targetTile = null,
  maxAffordableSteps = Number.POSITIVE_INFINITY,
  createElement
}) {
  const effectiveTarget = targetTile ?? (path && path.length > 0 ? path[path.length - 1] : null)
  const hasPath = Array.isArray(path) && path.length >= 2

  if (!hasPath && !effectiveTarget) {
    previousRenderByContainer.delete(container)
    clearLayerContainer(container)
    return
  }

  if (
    hasPath &&
    tryAdvanceExistingPreview(container, { path, effectiveTarget, maxAffordableSteps })
  ) {
    return
  }

  const makeElement = getLayerElementFactory(createElement)
  clearLayerContainer(container)

  const isTargetOverLimit = hasPath && path.length - 1 > maxAffordableSteps
  const origin = getMapCenteredOrigin()
  const dashLength = getDashLength(map)
  const svg = createSvgNode(makeElement, 'svg')
  setClass(svg, 'path-preview-svg')

  const segment = { makeElement, map, origin, dashLength, maxAffordableSteps }
  if (hasPath) {
    appendPathSegments(svg, path, segment)
  }

  if (effectiveTarget) {
    const className = classWithOverLimit('path-preview-target-line', isTargetOverLimit)
    svg.appendChild(createTargetMarker(effectiveTarget, className, segment))
  }

  container.appendChild(svg)
  previousRenderByContainer.set(container, {
    svg,
    path: hasPath ? path.slice() : null,
    targetTile: effectiveTarget,
    maxAffordableSteps
  })
}
