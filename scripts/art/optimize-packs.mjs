import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'

function fillSpan(rgba, rowOff, x0, x1, r, g, b, a) {
  for (let px = x0; px <= x1; px++) {
    const o = rowOff + px * 4
    rgba[o] = r
    rgba[o + 1] = g
    rgba[o + 2] = b
    rgba[o + 3] = a
  }
}

function interpolateSegment(rgba, rowOff, s0, s1) {
  const span = s1.x - s0.x
  if (span <= 0) return
  const a0 = s0.a / 255
  const a1 = s1.a / 255
  const pr0 = s0.r * a0
  const pg0 = s0.g * a0
  const pb0 = s0.b * a0
  const pr1 = s1.r * a1
  const pg1 = s1.g * a1
  const pb1 = s1.b * a1
  for (let px = s0.x; px <= s1.x; px++) {
    const t = (px - s0.x) / span
    const a = a0 + (a1 - a0) * t
    const o = rowOff + px * 4
    if (a <= 0.002) {
      rgba[o] = rgba[o + 1] = rgba[o + 2] = rgba[o + 3] = 0
    } else {
      rgba[o] = Math.min(255, Math.round((pr0 + (pr1 - pr0) * t) / a))
      rgba[o + 1] = Math.min(255, Math.round((pg0 + (pg1 - pg0) * t) / a))
      rgba[o + 2] = Math.min(255, Math.round((pb0 + (pb1 - pb0) * t) / a))
      rgba[o + 3] = Math.min(255, Math.round(a * 255))
    }
  }
}

function readRowStops(source, state, count, palette, hasAlpha) {
  const stops = []
  let x = 0
  for (let k = 0; k < count; k++) {
    let delta = source[state.i++]
    if (delta === 255) {
      delta = source[state.i] + 256 * source[state.i + 1]
      state.i += 2
    }
    x += delta
    const code = source[state.color++]
    const op = hasAlpha ? source[state.alpha++] : 255
    if (code === 0) {
      stops.push({ x, r: 0, g: 0, b: 0, a: 0 })
    } else {
      stops.push({
        x,
        r: palette[3 * code],
        g: palette[3 * code + 1],
        b: palette[3 * code + 2],
        a: op
      })
    }
  }
  return stops
}

function rasterizeRow(rgba, rowOff, w, stops) {
  const first = stops[0]
  fillSpan(rgba, rowOff, 0, first.x, first.r, first.g, first.b, first.a)
  for (let k = 0; k + 1 < stops.length; k++) {
    interpolateSegment(rgba, rowOff, stops[k], stops[k + 1])
  }
  const last = stops.at(-1)
  fillSpan(rgba, rowOff, last.x, w - 1, last.r, last.g, last.b, last.a)
}

export function decodePieceToRgba(piece, source) {
  const w = piece.drawing?.[0] ?? piece.width
  const h = piece.drawing?.[1] ?? piece.height
  const hasAlpha = Boolean(piece.drawing)
  const palette = new Uint8Array(256 * 3)
  palette.set(source.subarray(4, 4 + 256 * 3))
  const end = source.readUInt32LE(0)
  const colorEnd = hasAlpha ? (source.length + end) / 2 : source.length
  const state = { i: 4 + 256 * 3, color: end, alpha: colorEnd }

  const rgba = new Uint8Array(w * h * 4)
  for (let y = h - 1; y >= 0; y--) {
    const count = source[state.i] + 256 * source[state.i + 1]
    state.i += 2
    if (!count) continue
    const stops = readRowStops(source, state, count, palette, hasAlpha)
    rasterizeRow(rgba, y * w * 4, w, stops)
  }
  return { w, h, hasAlpha, rgba, palette }
}

function transposeRgba(rgba, w, h) {
  const out = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const s = (y * w + x) * 4
      const d = (x * h + y) * 4
      out[d] = rgba[s]
      out[d + 1] = rgba[s + 1]
      out[d + 2] = rgba[s + 2]
      out[d + 3] = rgba[s + 3]
    }
  }
  return out
}

function perceptualErrorSq(r1, g1, b1, a1, r2, g2, b2, a2) {
  if (a1 === 0 && a2 === 0) return 0
  if ((a1 === 0) !== (a2 === 0)) return 1e9
  const da = a1 - a2
  const w1 = a1 / 255
  const w2 = a2 / 255
  const dr = r1 * w1 - r2 * w2
  const dg = g1 * w1 - g2 * w2
  const db = b1 * w1 - b2 * w2
  const dy = 0.299 * dr + 0.587 * dg + 0.114 * db
  const dcb = 0.564 * (db - dy)
  const dcr = 0.713 * (dr - dy)
  return dy * dy + 0.45 * dcb * dcb + 0.55 * dcr * dcr + 4.0 * da * da
}

function segmentFits(rgba, rowOff, a, i, j, startPremul, tolSq) {
  const oj = rowOff + (a + j) * 4
  const aj = rgba[oj + 3]
  if (aj === 0) return -1
  const wj = aj / 255
  const prj = rgba[oj] * wj
  const pgj = rgba[oj + 1] * wj
  const pbj = rgba[oj + 2] * wj
  const span = j - i
  for (let m = i + 1; m < j; m++) {
    const om = rowOff + (a + m) * 4
    const am = rgba[om + 3]
    if (am === 0) return 0
    const t = (m - i) / span
    const aPred = startPremul.a + (aj - startPremul.a) * t
    const inv = aPred > 0.5 ? 255 / aPred : 0
    const err = perceptualErrorSq(
      rgba[om],
      rgba[om + 1],
      rgba[om + 2],
      am,
      (startPremul.r + (prj - startPremul.r) * t) * inv,
      (startPremul.g + (pgj - startPremul.g) * t) * inv,
      (startPremul.b + (pbj - startPremul.b) * t) * inv,
      aPred
    )
    if (err > tolSq) return 0
  }
  return 1
}

function extendTransparentRun(rgba, rowOff, a, n, i, cost, dp, prev) {
  let j = i + 1
  while (j < n && rgba[rowOff + (a + j) * 4 + 3] === 0) j++
  const endZero = j - 1
  if (endZero > i && cost < dp[endZero]) {
    dp[endZero] = cost
    prev[endZero] = i
  }
}

function extendFromIndex(rgba, rowOff, a, n, i, dp, prev, tolSq) {
  const cost = dp[i] + 1
  if (cost < dp[i + 1]) {
    dp[i + 1] = cost
    prev[i + 1] = i
  }
  const oi = rowOff + (a + i) * 4
  const ai = rgba[oi + 3]
  if (ai === 0) {
    extendTransparentRun(rgba, rowOff, a, n, i, cost, dp, prev)
    return
  }
  const wi = ai / 255
  const startPremul = { r: rgba[oi] * wi, g: rgba[oi + 1] * wi, b: rgba[oi + 2] * wi, a: ai }
  for (let j = i + 2; j < n; j++) {
    const status = segmentFits(rgba, rowOff, a, i, j, startPremul, tolSq)
    if (status < 0) break
    if (status === 0 && j - i > 64) break
    if (status === 1 && cost < dp[j]) {
      dp[j] = cost
      prev[j] = i
    }
  }
}

function simplifyRowDP(rgba, rowOff, a, b, tolSq) {
  const n = b - a + 1
  if (n <= 2) return a === b ? [a] : [a, b]
  const dp = new Int32Array(n).fill(1e9)
  const prev = new Int32Array(n).fill(-1)
  dp[0] = 1
  for (let i = 0; i < n - 1; i++) {
    extendFromIndex(rgba, rowOff, a, n, i, dp, prev, tolSq)
  }
  const stops = []
  for (let cur = n - 1; cur >= 0; cur = prev[cur]) {
    stops.push(a + cur)
    if (cur === 0) break
  }
  stops.reverse()
  return stops
}

function snapRgb3(r, g, b, maxSnap) {
  const sr = Math.round(r / 17) * 17
  const sg = Math.round(g / 17) * 17
  const sb = Math.round(b / 17) * 17
  if (Math.abs(r - sr) <= maxSnap && Math.abs(g - sg) <= maxSnap && Math.abs(b - sb) <= maxSnap) {
    return (sr << 16) | (sg << 8) | sb
  }
  return (r << 16) | (g << 8) | b
}

function rowBounds(rgba, rowOff, w, opaqueBackground) {
  if (opaqueBackground) return { a: 0, b: w - 1 }
  let a = 0
  while (a < w && rgba[rowOff + a * 4 + 3] === 0) a++
  if (a === w) return null
  let b = w - 1
  while (b > a && rgba[rowOff + b * 4 + 3] === 0) b--
  return { a: Math.max(0, a - 1), b: Math.min(w - 1, b + 1) }
}

function buildPaletteLookup(origPalette, rgb3Snap) {
  const palColors = []
  const exactMap = new Map()
  for (let idx = 1; idx < 256; idx++) {
    const r = origPalette[3 * idx]
    const g = origPalette[3 * idx + 1]
    const b = origPalette[3 * idx + 2]
    const orig = (r << 16) | (g << 8) | b
    if (!orig) continue
    if (!exactMap.has(orig)) exactMap.set(orig, idx)
    const snapped = rgb3Snap > 0 ? snapRgb3(r, g, b, rgb3Snap) : orig
    palColors.push({ idx, r: (snapped >> 16) & 255, g: (snapped >> 8) & 255, b: snapped & 255 })
  }
  return { palColors, exactMap }
}

function nearestPaletteIndex(c, palColors) {
  const r = (c >> 16) & 255
  const g = (c >> 8) & 255
  const b = c & 255
  let bestDist = 1e18
  let bestIdx = 1
  for (const p of palColors) {
    const dr = r - p.r
    const dg = g - p.g
    const db = b - p.b
    const d = dr * dr + dg * dg + db * db
    if (d < bestDist) {
      bestDist = d
      bestIdx = p.idx
    }
  }
  return bestIdx
}

function packColorIndices(colors, alphas, origPalette, rgb3Snap, offsetsLen, hasAlpha) {
  const { palColors, exactMap } = buildPaletteLookup(origPalette, rgb3Snap)
  const header = Buffer.alloc(4 + 256 * 3)
  header.writeUInt32LE(header.length + offsetsLen)
  for (const p of palColors) {
    header[4 + 3 * p.idx] = p.r
    header[4 + 3 * p.idx + 1] = p.g
    header[4 + 3 * p.idx + 2] = p.b
  }
  const indices = Buffer.alloc(colors.length)
  for (let k = 0; k < colors.length; k++) {
    if (alphas[k] === 0) continue
    indices[k] = exactMap.get(colors[k]) ?? nearestPaletteIndex(colors[k], palColors)
  }
  const parts = [header, indices]
  if (hasAlpha) parts.push(Buffer.from(alphas))
  return { header, indices, alphasBuf: hasAlpha ? Buffer.from(alphas) : null }
}

export function encodeStripRgba(
  rgba,
  w,
  h,
  hasAlpha,
  opaqueBackground,
  origPalette,
  tolFn,
  rgb3Snap
) {
  const offsets = []
  const colors = []
  const alphas = []
  let activeRows = 0

  for (let y = h - 1; y >= 0; y--) {
    const rowOff = y * w * 4
    const bounds = rowBounds(rgba, rowOff, w, opaqueBackground)
    if (!bounds) {
      offsets.push(0, 0)
      continue
    }
    const tol = tolFn(y)
    const stops = simplifyRowDP(rgba, rowOff, bounds.a, bounds.b, tol * tol)
    activeRows++
    offsets.push(stops.length & 255, stops.length >> 8)
    let prevX = 0
    for (const x of stops) {
      const d = x - prevX
      offsets.push(Math.min(d, 255))
      if (d >= 255) offsets.push(d & 255, d >> 8)
      prevX = x
      const o = rowOff + x * 4
      if (rgba[o + 3] === 0) {
        colors.push(0)
        alphas.push(0)
      } else {
        colors.push((rgba[o] << 16) | (rgba[o + 1] << 8) | rgba[o + 2])
        alphas.push(rgba[o + 3])
      }
    }
  }

  const { header, indices, alphasBuf } = packColorIndices(
    colors,
    alphas,
    origPalette,
    rgb3Snap,
    offsets.length,
    hasAlpha
  )
  const parts = [header, Buffer.from(offsets), indices]
  if (alphasBuf) parts.push(alphasBuf)
  return { bytes: Buffer.concat(parts), activeRows, stopCount: colors.length }
}

function packPartsGz(parts) {
  const header = Buffer.from(
    JSON.stringify(parts.map(({ bytes, ...p }) => ({ ...p, length: bytes.length })))
  )
  const lenBuf = Buffer.alloc(4)
  lenBuf.writeUInt32LE(header.length)
  return gzipSync(Buffer.concat([lenBuf, header, ...parts.map((p) => p.bytes)]), { level: 9 })
}

function writeSplitMotionPacks(outParts) {
  const byId = new Map()
  for (const p of outParts) {
    let list = byId.get(p.id)
    if (!list) {
      list = []
      byId.set(p.id, list)
    }
    list.push(p)
  }
  for (const [id, unitParts] of byId) {
    writeFileSync(`app/heroes/gradients/motion/${id}.gradients.gz`, packPartsGz(unitParts))
  }
}

function getRgba(rgba, w, h, x, y) {
  const cx = Math.max(0, Math.min(w - 1, x))
  const cy = Math.max(0, Math.min(h - 1, y))
  const o = (cy * w + cx) * 4
  return [rgba[o], rgba[o + 1], rgba[o + 2], rgba[o + 3]]
}

function pixelsClose(c1, c2) {
  const t1 = c1[3] < 32
  const t2 = c2[3] < 32
  if (t1 !== t2) return false
  if (t1) return true
  return Math.abs(c1[0] - c2[0]) + Math.abs(c1[1] - c2[1]) + Math.abs(c1[2] - c2[2]) < 55
}

function blendPremul(c1, c2, t) {
  const a1 = c1[3] / 255
  const a2 = c2[3] / 255
  const a = a1 * (1 - t) + a2 * t
  if (a <= 0.05) return [0, 0, 0, 0]
  return [
    Math.min(255, Math.round((c1[0] * a1 * (1 - t) + c2[0] * a2 * t) / a)),
    Math.min(255, Math.round((c1[1] * a1 * (1 - t) + c2[1] * a2 * t) / a)),
    Math.min(255, Math.round((c1[2] * a1 * (1 - t) + c2[2] * a2 * t) / a)),
    a > 0.93 ? 255 : Math.round(a * 255)
  ]
}

function samplePremulBilinear(rgba, w, h, fx, fy) {
  const x0 = Math.floor(fx)
  const y0 = Math.floor(fy)
  const tx = fx - x0
  const ty = fy - y0
  const corners = [
    [getRgba(rgba, w, h, x0, y0), (1 - tx) * (1 - ty)],
    [getRgba(rgba, w, h, x0 + 1, y0), tx * (1 - ty)],
    [getRgba(rgba, w, h, x0, y0 + 1), (1 - tx) * ty],
    [getRgba(rgba, w, h, x0 + 1, y0 + 1), tx * ty]
  ]
  let a = 0
  let r = 0
  let g = 0
  let b = 0
  for (const [c, wt] of corners) {
    const wa = (c[3] / 255) * wt
    a += wa
    r += c[0] * wa
    g += c[1] * wa
    b += c[2] * wa
  }
  if (a <= 0.06) return [0, 0, 0, 0]
  return [
    Math.min(255, Math.round(r / a)),
    Math.min(255, Math.round(g / a)),
    Math.min(255, Math.round(b / a)),
    a > 0.93 ? 255 : Math.round(a * 255)
  ]
}

function epxQuads(rgba, w, h, x, y) {
  const p = getRgba(rgba, w, h, x, y)
  const a = getRgba(rgba, w, h, x, y - 1)
  const b = getRgba(rgba, w, h, x + 1, y)
  const c = getRgba(rgba, w, h, x - 1, y)
  const d = getRgba(rgba, w, h, x, y + 1)
  if (pixelsClose(a, d) || pixelsClose(c, b)) return [p, p, p, p]
  return [
    pixelsClose(c, a) ? blendPremul(c, a, 0.5) : p,
    pixelsClose(a, b) ? blendPremul(a, b, 0.5) : p,
    pixelsClose(c, d) ? blendPremul(c, d, 0.5) : p,
    pixelsClose(d, b) ? blendPremul(d, b, 0.5) : p
  ]
}

function unsharpRgba(src, w, h, amount = 0.55) {
  const out = new Uint8Array(src)
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const o = (y * w + x) * 4
      if (src[o + 3] < 40) continue
      for (let ch = 0; ch < 3; ch++) {
        const blur =
          (src[o - 4 + ch] + src[o + 4 + ch] + src[o - w * 4 + ch] + src[o + w * 4 + ch]) * 0.25
        const diff = src[o + ch] - blur
        if (Math.abs(diff) > 5) {
          out[o + ch] = Math.max(0, Math.min(255, Math.round(src[o + ch] + diff * amount)))
        }
      }
    }
  }
  return out
}

function upscale2xSprite(rgba, w, h) {
  const outW = w * 2
  const outH = h * 2
  const out = new Uint8Array(outW * outH * 4)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [p1, p2, p3, p4] = epxQuads(rgba, w, h, x, y)
      const subs = [
        [2 * x, 2 * y, p1, x - 0.25, y - 0.25],
        [2 * x + 1, 2 * y, p2, x + 0.25, y - 0.25],
        [2 * x, 2 * y + 1, p3, x - 0.25, y + 0.25],
        [2 * x + 1, 2 * y + 1, p4, x + 0.25, y + 0.25]
      ]
      for (const [ox, oy, ep, fx, fy] of subs) {
        const res = blendPremul(ep, samplePremulBilinear(rgba, w, h, fx, fy), 0.42)
        const o = (oy * outW + ox) * 4
        out[o] = res[0]
        out[o + 1] = res[1]
        out[o + 2] = res[2]
        out[o + 3] = res[3]
      }
    }
  }
  return { w: outW, h: outH, rgba: unsharpRgba(out, outW, outH) }
}

function shouldUpscaleUnit(piece, upscaleUnits) {
  return upscaleUnits && piece.width === 112 && piece.height === 112 && !piece.drawing
}

function optimizePiece(piece, source, opts) {
  const { tol, landSkyTol, landGroundTol, allowVertical, rgb3Snap, upscaleUnits } = opts
  let { w, h, hasAlpha, rgba, palette } = decodePieceToRgba(piece, source)
  let drawing = piece.drawing
  if (shouldUpscaleUnit(piece, upscaleUnits)) {
    const up = upscale2xSprite(rgba, w, h)
    w = up.w
    h = up.h
    rgba = up.rgba
    hasAlpha = true
    drawing = [w, h]
  }
  const isScenery = ['LAND', 'VISTA', 'COURT'].includes(piece.id)
  const isDetailed = piece.pose === 'portrait' || piece.id === 'VISTA' || piece.id === 'COURT'
  const pieceTol = isDetailed ? tol * 0.75 : tol
  const tolFn = (y) => {
    if (piece.id === 'LAND') return (y * 468) / h < 185 ? landSkyTol : landGroundTol
    return pieceTol
  }
  const horiz = encodeStripRgba(rgba, w, h, hasAlpha, isScenery, palette, tolFn, rgb3Snap)
  let chosen = horiz
  let vertical = false
  // Grass repeats one horizontal scanline at a time across the map.
  if (allowVertical && !isScenery && !/^GRASS_\d+$/.test(piece.id)) {
    const tr = transposeRgba(rgba, w, h)
    const vert = encodeStripRgba(tr, h, w, hasAlpha, false, palette, () => pieceTol, rgb3Snap)
    if (vert.activeRows * 12 + vert.stopCount < (horiz.activeRows * 12 + horiz.stopCount) * 0.92) {
      chosen = vert
      vertical = true
    }
  }
  const end = source.readUInt32LE(0)
  const origStops = piece.drawing ? (source.length - end) / 2 : source.length - end
  const { length: _len, vertical: _v, drawing: _d, ...rest } = piece
  return {
    origStops,
    origGrads: piece.drawing?.[1] ?? piece.height,
    newStops: chosen.stopCount,
    newGrads: chosen.activeRows,
    vertical,
    part: {
      ...rest,
      ...(drawing ? { drawing } : {}),
      ...(vertical ? { vertical: true } : {}),
      bytes: chosen.bytes
    }
  }
}

export function reoptimizePack(packName, opts) {
  const inPath = `app/heroes/gradients/${packName}.gradients.gz`
  const origFile = readFileSync(inPath)
  const raw = gunzipSync(origFile)
  const headerLen = raw.readUInt32LE(0)
  const entries = JSON.parse(raw.toString('utf8', 4, 4 + headerLen))
  let offset = 4 + headerLen

  let origStops = 0
  let newStops = 0
  let origGrads = 0
  let newGrads = 0
  let verticalCount = 0
  const outParts = []

  for (const piece of entries) {
    const source = raw.subarray(offset, offset + piece.length)
    offset += piece.length
    const res = optimizePiece(piece, source, opts)
    origStops += res.origStops
    origGrads += res.origGrads
    newStops += res.newStops
    newGrads += res.newGrads
    if (res.vertical) verticalCount++
    outParts.push(res.part)
  }

  const gz = packPartsGz(outParts)
  if (opts.write) {
    writeFileSync(inPath, gz)
    if (packName === 'motion') writeSplitMotionPacks(outParts)
  }

  return {
    packName,
    origGz: origFile.length,
    newGz: gz.length,
    origGrads,
    newGrads,
    origStops,
    newStops,
    stopReductionPct: Math.round((1 - newStops / origStops) * 1000) / 10,
    verticalCount
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const write = process.argv.includes('--write')
  const tol = Number(process.argv.find((a) => a.startsWith('--tol='))?.split('=')[1] ?? 16)
  const landSkyTol = Number(process.argv.find((a) => a.startsWith('--sky='))?.split('=')[1] ?? tol)
  const landGroundTol = Number(
    process.argv.find((a) => a.startsWith('--ground='))?.split('=')[1] ?? tol
  )
  const rgb3Snap = Number(process.argv.find((a) => a.startsWith('--rgb3='))?.split('=')[1] ?? 5)
  const allowVertical = !process.argv.includes('--no-vertical')
  const upscaleUnits = process.argv.includes('--upscale-units')
  const packsArg = process.argv.find((a) => a.startsWith('--packs='))?.split('=')[1]
  const packs = packsArg ? packsArg.split(',') : ['castle', 'units', 'motion']

  for (const pack of packs) {
    console.log(
      reoptimizePack(pack, {
        tol,
        landSkyTol,
        landGroundTol,
        allowVertical,
        rgb3Snap,
        upscaleUnits,
        write
      })
    )
  }
}
