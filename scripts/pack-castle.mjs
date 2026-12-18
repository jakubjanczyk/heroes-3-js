import { readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { extendHall, WALL_WIDTH } from './town-hall-wall.mjs'

function stops(line, hall, y) {
  const points = Array.from(line.matchAll(/#([\da-f]+) (\d+)\.5px/g), ([, hex, x]) => ({
    x: Number(x),
    hex
  }))
  return (hall ? extendHall(points, y) : points).map(({ x, hex }) => {
    const color = Number.parseInt(hex.slice(0, 6), 16)
    const alpha = hex.length === 8 ? Number.parseInt(hex.slice(6), 16) : 255
    return { x, channels: [color >> 16, (color >> 8) & 255, color & 255, alpha] }
  })
}

function readRow(row, points) {
  let i = 0
  for (let x = 0; x < row.length / 4; x++) {
    while (i + 1 < points.length && points[i + 1].x <= x) i++
    const a = points[i]
    const b = points[i + 1] ?? a
    const t = Math.max(0, x - a.x) / Math.max(1, b.x - a.x)
    const alpha = (1 - t) * a.channels[3] + t * b.channels[3]
    if (alpha < 110) continue
    for (let k = 0; k < 3; k++) {
      row[4 * x + k] = Math.round(
        ((1 - t) * a.channels[k] * a.channels[3] + t * b.channels[k] * b.channels[3]) / alpha
      )
    }
    row[4 * x + 3] = 255
  }
}

function drawing(block) {
  const id =
    block.match(/data-castle-art="(\w+)"/)?.[1] ?? (block.startsWith('.castle') ? 'LAND' : 'CARD')
  const hall = id === 'TOWN_HALL'
  const width = Number(block.match(/--piece-width: (\d+)/)?.[1] ?? 1000) + (hall ? WALL_WIDTH : 0)
  const height = Number(block.match(/--piece-height: (\d+)/)?.[1] ?? 468)
  const w = Math.ceil(width / 8) * 8,
    h = Math.ceil(height / 8) * 8
  const pixels = new Uint8Array(w * h * 4)
  for (const line of block.split('\n').filter((line) => line.includes('linear-gradient('))) {
    const y = Number(line.match(/\) 0 (\d+)px/)[1])
    readRow(pixels.subarray(4 * y * w, 4 * (y * w + width)), stops(line, hall, y))
  }
  return { id, width, height, w, h, pixels }
}

function neighborMean(src, i, w) {
  let sum = 0,
    count = 0
  for (const j of [i - w, i + w, i - 1, i + 1]) {
    if (src[j] >= 0 && Math.abs((j % w) - (i % w)) <= 1) {
      sum += src[j]
      count++
    }
  }
  return count ? sum / count : -1
}

function lightField({ w, h, pixels }) {
  const levels = new Float32Array(w * h).fill(-1)
  for (let i = 0; i < levels.length; i++) {
    const j = i * 4
    if (pixels[j + 3]) levels[i] = (3 * pixels[j] + 5 * pixels[j + 1] + 2 * pixels[j + 2]) / 10
  }
  // Extend the edge under transparent pixels to keep the silhouette sharp.
  for (let pass = 0; pass < 5; pass++) {
    const src = levels.slice()
    for (let i = 0; i < src.length; i++) {
      if (src[i] < 0) levels[i] = neighborMean(src, i, w)
    }
  }
  return levels
}

function tint({ w, pixels }, x, y) {
  let red = 0,
    blue = 0,
    count = 0
  for (let v = y; v < y + 4; v++)
    for (let u = x; u < x + 4; u++) {
      const j = (v * w + u) * 4
      if (!pixels[j + 3]) continue
      red += pixels[j] - pixels[j + 1]
      blue += pixels[j + 2] - pixels[j + 1]
      count++
    }
  if (!count) return 0
  const quantize = (v) => Math.max(0, Math.min(15, Math.round(v / count / 10) + 8))
  return quantize(red) * 16 + quantize(blue)
}

const basis = Float64Array.from({ length: 64 }, (_, i) => {
  const k = i >> 3
  return (Math.cos(((2 * (i % 8) + 1) * k * Math.PI) / 16) * (k === 0 ? Math.SQRT1_2 : 1)) / 2
})
function lighting(src, w, start) {
  const temp = new Float64Array(64)
  const out = new Float64Array(64)
  for (let y = 0; y < 8; y++)
    for (let u = 0; u < 8; u++)
      for (let x = 0; x < 8; x++) temp[y * 8 + u] += src[start + y * w + x] * basis[u * 8 + x]
  for (let v = 0; v < 8; v++)
    for (let u = 0; u < 8; u++)
      for (let y = 0; y < 8; y++) out[v * 8 + u] += temp[y * 8 + u] * basis[v * 8 + y]
  return out
}

function coverage({ pixels, w }, x, y) {
  const mask = []
  for (let v = y; v < y + 8; v++) {
    let row = 0
    for (let u = 0; u < 8; u++) if (pixels[(v * w + x + u) * 4 + 3]) row |= 1 << u
    mask.push(row)
  }
  return mask
}

// Store the low frequencies more precisely than the fine texture.
function steps(quality) {
  return Array.from({ length: 64 }, (_, i) =>
    i ? Math.round(quality * (0.62 + Math.hypot(i >> 3, i % 8) * 0.13)) : 10
  )
}

function writeBlock(coeff, weights) {
  for (let i = 0; i < 64; i++) {
    const value = Math.round((coeff[i] - (i ? 0 : 1024)) / weights[i])
    if (value < -128 || value > 127) throw new Error('Castle coefficient out of range')
    bands[i].push(value)
  }
}

function encode(art, weights) {
  const levels = lightField(art)
  for (let y = 0; y < art.h; y += 4) for (let x = 0; x < art.w; x += 4) colors.push(tint(art, x, y))
  for (let y = 0; y < art.h; y += 8)
    for (let x = 0; x < art.w; x += 8) {
      const mask = coverage(art, x, y)
      masks.push(...mask)
      if (mask.some(Boolean)) writeBlock(lighting(levels, art.w, y * art.w + x), weights)
    }
}

// Group coefficients by frequency so gzip sees similar values together.
function sparseBands() {
  const skips = [],
    values = []
  let zeros = 0
  for (const band of bands)
    for (const value of band) {
      if (value === 0 && zeros < 255) zeros++
      else {
        skips.push(zeros)
        values.push(value)
        zeros = 0
      }
    }
  return [Buffer.from(skips), Buffer.from(values)]
}

const drawings = readFileSync(process.argv[2], 'utf8').trim().split(/\n\n/).map(drawing)
const width = 1000
const shelves = []
let height = 0
const masks = []
const colors = []
const bands = Array.from({ length: 64 }, () => [])
const layout = []
const terrain = steps(47),
  buildings = steps(39)
for (const art of drawings.sort((a, b) => b.height - a.height)) {
  const h = art.height
  let shelf = shelves.find((row) => row.x + art.width <= width && h <= row.height)
  if (!shelf) {
    shelf = { x: 0, y: height, height: h }
    shelves.push(shelf)
    height += h + 2
  }
  const land = ['LAND', 'CARD'].includes(art.id)
  layout.push({ kind: art.id, width: art.width, height: h, left: shelf.x, top: shelf.y })
  shelf.x += art.width + 2
  encode(art, land ? terrain : buildings)
}
const header = Buffer.from(
  JSON.stringify({
    width,
    height,
    layout,
    terrain,
    buildings,
    maskSize: masks.length,
    count: bands[0].length
  })
)
const prefix = Buffer.alloc(4)
prefix.writeUInt32LE(header.length)
const pack = Buffer.concat([
  prefix,
  header,
  Buffer.from(masks),
  Buffer.from(colors),
  ...sparseBands()
])
writeFileSync('app/heroes/creator/castle.pack', gzipSync(pack, { level: 9 }))
