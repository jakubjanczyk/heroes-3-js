const STORAGE_KEY = 'fps-overlay-visible'
const BAR_COUNT = 30
const SAMPLE_WINDOW = 60
const UPDATE_INTERVAL_MS = 250
const MAX_FRAME_GAP_MS = 1000
const DROP_THRESHOLD_MS = 20
const LONG_FRAME_MS = 50
const BAR_SCALE_MS = 50

function readStoredVisibility(storage) {
  try {
    const raw = storage?.getItem?.(STORAGE_KEY)
    return raw === null || raw === undefined ? true : raw !== 'false'
  } catch {
    return true
  }
}

function writeStoredVisibility(storage, visible) {
  try {
    storage?.setItem?.(STORAGE_KEY, String(visible))
  } catch {}
}

function fpsTone(fps) {
  if (fps >= 50) return 'good'
  if (fps >= 30) return 'warn'
  return 'poor'
}

function frameTone(ms) {
  if (ms <= DROP_THRESHOLD_MS) return 'good'
  if (ms <= LONG_FRAME_MS) return 'warn'
  return 'poor'
}

function summarizeFrames(samples, count) {
  let sum = 0
  let max = 0
  let over20 = 0
  let over50 = 0
  for (let i = 0; i < count; i += 1) {
    const dt = samples[i]
    sum += dt
    if (dt > max) max = dt
    if (dt > DROP_THRESHOLD_MS) over20 += 1
    if (dt > LONG_FRAME_MS) over50 += 1
  }
  const avg = count ? sum / count : 0
  const fps = avg > 0 ? Math.round(1000 / avg) : 0
  return { fps, avg, max, over20, over50 }
}

function buildOverlayDom(document) {
  const root = document.createElement('details')
  root.className = 'fps-overlay'
  root.setAttribute('aria-label', 'FPS tracker')

  const toggle = document.createElement('summary')
  toggle.className = 'fps-overlay__toggle'
  toggle.textContent = '-- fps'

  const body = document.createElement('div')
  body.className = 'fps-overlay__body'

  const stats = document.createElement('div')
  stats.className = 'fps-overlay__stats'

  const spark = document.createElement('div')
  spark.className = 'fps-overlay__spark'
  spark.setAttribute('aria-hidden', 'true')
  const bars = Array.from({ length: BAR_COUNT }, () => {
    const bar = document.createElement('span')
    bar.className = 'fps-overlay__bar'
    spark.append(bar)
    return bar
  })

  const actions = document.createElement('div')
  actions.className = 'fps-overlay__actions'

  const resetButton = document.createElement('button')
  resetButton.type = 'button'
  resetButton.className = 'fps-overlay__button'
  resetButton.textContent = 'Reset'

  const hideButton = document.createElement('button')
  hideButton.type = 'button'
  hideButton.className = 'fps-overlay__button'
  hideButton.textContent = 'Hide'

  actions.append(resetButton, hideButton)
  body.append(stats, spark, actions)
  root.append(toggle, body)
  return { root, toggle, stats, bars, resetButton, hideButton }
}

export function createFpsOverlay({ document, window = document?.defaultView, onHide } = {}) {
  if (!document?.body || !document.createElement || !window?.requestAnimationFrame) {
    return {
      isVisible: () => false,
      setVisible() {},
      destroy() {}
    }
  }

  document.querySelector('.fps-overlay')?.remove?.()
  const storage = window.localStorage
  const { root, toggle, stats, bars, resetButton, hideButton } = buildOverlayDom(document)
  document.body.append(root)

  const samples = new Float64Array(SAMPLE_WINDOW)
  let sampleCount = 0
  let cursor = 0
  let peakMax = 0
  let totalDropped = 0
  let totalLong = 0
  let rafId = 0
  let lastFrameAt = 0
  let lastRenderAt = 0
  let visible = readStoredVisibility(storage)

  function updateBars() {
    for (let i = 0; i < BAR_COUNT; i += 1) {
      const idx = (cursor - BAR_COUNT + i + SAMPLE_WINDOW * 2) % SAMPLE_WINDOW
      const hasValue = i >= BAR_COUNT - sampleCount
      const ms = hasValue ? samples[idx] : 0
      const ratio = Math.min(1, ms / BAR_SCALE_MS)
      bars[i].style.transform = `scaleY(${hasValue ? Math.max(0.06, ratio) : 0.04})`
      bars[i].dataset.tone = hasValue ? frameTone(ms) : 'idle'
    }
  }

  function renderReadout() {
    const { fps, avg, max } = summarizeFrames(samples, sampleCount)
    toggle.dataset.tone = sampleCount ? fpsTone(fps) : 'idle'
    toggle.textContent = sampleCount ? `${fps} fps · ${avg.toFixed(1)}ms` : '-- fps'
    if (!root.open) return
    stats.textContent =
      `avg ${avg.toFixed(1)}ms · max ${max.toFixed(1)}ms (peak ${peakMax.toFixed(0)}ms)\n` +
      `>20ms: ${totalDropped} · >50ms: ${totalLong}`
    updateBars()
  }

  function resetStats() {
    sampleCount = 0
    cursor = 0
    peakMax = 0
    totalDropped = 0
    totalLong = 0
    lastFrameAt = 0
    renderReadout()
  }

  function recordFrame(dt) {
    if (dt <= 0 || dt >= MAX_FRAME_GAP_MS) return
    samples[cursor] = dt
    cursor = (cursor + 1) % SAMPLE_WINDOW
    if (sampleCount < SAMPLE_WINDOW) sampleCount += 1
    if (dt > peakMax) peakMax = dt
    if (dt > DROP_THRESHOLD_MS) totalDropped += 1
    if (dt > LONG_FRAME_MS) totalLong += 1
  }

  function tick(now) {
    if (!visible) return
    if (lastFrameAt > 0) recordFrame(now - lastFrameAt)
    lastFrameAt = now
    if (now - lastRenderAt >= UPDATE_INTERVAL_MS) {
      lastRenderAt = now
      renderReadout()
    }
    rafId = window.requestAnimationFrame(tick)
  }

  function startLoop() {
    if (rafId) return
    lastFrameAt = 0
    lastRenderAt = 0
    rafId = window.requestAnimationFrame(tick)
  }

  function stopLoop() {
    if (!rafId) return
    window.cancelAnimationFrame(rafId)
    rafId = 0
  }

  function setVisible(next) {
    visible = Boolean(next)
    root.hidden = !visible
    writeStoredVisibility(storage, visible)
    if (visible) startLoop()
    else stopLoop()
  }

  root.addEventListener('toggle', renderReadout)
  resetButton.addEventListener('click', resetStats)
  hideButton.addEventListener('click', () => {
    setVisible(false)
    onHide?.()
  })

  setVisible(visible)

  return {
    isVisible: () => visible,
    setVisible,
    destroy() {
      stopLoop()
      root.remove()
    }
  }
}
