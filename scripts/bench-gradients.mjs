import { spawn } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { gunzipSync } from 'node:zlib'
import { chromium } from '@playwright/test'

import { unitRule } from '../app/heroes/gradients/unit-gradients.js'
import { cardTiles, sites } from '../app/heroes/presentation/castle-sites.js'
import { loadWorld, readDemoScenario } from './demo-map.mjs'
import { createPlayer, openGame, VIEWPORTS, watchForPageErrors } from './play-app.mjs'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const gradientsDir = path.join(repoRoot, 'app/heroes/gradients')

const { values: options } = parseArgs({
  options: {
    out: { type: 'string', default: '/tmp/bench-baseline' },
    port: { type: 'string', default: '8185' },
    shots: { type: 'boolean', default: true }
  }
})

function findChromium() {
  const candidates = [
    chromium.executablePath(),
    '/opt/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell',
    '/opt/ms-playwright/chromium-1255/chrome-linux64/chrome',
    '/opt/pw-browsers/chromium',
    '/usr/bin/google-chrome'
  ]
  for (const candidate of candidates) {
    if (candidate && existsSync(candidate)) return candidate
  }
  return undefined
}

async function waitForServer(url, attempts = 50) {
  for (let i = 0; i < attempts; i += 1) {
    try {
      const res = await fetch(url)
      if (res.ok) return
    } catch {}
    await new Promise((r) => setTimeout(r, 100))
  }
  throw new Error(`Static server did not answer at ${url}`)
}

function median(values) {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

function percentile(values, p) {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))
  return sorted[idx]
}

function round(n, digits = 2) {
  const f = 10 ** digits
  return Math.round(n * f) / f
}

function unpackLocal(filePath) {
  const bytes = gunzipSync(readFileSync(filePath))
  const headerLen = bytes.readUInt32LE(0)
  const entries = JSON.parse(bytes.toString('utf8', 4, 4 + headerLen))
  let offset = 4 + headerLen
  return entries.map((piece) => {
    const source = bytes.subarray(offset, offset + piece.length)
    offset += piece.length
    return { piece, source }
  })
}

function analyzeCssText(css) {
  const bytes = Buffer.byteLength(css, 'utf8')
  const gradients = (css.match(/linear-gradient\(/g) ?? []).length
  const hexStops = (css.match(/#[0-9a-f]{3,8}\b/g) ?? []).length
  const halfPxPositions = (css.match(/\.5px/g) ?? []).length
  const twoPosStops = (css.match(/#[0-9a-f]{3,8} \d+px \d+px/g) ?? []).length
  const rgb3Stops = (css.match(/#[0-9a-f]{3}(?![0-9a-f])/g) ?? []).length
  return {
    bytes,
    gradients,
    hexStops,
    halfPxPositions,
    twoPosStops,
    rgb3Stops
  }
}

function paintBoxLocal(vertical, rowHeight = 2) {
  return vertical
    ? `background-position-y:-0.5px;background-size:${rowHeight}px calc(100% + 1px);background-repeat:no-repeat`
    : `background-position-x:-0.5px;background-size:calc(100% + 1px) ${rowHeight}px;background-repeat:no-repeat`
}

const BACKDROPS_LOCAL = new Set(['LAND', 'VISTA', 'COURT'])

function castleRuleLocal(piece, background, target, rowHeight = 2) {
  const { id, hit, vertical } = piece
  const [width, height] = piece.drawing ?? [piece.width, piece.height]
  const selectors = {
    LAND: '.castle-landscape::before,.mage-guild__window.castle-view::before',
    BASTION_CARD: '.castle-backdrop > [data-castle-art="GRIFFIN_BASTION"]',
    VISTA: ':is(.hero-screen__army,.town-panel__slots) .creature-art--portrait::before'
  }
  const selector = target ?? selectors[id] ?? `[data-castle-art="${id}"]`
  const outline = hit
    ? `--site-outline:polygon(${hit.map(([x, y]) => `${x}px ${y}px`).join(',')});`
    : ''
  const box =
    target || BACKDROPS_LOCAL.has(id)
      ? paintBoxLocal(vertical, rowHeight)
      : 'background-repeat:no-repeat'
  return `${selector}{${outline}--piece-width:${width}px;--piece-height:${height}px;background:${background};${box}}`
}

function cardRulesLocal(piece, wasm, decoder) {
  const [width, height] = piece.drawing ?? [piece.width, piece.height]
  const scaleX = width / piece.width
  const scaleY = height / piece.height
  const rules = []
  const baseLen = wasm.renderLandBase()
  if (baseLen) {
    const base = decoder.decode(new Uint8Array(wasm.memory.buffer, wasm.output(), baseLen))
    rules.push(
      `.castle-landscape,.mage-guild__window.castle-view{background:${base}}[data-castle-tile]{background:${base} 0 calc(-1 * var(--tile-top)) / 100% 468px no-repeat}`
    )
  }
  for (const { id, x, y, w, h } of cardTiles) {
    const first = Math.max(0, Math.floor(y * scaleY) - 2)
    const last = Math.ceil((y + h) * scaleY) + 2
    const left = Math.floor(x * scaleX - 2)
    const right = Math.ceil((x + w) * scaleX + 2)
    const selector = `[data-castle-tile="${id}"]`
    const frame = `${selector}{--tile-left:${x}px;--tile-top:${y}px;width:${w + 1}px;height:${h + 1}px}`
    const length = wasm.renderLandTile(first, last, left, right)
    if (!length) {
      rules.push(frame)
      continue
    }
    const bands = decoder.decode(new Uint8Array(wasm.memory.buffer, wasm.output(), length))
    rules.push(frame + castleRuleLocal(piece, bands, `${selector}::before`, 3))
  }
  return rules
}

function renderSinglePieceInNode(wasm, piece, source, season, decoder) {
  new Uint8Array(wasm.memory.buffer, wasm.input(), source.length).set(source)
  const vertical = Boolean(piece.vertical)
  const renderFn = vertical ? wasm.renderVertical : wasm.render
  const w = piece.drawing?.[0] ?? piece.width
  const h = piece.drawing?.[1] ?? piece.height
  const axisLen = vertical ? w : h
  const crossLen = vertical ? h : w
  const len = renderFn(
    source.length,
    axisLen,
    piece.id === 'LAND' ? 1 : 0,
    season,
    piece.drawing ? crossLen : 0,
    ['LAND', 'VISTA', 'COURT'].includes(piece.id) ? crossLen : 0
  )
  if (!len) throw new Error(`render failed for ${piece.id}`)
  return {
    vertical,
    width: w,
    height: h,
    background: decoder.decode(new Uint8Array(wasm.memory.buffer, wasm.output(), len))
  }
}

async function renderPackInNode(wasm, pack, name, season = 0) {
  const decoder = new TextDecoder()
  const rules = []
  const pieces = []
  let cardTilesCss = ''
  let landCss = ''
  for (const { piece, source } of pack) {
    const rendered = renderSinglePieceInNode(wasm, piece, source, season, decoder)
    const pieceCss =
      name === 'castle'
        ? castleRuleLocal(piece, rendered.background)
        : unitRule(piece, rendered.background)
    if (piece.id === 'LAND') {
      landCss = pieceCss
      const cards = cardRulesLocal(piece, wasm, decoder)
      cardTilesCss = cards.join('')
      rules.push(...cards)
    }
    rules.push(pieceCss)
    pieces.push({
      id: piece.id,
      pose: piece.pose ?? null,
      vertical: rendered.vertical,
      width: rendered.width,
      height: rendered.height,
      sourceBytes: source.length,
      ...analyzeCssText(rendered.background)
    })
  }
  return {
    fullCss: rules.join(''),
    landCss,
    cardTilesCss,
    pieces
  }
}

async function collectStaticMetrics() {
  const wasmBytes = readFileSync(path.join(gradientsDir, 'gradient.wasm'))
  const { instance } = await WebAssembly.instantiate(wasmBytes)
  const wasm = instance.exports

  const packSizes = {
    'gradient.wasm': wasmBytes.length,
    'castle.gradients.gz': statSync(path.join(gradientsDir, 'castle.gradients.gz')).size,
    'units.gradients.gz': statSync(path.join(gradientsDir, 'units.gradients.gz')).size,
    'motion.gradients.gz': statSync(path.join(gradientsDir, 'motion.gradients.gz')).size,
    'griffin-map.css': statSync(path.join(repoRoot, 'game/ui/griffin-map.css')).size,
    motion: {}
  }
  const motionDir = path.join(gradientsDir, 'motion')
  let motionIndividualSum = 0
  for (const file of readdirSync(motionDir).sort()) {
    if (!file.endsWith('.gradients.gz')) continue
    const size = statSync(path.join(motionDir, file)).size
    packSizes.motion[file.replace('.gradients.gz', '')] = size
    motionIndividualSum += size
  }
  packSizes.motionIndividualSum = motionIndividualSum

  const castlePack = unpackLocal(path.join(gradientsDir, 'castle.gradients.gz'))
  const castleRes = await renderPackInNode(wasm, castlePack, 'castle', 0)
  const unitsPack = unpackLocal(path.join(gradientsDir, 'units.gradients.gz'))
  const unitsRes = await renderPackInNode(wasm, unitsPack, 'units', -1)
  const motionPack = unpackLocal(path.join(gradientsDir, 'motion.gradients.gz'))
  const motionRes = await renderPackInNode(wasm, motionPack, 'motion', -1)
  const griffinCss = readFileSync(path.join(repoRoot, 'game/ui/griffin-map.css'), 'utf8')

  const motionByUnit = {}
  for (const p of motionRes.pieces) {
    if (!motionByUnit[p.id]) {
      motionByUnit[p.id] = { poses: 0, bytes: 0, gradients: 0, hexStops: 0 }
    }
    const entry = motionByUnit[p.id]
    entry.poses += 1
    entry.bytes += p.bytes
    entry.gradients += p.gradients
    entry.hexStops += p.hexStops
  }

  const castleBuildingsOnly = castleRes.pieces.filter((p) => p.id !== 'LAND')
  const tallPieces = castleRes.pieces
    .filter((p) => p.height > p.width * 1.2)
    .map((p) => ({
      id: p.id,
      width: p.width,
      height: p.height,
      gradients: p.gradients,
      hexStops: p.hexStops
    }))

  return {
    packSizes,
    sheets: {
      castleTotal: analyzeCssText(castleRes.fullCss),
      castleLandOnly: analyzeCssText(castleRes.landCss),
      castleCardTilesOnly: analyzeCssText(castleRes.cardTilesCss),
      castleBuildingsAndVistaCount: castleBuildingsOnly.length,
      castleBuildingsAndVistaBytes: castleBuildingsOnly.reduce((s, p) => s + p.bytes, 0),
      castleBuildingsAndVistaGradients: castleBuildingsOnly.reduce((s, p) => s + p.gradients, 0),
      castleBuildingsAndVistaStops: castleBuildingsOnly.reduce((s, p) => s + p.hexStops, 0),
      unitsTotal: analyzeCssText(unitsRes.fullCss),
      motionTotal: analyzeCssText(motionRes.fullCss),
      griffinMapCss: analyzeCssText(griffinCss)
    },
    motionByUnit,
    tallCastlePieces: tallPieces,
    topCastlePiecesByBytes: [...castleRes.pieces]
      .sort((a, b) => b.bytes - a.bytes)
      .slice(0, 10)
      .map(({ id, width, height, bytes, gradients, hexStops }) => ({
        id,
        width,
        height,
        bytes,
        gradients,
        hexStops
      }))
  }
}

const TRACE_CATEGORIES = [
  'devtools.timeline',
  'disabled-by-default-devtools.timeline',
  'disabled-by-default-devtools.timeline.frame',
  'blink.user_timing',
  'cc'
].join(',')

function mergeIntervals(intervals) {
  if (!intervals.length) return { count: 0, totalMs: 0, maxMs: 0 }
  intervals.sort((a, b) => a[0] - b[0] || b[1] - a[1])
  const merged = [intervals[0].slice()]
  for (let i = 1; i < intervals.length; i += 1) {
    const [start, end] = intervals[i]
    const last = merged.at(-1)
    if (start >= last[1]) merged.push([start, end])
    else if (end > last[1]) last[1] = end
  }
  let totalUs = 0
  let maxUs = 0
  for (const [start, end] of merged) {
    const dur = end - start
    totalUs += dur
    if (dur > maxUs) maxUs = dur
  }
  return { count: merged.length, totalMs: round(totalUs / 1000), maxMs: round(maxUs / 1000) }
}

function collectTraceBuckets(events) {
  const mainThreadIds = new Set(
    events
      .filter((e) => e.name === 'thread_name' && e.args?.name === 'CrRendererMain')
      .map((e) => `${e.pid}:${e.tid}`)
  )
  const byNameThread = new Map()
  const mainLongTasks = []
  for (const e of events) {
    if (e.ph !== 'X' || typeof e.dur !== 'number' || e.dur <= 0) continue
    const threadKey = `${e.pid}:${e.tid}`
    const isMain = mainThreadIds.size === 0 || mainThreadIds.has(threadKey)
    if (e.name === 'RunTask' && isMain && e.dur >= 50_000) mainLongTasks.push([e.ts, e.ts + e.dur])
    const key = `${e.name}|${isMain ? 'M' : 'W'}|${threadKey}`
    const list = byNameThread.get(key) ?? []
    list.push([e.ts, e.ts + e.dur])
    byNameThread.set(key, list)
  }
  return { byNameThread, mainLongTasks }
}

function summarizeTrace(events) {
  const { byNameThread, mainLongTasks } = collectTraceBuckets(events)

  const aggregate = (name, mainOnly) => {
    let count = 0
    let totalMs = 0
    let maxMs = 0
    for (const [key, list] of byNameThread.entries()) {
      const [evName, kind] = key.split('|')
      if (evName !== name || (mainOnly && kind !== 'M')) continue
      const m = mergeIntervals(list)
      count += m.count
      totalMs += m.totalMs
      if (m.maxMs > maxMs) maxMs = m.maxMs
    }
    return { count, totalMs: round(totalMs), maxMs: round(maxMs) }
  }

  return {
    parseStyleSheet: aggregate('ParseAuthorStyleSheet', true),
    recalcStyle: aggregate('UpdateLayoutTree', true),
    layout: aggregate('Layout', true),
    prePaint: aggregate('PrePaint', true),
    paint: aggregate('Paint', true),
    layerize: aggregate('Layerize', true),
    commit: aggregate('Commit', true),
    compositeLayers: aggregate('CompositeLayers', true),
    rasterTask: aggregate('RasterTask', false),
    drawFrame: aggregate('DrawFrame', false),
    longTasks: mergeIntervals(mainLongTasks)
  }
}

async function withTrace(cdp, fn, cpuThrottle = 1) {
  const chunks = []
  const onData = (d) => chunks.push(...d.value)
  cdp.on('Tracing.dataCollected', onData)
  const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r))
  await cdp.send('Tracing.start', { categories: TRACE_CATEGORIES })
  const t0 = performance.now()
  let result
  try {
    result = await fn()
  } finally {
    const elapsedMs = round(performance.now() - t0)
    if (cpuThrottle > 1) {
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
    }
    await cdp.send('Tracing.end')
    await done
    if (cpuThrottle > 1) {
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpuThrottle })
    }
    cdp.off('Tracing.dataCollected', onData)
    result = { result, elapsedMs, trace: summarizeTrace(chunks) }
  }
  return result
}

async function waitPaintedFrame(page, frames = 2) {
  await page.evaluate(
    (n) =>
      new Promise((resolve) => {
        let left = n
        const step = () => {
          left -= 1
          if (left <= 0) resolve()
          else requestAnimationFrame(step)
        }
        requestAnimationFrame(step)
      }),
    frames
  )
}

async function startFrameRecorder(page) {
  await page.evaluate(() => {
    const samples = []
    let last = performance.now()
    let running = true
    const tick = (now) => {
      samples.push(now - last)
      last = now
      if (running) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
    window.__benchFrames = {
      stop() {
        running = false
        return samples.slice(1)
      }
    }
  })
}

async function stopFrameRecorder(page) {
  const intervals = await page.evaluate(() => window.__benchFrames?.stop() ?? [])
  if (!intervals.length) {
    return { frames: 0, fps: 0, p50Ms: 0, p95Ms: 0, maxMs: 0, over17: 0, over33: 0, over50: 0 }
  }
  const totalMs = intervals.reduce((a, b) => a + b, 0)
  return {
    frames: intervals.length,
    fps: round((intervals.length * 1000) / Math.max(1, totalMs), 1),
    p50Ms: round(percentile(intervals, 50)),
    p95Ms: round(percentile(intervals, 95)),
    maxMs: round(Math.max(...intervals)),
    over17: intervals.filter((x) => x > 18).length,
    over33: intervals.filter((x) => x > 34).length,
    over50: intervals.filter((x) => x > 50).length
  }
}

async function snapshotMetrics(cdp) {
  const { metrics } = await cdp.send('Performance.getMetrics')
  const map = Object.fromEntries(metrics.map((m) => [m.name, m.value]))
  return {
    jsHeapUsedMB: round((map.JSHeapUsedSize ?? 0) / (1024 * 1024)),
    jsHeapTotalMB: round((map.JSHeapTotalSize ?? 0) / (1024 * 1024)),
    nodes: map.Nodes ?? 0,
    documents: map.Documents ?? 0,
    layoutCount: map.LayoutCount ?? 0,
    recalcStyleCount: map.RecalcStyleCount ?? 0,
    layoutDurationMs: round((map.LayoutDuration ?? 0) * 1000),
    recalcStyleDurationMs: round((map.RecalcStyleDuration ?? 0) * 1000),
    scriptDurationMs: round((map.ScriptDuration ?? 0) * 1000),
    taskDurationMs: round((map.TaskDuration ?? 0) * 1000)
  }
}

async function runLoadBreakdown(browser, baseUrl, profile) {
  const context = await browser.newContext(profile.context)
  const page = await context.newPage()
  const cdp = await context.newCDPSession(page)
  if (profile.cpuThrottle > 1) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpuThrottle })
  }
  await page.goto(`${baseUrl}index.html`)
  await page.evaluate(() => document.documentElement.setAttribute('data-bench', '1'))

  const breakdown = await page.evaluate(async () => {
    const base = new URL('/app/heroes/gradients/', location.href)
    const { cardTiles } = await import('/app/heroes/presentation/castle-sites.js')
    const { unitRule } = await import('/app/heroes/gradients/unit-gradients.js')

    async function timeWorkerSpawn() {
      const t0 = performance.now()
      const code = `self.onmessage = () => self.postMessage(1)`
      const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
      const w = new Worker(url, { type: 'module' })
      await new Promise((r) => {
        w.onmessage = r
        w.postMessage(0)
      })
      w.terminate()
      URL.revokeObjectURL(url)
      return performance.now() - t0
    }

    const warmWorker = new Worker(new URL('castle-gradients.js', base), { type: 'module' })
    let warmReqId = 0
    function timeWarmWorker(payload) {
      const t0 = performance.now()
      const requestId = ++warmReqId
      return new Promise((resolve, reject) => {
        const onMsg = ({ data }) => {
          if (data?.requestId !== requestId) return
          warmWorker.removeEventListener('message', onMsg)
          if (data.blob) resolve({ ms: performance.now() - t0, blob: data.blob })
          else reject(Error('warm worker failed'))
        }
        warmWorker.addEventListener('message', onMsg)
        warmWorker.postMessage({ ...payload, requestId })
      })
    }

    async function timeAdoptLink(blob) {
      const link = document.createElement('link')
      const url = URL.createObjectURL(blob)
      link.rel = 'stylesheet'
      link.href = url
      const t0 = performance.now()
      await new Promise((r) => {
        link.onload = r
        link.onerror = r
        document.head.append(link)
      })
      const ms = performance.now() - t0
      link.remove()
      URL.revokeObjectURL(url)
      return ms
    }

    async function timeAdoptConstructed(blob) {
      const text = await blob.text()
      const t0 = performance.now()
      const sheet = new CSSStyleSheet()
      await sheet.replace(text)
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
      const ms = performance.now() - t0
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== sheet)
      return ms
    }

    async function unpackTimed(name) {
      const t0 = performance.now()
      const res = await fetch(new URL(`${name}.gradients.gz`, base))
      const raw = await res.arrayBuffer()
      const tFetch = performance.now() - t0
      const t1 = performance.now()
      const bytes = await new Response(
        new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))
      ).arrayBuffer()
      const length = new DataView(bytes).getUint32(0, true)
      const entries = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, length)))
      let offset = length + 4
      const pack = entries.map((piece) => {
        const source = new Uint8Array(bytes, offset, piece.length)
        offset += piece.length
        return { piece, source }
      })
      const tGunzip = performance.now() - t1
      return { pack, tFetch, tGunzip }
    }

    function runCardRulesWasm(piece, wasm, decoder) {
      const [width, height] = piece.drawing ?? [piece.width, piece.height]
      const scaleX = width / piece.width
      const scaleY = height / piece.height
      return cardTiles.map(({ id, x, y, w, h }) => {
        const first = Math.max(0, Math.floor(y * scaleY) - 2)
        const last = Math.ceil((y + h) * scaleY) + 2
        const left = Math.floor(x * scaleX - 2)
        const right = Math.ceil((x + w) * scaleX + 2)
        const len = wasm.renderLandTile(first, last, left, right)
        const bands = decoder.decode(new Uint8Array(wasm.memory.buffer, wasm.output(), len))
        return `[data-castle-tile="${id}"]::before{background:${bands}}`
      })
    }

    async function loadPackTimed(packName, ids) {
      if (ids && ids.length >= 4) {
        const res = await unpackTimed('motion')
        return {
          pack: res.pack.filter(({ piece }) => ids.includes(piece.id)),
          tPackFetch: res.tFetch,
          tGunzip: res.tGunzip
        }
      }
      if (ids) {
        const all = await Promise.all(ids.map((id) => unpackTimed(`motion/${id}`)))
        return {
          pack: all.flatMap((x) => x.pack),
          tPackFetch: Math.max(...all.map((x) => x.tFetch)),
          tGunzip: all.reduce((s, x) => s + x.tGunzip, 0)
        }
      }
      const res = await unpackTimed(packName)
      return { pack: res.pack, tPackFetch: res.tFetch, tGunzip: res.tGunzip }
    }

    function renderPieceInPage(wasm, piece, source, season) {
      new Uint8Array(wasm.memory.buffer, wasm.input(), source.length).set(source)
      const [w, h] = piece.drawing ?? [piece.width, piece.height]
      const dims = piece.vertical ? [w, h] : [h, w]
      const drawW = piece.drawing ? dims[1] : 0
      const bgW = ['LAND', 'VISTA', 'COURT'].includes(piece.id) ? dims[1] : 0
      const fn = piece.vertical ? wasm.renderVertical : wasm.render
      return fn(source.length, dims[0], Number(piece.id === 'LAND'), season, drawW, bgW)
    }

    function renderPackTimed(wasm, pack, packName, season) {
      const decoder = new TextDecoder()
      const totals = { wasmRenderMs: 0, wasmRenderLandMs: 0, textDecodeMs: 0, cardRulesMs: 0 }
      const rules = []
      const pieceSeason = packName === 'castle' ? season : -1
      for (const { piece, source } of pack) {
        const tr0 = performance.now()
        const len = renderPieceInPage(wasm, piece, source, pieceSeason)
        const tr = performance.now() - tr0
        totals.wasmRenderMs += tr
        const td0 = performance.now()
        const bg = decoder.decode(new Uint8Array(wasm.memory.buffer, wasm.output(), len))
        totals.textDecodeMs += performance.now() - td0
        if (piece.id === 'LAND') {
          totals.wasmRenderLandMs = tr
          const tc0 = performance.now()
          rules.push(...runCardRulesWasm(piece, wasm, decoder))
          totals.cardRulesMs = performance.now() - tc0
        }
        rules.push(packName === 'castle' ? bg : unitRule(piece, bg))
      }
      return totals
    }

    async function measureSubsteps(packName, ids = null, season = 0) {
      const tWasm0 = performance.now()
      const wasmBytes = await fetch(new URL('gradient.wasm', base)).then((r) => r.arrayBuffer())
      const wasmFetchMs = performance.now() - tWasm0
      const tInst0 = performance.now()
      const { instance } = await WebAssembly.instantiate(wasmBytes)
      const wasmInstMs = performance.now() - tInst0
      const { pack, tPackFetch, tGunzip } = await loadPackTimed(packName, ids)
      const renderTimes = renderPackTimed(instance.exports, pack, packName, season)
      return {
        wasmFetchMs,
        wasmInstMs,
        packFetchMs: tPackFetch,
        gunzipMs: tGunzip,
        ...renderTimes
      }
    }

    const rounds = 4
    const collect = async (fn) => {
      await fn()
      const res = []
      for (let i = 0; i < rounds; i += 1) res.push(await fn())
      return res
    }

    const workerSpawn = await collect(timeWorkerSpawn)
    const castleSub = await collect(() => measureSubsteps('castle', null, 0))
    const unitsSub = await collect(() => measureSubsteps('units'))
    const battleBatchIds = ['ANGEL', 'CHAMPION', 'CAVALIER', 'CRUSADER', 'MARKSMAN', 'PIKEMAN']
    const motionBatchSub = await collect(() => measureSubsteps('motion', battleBatchIds))
    const motionAllSub = await collect(() => measureSubsteps('motion'))

    const castleWorkers = await collect(() => timeWarmWorker({ name: 'castle', season: 0 }))
    const unitsWorkers = await collect(() => timeWarmWorker({ name: 'units' }))
    const motionBatchWorkers = await collect(() =>
      timeWarmWorker({ name: 'motion', ids: battleBatchIds })
    )
    const motionAllWorkers = await collect(() => timeWarmWorker({ name: 'motion' }))
    warmWorker.terminate()

    const castleLinkAdopt = await collect(() => timeAdoptLink(castleWorkers[0].blob))
    const castleConstructAdopt = await collect(() => timeAdoptConstructed(castleWorkers[0].blob))
    const unitsLinkAdopt = await collect(() => timeAdoptLink(unitsWorkers[0].blob))
    const motionBatchLinkAdopt = await collect(() => timeAdoptLink(motionBatchWorkers[0].blob))
    const motionAllLinkAdopt = await collect(() => timeAdoptLink(motionAllWorkers[0].blob))

    return {
      workerSpawn,
      castleSub,
      unitsSub,
      motionBatchSub,
      motionAllSub,
      castleWorkerMs: castleWorkers.map((x) => x.ms),
      unitsWorkerMs: unitsWorkers.map((x) => x.ms),
      motionBatchWorkerMs: motionBatchWorkers.map((x) => x.ms),
      motionAllWorkerMs: motionAllWorkers.map((x) => x.ms),
      castleLinkAdopt,
      castleConstructAdopt,
      unitsLinkAdopt,
      motionBatchLinkAdopt,
      motionAllLinkAdopt
    }
  })

  const medObj = (arr) => {
    const out = {}
    for (const k of Object.keys(arr[0])) out[k] = round(median(arr.map((x) => x[k])))
    return out
  }

  await cdp.detach()
  await context.close()
  return {
    workerSpawnMs: round(median(breakdown.workerSpawn)),
    castle: {
      ...medObj(breakdown.castleSub),
      workerRoundTripMs: round(median(breakdown.castleWorkerMs)),
      adoptLinkMs: round(median(breakdown.castleLinkAdopt)),
      adoptConstructedMs: round(median(breakdown.castleConstructAdopt))
    },
    units: {
      ...medObj(breakdown.unitsSub),
      workerRoundTripMs: round(median(breakdown.unitsWorkerMs)),
      adoptLinkMs: round(median(breakdown.unitsLinkAdopt))
    },
    motion6UnitBatch: {
      ...medObj(breakdown.motionBatchSub),
      workerRoundTripMs: round(median(breakdown.motionBatchWorkerMs)),
      adoptLinkMs: round(median(breakdown.motionBatchLinkAdopt))
    },
    motionAll13: {
      ...medObj(breakdown.motionAllSub),
      workerRoundTripMs: round(median(breakdown.motionAllWorkerMs)),
      adoptLinkMs: round(median(breakdown.motionAllLinkAdopt))
    }
  }
}

async function buildBenchScenario() {
  const demo = await readDemoScenario()
  const world = await loadWorld(demo)
  const town = demo.entities.find((e) => e.id === 'town-1')
  const fullBuildings = Object.keys(sites).filter((id) => id !== 'MAGE_GUILD_5')
  const enemyTile = { x: 2, y: 2 }

  const castleClusterTypes = [
    'GRIFFIN',
    'ROYAL_GRIFFIN',
    'GRIFFIN',
    'ROYAL_GRIFFIN',
    'GRIFFIN',
    'PIKEMAN',
    'HALBERDIER',
    'ARCHER',
    'MARKSMAN',
    'SWORDSMAN',
    'CRUSADER',
    'MONK',
    'ZEALOT',
    'CAVALIER',
    'CHAMPION',
    'ANGEL',
    'ARCHANGEL',
    'GRIFFIN'
  ]
  const occupied = new Set(demo.entities.map((e) => `${e.tile?.x},${e.tile?.y}`))
  const clusterMonsters = []
  let idx = 0
  for (let y = 1; y <= 14 && idx < castleClusterTypes.length; y += 2) {
    for (let x = 1; x <= 14 && idx < castleClusterTypes.length; x += 2) {
      if (occupied.has(`${x},${y}`)) continue
      const tile = world.tiles?.[y]?.[x]
      if (tile === 4) continue
      occupied.add(`${x},${y}`)
      clusterMonsters.push({
        id: `bench-monster-${idx}`,
        kind: 'MONSTER',
        type: castleClusterTypes[idx],
        count: 10,
        disposition: 'SAVAGE',
        tile: { x, y }
      })
      idx += 1
    }
  }

  const townEntities = demo.entities.map((e) =>
    e === town ? { ...e, buildings: fullBuildings } : e
  )

  const battleEntities = demo.entities
    .filter((e) => e.id !== 'monster-20')
    .map((e) => {
      if (e.id === 'hero-1') {
        return {
          ...e,
          army: [
            { creature: 'ARCHANGEL', count: 10 },
            { creature: 'ANGEL', count: 10 },
            { creature: 'CHAMPION', count: 20 },
            { creature: 'GRIFFIN', count: 40 },
            { creature: 'CRUSADER', count: 40 },
            { creature: 'MARKSMAN', count: 50 },
            { creature: 'PIKEMAN', count: 80 }
          ]
        }
      }
      if (e.id === 'hero-3') {
        return {
          ...e,
          name: 'Orrin',
          tile: enemyTile,
          army: [
            { creature: 'ROYAL_GRIFFIN', count: 80 },
            { creature: 'HALBERDIER', count: 300 },
            { creature: 'SWORDSMAN', count: 200 },
            { creature: 'MONK', count: 100 },
            { creature: 'ZEALOT', count: 100 },
            { creature: 'ARCHER', count: 200 },
            { creature: 'CAVALIER', count: 60 }
          ]
        }
      }
      return e
    })

  return {
    townAndMapScenario: {
      ...demo,
      fogOfWar: false,
      entities: [...townEntities, ...clusterMonsters]
    },
    battleScenario: {
      ...demo,
      fogOfWar: false,
      entities: battleEntities
    },
    enemyTile
  }
}

async function measureColdCastleOpen(browser, baseUrl, scenario, profile) {
  const context = await browser.newContext(profile.context)
  const page = await context.newPage()
  const cdp = await context.newCDPSession(page)
  await cdp.send('Performance.enable')
  if (profile.cpuThrottle > 1) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpuThrottle })
  }

  // Block preload-castle.js so Castle gradients only start when opening Whitemoon.
  await page.route('**/app/heroes/gradients/preload-castle.js', (route) =>
    route.fulfill({ status: 200, contentType: 'text/javascript', body: '' })
  )
  await openGame(page, baseUrl, scenario)
  await waitPaintedFrame(page, 2)

  const whitemoon = page.getByRole('button', { name: 'Whitemoon', exact: true }).first()
  const measured = await withTrace(
    cdp,
    async () => {
      await whitemoon.dblclick()
      await page.locator('.castle-scene').waitFor()
      await waitPaintedFrame(page, 2)
    },
    profile.cpuThrottle
  )
  const metrics = await snapshotMetrics(cdp)
  await cdp.detach()
  await context.close()
  return { elapsedMs: measured.elapsedMs, trace: measured.trace, metrics }
}

async function runTownAndMapSuite(browser, baseUrl, scenario, profile, takeShots) {
  const context = await browser.newContext(profile.context)
  const page = await context.newPage()
  const cdp = await context.newCDPSession(page)
  const throttle = profile.cpuThrottle
  await cdp.send('Performance.enable')
  if (throttle > 1) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle })
  }

  const pageErrors = []
  watchForPageErrors(page, (msg) => pageErrors.push(msg))

  await openGame(page, baseUrl, scenario)
  await page.addStyleTag({ content: '.bus-dev-panel, .fps-overlay { display: none !important; }' })

  // Wait for preloaded castle & units blob stylesheets to finish loading.
  await page.waitForFunction(
    () => document.head.querySelectorAll('link[href^="blob:"]').length >= 2,
    null,
    { timeout: 15_000 }
  )
  await waitPaintedFrame(page, 3)
  const mapMetrics = await snapshotMetrics(cdp)

  // 1. Pan adventure map with Castle monsters & Griffins visible.
  const mapPan = await withTrace(
    cdp,
    async () => {
      await startFrameRecorder(page)
      for (let i = 0; i < 16; i += 1) {
        await page.keyboard.press('ArrowRight')
        await page.waitForTimeout(40)
      }
      for (let i = 0; i < 12; i += 1) {
        await page.keyboard.press('ArrowDown')
        await page.waitForTimeout(40)
      }
      for (let i = 0; i < 16; i += 1) {
        await page.keyboard.press('ArrowLeft')
        await page.waitForTimeout(40)
      }
      for (let i = 0; i < 12; i += 1) {
        await page.keyboard.press('ArrowUp')
        await page.waitForTimeout(40)
      }
      await waitPaintedFrame(page, 2)
      return stopFrameRecorder(page)
    },
    throttle
  )

  // 2. Warm first open of Castle town screen (stylesheet already preloaded).
  const whitemoon = page.getByRole('button', { name: 'Whitemoon', exact: true }).first()
  const castleWarmOpen = await withTrace(
    cdp,
    async () => {
      await whitemoon.dblclick()
      await page.locator('.castle-scene').waitFor()
      await waitPaintedFrame(page, 2)
    },
    throttle
  )
  const castleMetrics = await snapshotMetrics(cdp)

  if (takeShots) {
    await page.mouse.move(1, 1)
    await page.screenshot({
      path: path.join(options.out, 'shots', `${profile.shotPrefix}-castle.png`)
    })
  }

  // 3. Close and reopen Castle town screen.
  await page.locator('.town-panel__leave').click()
  await page.locator('.castle-scene').waitFor({ state: 'detached' })
  await waitPaintedFrame(page, 2)
  const castleReopen = await withTrace(
    cdp,
    async () => {
      await whitemoon.dblclick()
      await page.locator('.castle-scene').waitFor()
      await waitPaintedFrame(page, 2)
    },
    throttle
  )

  // 4. Hover buildings in Castle town screen.
  const hoverIds = [
    'CAPITOL',
    'CASTLE',
    'UPG_PORTAL_OF_GLORY',
    'UPG_GRIFFIN_TOWER',
    'UPG_BARRACKS',
    'MAGE_GUILD_4',
    'TAVERN',
    'MARKETPLACE'
  ]
  const buildingHover = await withTrace(
    cdp,
    async () => {
      await startFrameRecorder(page)
      for (const id of hoverIds) {
        const btn = page.locator(`.castle-scene button[data-castle-art="${id}"]`)
        if (await btn.count()) {
          await btn.hover()
          await waitPaintedFrame(page, 3)
        }
      }
      await page.mouse.move(1, 1)
      await waitPaintedFrame(page, 2)
      return stopFrameRecorder(page)
    },
    throttle
  )

  // 5. Resize / zoom Castle town screen.
  const baseVp = profile.context.viewport
  const resizeSteps = [
    { width: Math.round(baseVp.width * 0.85), height: Math.round(baseVp.height * 0.85) },
    { width: Math.round(baseVp.width * 0.92), height: Math.round(baseVp.height * 0.92) },
    { width: Math.round(baseVp.width * 1.05), height: Math.round(baseVp.height * 1.05) },
    { width: Math.round(baseVp.width * 0.95), height: Math.round(baseVp.height * 0.95) },
    { width: Math.round(baseVp.width * 1.1), height: Math.round(baseVp.height * 1.1) },
    baseVp
  ]
  const castleResize = await withTrace(
    cdp,
    async () => {
      await startFrameRecorder(page)
      for (const size of resizeSteps) {
        await page.setViewportSize(size)
        await waitPaintedFrame(page, 3)
      }
      return stopFrameRecorder(page)
    },
    throttle
  )

  // 6. Building Info preview (right-click Capitol).
  const capitol = page.locator('.castle-scene button[data-castle-art="CAPITOL"]')
  await capitol.hover()
  const buildingInfoOpen = await withTrace(
    cdp,
    async () => {
      await page.mouse.down({ button: 'right' })
      await page.locator('.info-popup [data-castle-art="CAPITOL"]').first().waitFor()
      await waitPaintedFrame(page, 2)
    },
    throttle
  )
  if (takeShots) {
    await page.screenshot({
      path: path.join(options.out, 'shots', `${profile.shotPrefix}-building-info.png`)
    })
  }
  await page.mouse.up({ button: 'right' })
  await waitPaintedFrame(page, 2)

  // 7. Open Town Hall (all Castle building cards).
  const townHallOpen = await withTrace(
    cdp,
    async () => {
      await page.locator('.town-panel__hall').click()
      await page.locator('.town-hall__picture [data-castle-art]').first().waitFor()
      await waitPaintedFrame(page, 2)
    },
    throttle
  )
  const townHallMetrics = await snapshotMetrics(cdp)
  const townHallCards = await page.locator('.town-hall__picture .castle-backdrop').count()
  const townHallTiles = await page.locator('.town-hall__picture [data-castle-tile]').count()
  if (takeShots) {
    await page.screenshot({
      path: path.join(options.out, 'shots', `${profile.shotPrefix}-town-hall.png`)
    })
  }
  await page.locator('.town-hall__close').click()
  await page.locator('.town-hall').waitFor({ state: 'detached' })
  await waitPaintedFrame(page, 2)

  // 8. Open Fort (7 Castle dwelling cards + standing creatures + COURT).
  const fortOpen = await withTrace(
    cdp,
    async () => {
      await page.locator('.town-panel__fort').click()
      await page.locator('.fort-card').first().waitFor()
      await waitPaintedFrame(page, 2)
    },
    throttle
  )
  const fortMetrics = await snapshotMetrics(cdp)
  if (takeShots) {
    await page.screenshot({
      path: path.join(options.out, 'shots', `${profile.shotPrefix}-fort.png`)
    })
  }
  await page.keyboard.press('Escape')
  await waitPaintedFrame(page, 2)

  await cdp.detach()
  await context.close()
  return {
    pageErrors,
    metrics: {
      map: mapMetrics,
      castle: castleMetrics,
      townHall: townHallMetrics,
      fort: fortMetrics
    },
    townHallDom: { cards: townHallCards, tiles: townHallTiles },
    mapPan: { elapsedMs: mapPan.elapsedMs, frames: mapPan.result, trace: mapPan.trace },
    castleWarmOpen: { elapsedMs: castleWarmOpen.elapsedMs, trace: castleWarmOpen.trace },
    castleReopen: { elapsedMs: castleReopen.elapsedMs, trace: castleReopen.trace },
    buildingHover: {
      elapsedMs: buildingHover.elapsedMs,
      frames: buildingHover.result,
      trace: buildingHover.trace
    },
    castleResize: {
      elapsedMs: castleResize.elapsedMs,
      frames: castleResize.result,
      trace: castleResize.trace
    },
    buildingInfoOpen: { elapsedMs: buildingInfoOpen.elapsedMs, trace: buildingInfoOpen.trace },
    townHallOpen: { elapsedMs: townHallOpen.elapsedMs, trace: townHallOpen.trace },
    fortOpen: { elapsedMs: fortOpen.elapsedMs, trace: fortOpen.trace }
  }
}

async function pickFurthestReachableHex(page) {
  return page.evaluate(() => {
    const active = document.querySelector('.battle-stack--active')
    const activeRect = active?.getBoundingClientRect()
    const cells = Array.from(document.querySelectorAll('.battlefield__hex--reachable'))
    let best = null
    let bestDist = -1
    for (const cell of cells) {
      if (cell.querySelector('.battle-stack')) continue
      const row = Number(cell.closest('[role="row"]')?.getAttribute('aria-rowindex'))
      const col = Number(cell.getAttribute('aria-colindex')) - 1
      const rect = cell.getBoundingClientRect()
      const dx = activeRect ? rect.left - activeRect.left : col
      const dy = activeRect ? rect.top - activeRect.top : row
      const dist = Math.hypot(dx, dy)
      if (dist > bestDist) {
        bestDist = dist
        best = { row, col }
      }
    }
    return best
  })
}

async function pickDefenderHex(page, artId) {
  return page.evaluate((target) => {
    const stack =
      document.querySelector(`.battle-stack--defender [data-creature-art="${target}"]`) ??
      document.querySelector('.battle-stack--defender:not(.battle-stack--dead) .creature-art')
    const cell = stack?.closest('[role="gridcell"]')
    if (!cell) return null
    return {
      row: Number(cell.closest('[role="row"]')?.getAttribute('aria-rowindex')),
      col: Number(cell.getAttribute('aria-colindex')) - 1
    }
  }, artId)
}

async function pickAttackableDefenderHex(page) {
  return page.evaluate(() => {
    const reachable = new Set(
      Array.from(document.querySelectorAll('.battlefield__hex--reachable')).map((cell) => {
        const r = Number(cell.closest('[role="row"]')?.getAttribute('aria-rowindex'))
        const c = Number(cell.getAttribute('aria-colindex')) - 1
        return `${r},${c}`
      })
    )
    const defenders = Array.from(
      document.querySelectorAll('.battle-stack--defender:not(.battle-stack--dead)')
    )
    for (const def of defenders) {
      const cell = def.closest('[role="gridcell"]')
      if (!cell) continue
      const row = Number(cell.closest('[role="row"]')?.getAttribute('aria-rowindex'))
      const col = Number(cell.getAttribute('aria-colindex')) - 1
      // Prefer a defender whose left neighbour is reachable so clicking its left edge attacks it.
      if (reachable.has(`${row},${col - 1}`)) {
        return { row, col, artId: def.querySelector('.creature-art')?.dataset.creatureArt ?? '' }
      }
    }
    const first = defenders[0]?.closest('[role="gridcell"]')
    if (!first) return null
    return {
      row: Number(first.closest('[role="row"]')?.getAttribute('aria-rowindex')),
      col: Number(first.getAttribute('aria-colindex')) - 1,
      artId: defenders[0].querySelector('.creature-art')?.dataset.creatureArt ?? ''
    }
  })
}

async function clickBattleHex(page, hasTouch, row, col, edgeLeft = false) {
  const cell = page
    .getByRole('grid', { name: 'Battlefield' })
    .locator(`[role="row"][aria-rowindex="${row}"]`)
    .locator(`[role="gridcell"][aria-colindex="${col + 1}"]`)
  if (hasTouch) {
    await cell.tap({ force: true })
    return
  }
  if (edgeLeft) {
    const box = await cell.boundingBox()
    if (box) {
      await page.mouse.move(box.x + 3, box.y + box.height / 2)
      await page.mouse.click(box.x + 3, box.y + box.height / 2)
      await page.mouse.move(1, 1)
      return
    }
  }
  await cell.click({ force: true })
  await page.mouse.move(1, 1)
}

async function readActiveBattleTurn(page) {
  return page.evaluate(() => {
    const active = document.querySelector('.battle-stack--active')
    const art = active?.querySelector('.creature-art')
    const isAttacker = active?.classList.contains('battle-stack--attacker') ?? false
    const waitEnabled = !document.querySelector('button[data-battle-action="wait"]')?.disabled
    const defendEnabled = !document.querySelector('button[data-battle-action="defend"]')?.disabled
    return {
      isAttacker,
      canAct: waitEnabled || defendEnabled,
      artId: art?.dataset.creatureArt ?? '',
      motion: art?.dataset.motion ?? ''
    }
  })
}

const BATTLE_ACTION_SPECS = [
  { key: 'fly', motion: 'fly', duration: 1500, edgeLeft: false, pick: pickFurthestReachableHex },
  {
    key: 'meleeStrike',
    motion: 'fly',
    after: 'fly',
    duration: 1800,
    edgeLeft: true,
    pick: pickAttackableDefenderHex
  },
  {
    key: 'gallop',
    motion: 'ride',
    duration: 1700,
    edgeLeft: false,
    pick: pickFurthestReachableHex
  },
  {
    key: 'rangedStrike',
    motion: 'shoot',
    duration: 1500,
    edgeLeft: false,
    pick: (page) => pickDefenderHex(page, 'halberdier')
  },
  { key: 'walk', motion: 'walk', duration: 1500, edgeLeft: false, pick: pickFurthestReachableHex }
]

async function pickBattleAction(page, motion, anims) {
  const spec = BATTLE_ACTION_SPECS.find(
    (s) => s.motion === motion && !anims[s.key] && (!s.after || anims[s.after])
  )
  if (!spec) return null
  const target = await spec.pick(page)
  return target ? { key: spec.key, target, duration: spec.duration, edgeLeft: spec.edgeLeft } : null
}

async function captureBattleAnims(page, cdp, hasTouch, throttle) {
  const anims = {}
  let playerTurns = 0
  for (let checks = 0; checks < 120 && playerTurns < 24; checks += 1) {
    if (anims.fly && anims.meleeStrike && anims.gallop && anims.rangedStrike && anims.walk) break
    await page.waitForSelector('.battle-stack--active', { timeout: 15_000 })
    const info = await readActiveBattleTurn(page)
    if (!info.isAttacker || !info.canAct) {
      await page.waitForTimeout(250)
      continue
    }
    playerTurns += 1
    const action = await pickBattleAction(page, info.motion, anims)
    if (action) {
      anims[action.key] = await withTrace(
        cdp,
        async () => {
          await startFrameRecorder(page)
          await clickBattleHex(
            page,
            hasTouch,
            action.target.row,
            action.target.col,
            action.edgeLeft
          )
          await page.waitForTimeout(action.duration)
          await waitPaintedFrame(page, 2)
          return stopFrameRecorder(page)
        },
        throttle
      )
      continue
    }
    await page.evaluate(() => {
      const d = document.querySelector('button[data-battle-action="defend"]')
      if (d && !d.disabled) d.click()
    })
    await page.waitForTimeout(500)
  }
  return anims
}

async function runBattleSuite(browser, baseUrl, scenario, enemyTile, profile, takeShots) {
  const context = await browser.newContext(profile.context)
  const page = await context.newPage()
  const cdp = await context.newCDPSession(page)
  const throttle = profile.cpuThrottle
  await cdp.send('Performance.enable')
  if (throttle > 1) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle })
  }

  const pageErrors = []
  watchForPageErrors(page, (msg) => pageErrors.push(msg))

  await openGame(page, baseUrl, scenario)
  await page.addStyleTag({ content: '.bus-dev-panel, .fps-overlay { display: none !important; }' })
  await page.waitForFunction(
    () => document.head.querySelectorAll('link[href^="blob:"]').length >= 2,
    null,
    { timeout: 15_000 }
  )

  const hasTouch = Boolean(profile.context.hasTouch)
  const player = createPlayer(page, { isTouch: hasTouch, scenario })

  await player.clickTile(enemyTile.x, enemyTile.y)
  await page.waitForTimeout(150)
  const battleEnter = await withTrace(
    cdp,
    async () => {
      await player.clickTile(enemyTile.x, enemyTile.y)
      await page.getByRole('grid', { name: 'Battlefield' }).waitFor()
      await page.waitForFunction(
        () => document.head.querySelectorAll('link[href^="blob:"]').length >= 3,
        null,
        { timeout: 15_000 }
      )
      await waitPaintedFrame(page, 2)
    },
    throttle
  )
  const battleMetrics = await snapshotMetrics(cdp)

  if (takeShots) {
    await page.screenshot({
      path: path.join(options.out, 'shots', `${profile.shotPrefix}-battle.png`)
    })
  }

  const anims = await captureBattleAnims(page, cdp, hasTouch, throttle)

  const autoCombat = await withTrace(
    cdp,
    async () => {
      await startFrameRecorder(page)
      await page.evaluate(() =>
        document.querySelector('button[data-battle-action="auto-combat"]')?.click()
      )
      await page.waitForTimeout(3500)
      return stopFrameRecorder(page)
    },
    throttle
  )

  const packAnim = (entry) =>
    entry ? { elapsedMs: entry.elapsedMs, frames: entry.result, trace: entry.trace } : null

  await cdp.detach()
  await context.close()
  return {
    pageErrors,
    battleMetrics,
    battleEnter: { elapsedMs: battleEnter.elapsedMs, trace: battleEnter.trace },
    flyAnim: packAnim(anims.fly),
    meleeStrikeAnim: packAnim(anims.meleeStrike),
    gallopAnim: packAnim(anims.gallop),
    walkAnim: packAnim(anims.walk),
    rangedStrikeAnim: packAnim(anims.rangedStrike),
    autoCombatBurst: packAnim(autoCombat)
  }
}

async function main() {
  await mkdir(path.join(options.out, 'shots'), { recursive: true })
  const staticMetrics = await collectStaticMetrics()
  console.log('Static metrics collected.')

  const baseUrl = `http://127.0.0.1:${options.port}/`
  const server = spawn(
    process.execPath,
    [path.join(repoRoot, 'scripts/static-server.mjs'), options.port],
    { stdio: 'ignore' }
  )

  const profiles = [
    { name: 'desktop', shotPrefix: 'desktop', context: VIEWPORTS.desktop, cpuThrottle: 1 },
    { name: 'phone', shotPrefix: 'phone', context: VIEWPORTS.phone, cpuThrottle: 1 },
    { name: 'phone4x', shotPrefix: 'phone4x', context: VIEWPORTS.phone, cpuThrottle: 4 }
  ]

  const results = {
    timestamp: new Date().toISOString(),
    static: staticMetrics,
    profiles: {}
  }

  try {
    await waitForServer(baseUrl)
    const { townAndMapScenario, battleScenario, enemyTile } = await buildBenchScenario()
    const executablePath = findChromium()
    const browser = await chromium.launch({ executablePath })
    results.chromiumVersion = browser.version()
    console.log(`Browser launched: Chromium ${results.chromiumVersion}`)

    try {
      for (const profile of profiles) {
        console.log(`\n--- Running profile: ${profile.name} (CPU ${profile.cpuThrottle}x) ---`)
        const load = await runLoadBreakdown(browser, baseUrl, profile)
        console.log(`  load breakdown done (castle worker ${load.castle.workerRoundTripMs}ms)`)

        const coldCastle = await measureColdCastleOpen(
          browser,
          baseUrl,
          townAndMapScenario,
          profile
        )
        console.log(`  cold castle open done (${coldCastle.elapsedMs}ms)`)

        const takeShots = options.shots && profile.name !== 'phone4x'
        const townAndMap = await runTownAndMapSuite(
          browser,
          baseUrl,
          townAndMapScenario,
          profile,
          takeShots
        )
        console.log(
          `  town & map done (warm castle ${townAndMap.castleWarmOpen.elapsedMs}ms, town hall ${townAndMap.townHallOpen.elapsedMs}ms)`
        )

        const battle = await runBattleSuite(
          browser,
          baseUrl,
          battleScenario,
          enemyTile,
          profile,
          takeShots
        )
        console.log(
          `  battle done (enter ${battle.battleEnter.elapsedMs}ms, fly ${battle.flyAnim?.frames?.fps ?? 'n/a'} fps, gallop ${battle.gallopAnim?.frames?.fps ?? 'n/a'} fps, walk ${battle.walkAnim?.frames?.fps ?? 'n/a'} fps, auto ${battle.autoCombatBurst?.frames?.fps ?? 'n/a'} fps)`
        )

        results.profiles[profile.name] = {
          load,
          coldCastle,
          townAndMap,
          battle
        }
      }
    } finally {
      await browser.close()
    }
  } finally {
    server.kill()
  }

  const outJson = path.join(options.out, 'results.json')
  await writeFile(outJson, JSON.stringify(results, null, 2))
  console.log(`\nSaved benchmark results to ${outJson}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
