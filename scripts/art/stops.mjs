import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'

export function encodeStops(pixels, width, height, tolerance, withOpacity = false) {
  const offsets = [],
    colors = []
  for (let y = height - 1; y >= 0; y--)
    encodeRow(offsets, colors, pixels.subarray(y * width * 4, (y + 1) * width * 4), tolerance(y))
  const stops = packStops(offsets, colors)
  if (!withOpacity) return stops
  return Buffer.concat([stops, Buffer.from(colors.map((color) => color & 255))])
}

function simplify(row, lo, hi, tolerance, out) {
  let error = tolerance,
    split = 0
  for (let x = lo + 1; x < hi; x++) {
    const ratio = (x - lo) / (hi - lo)
    for (let i = 0; i < 4; i++) {
      const left = row[4 * lo + i]
      const e =
        Math.abs(row[4 * x + i] - left - ratio * (row[4 * hi + i] - left)) * (i === 3 ? 4 : 1)
      if (e > error) {
        error = e
        split = x
      }
    }
  }
  if (!split) {
    out.push(hi)
    return
  }
  simplify(row, lo, split, tolerance, out)
  simplify(row, split, hi, tolerance, out)
}
function word(bytes, v) {
  bytes.push(v & 255, v >> 8)
}
function encodeRow(bytes, colors, row, tolerance) {
  const n = row.length / 4
  let a = 0,
    b = n - 1
  for (let i = 0; i < n; i++) if (!row[4 * i + 3]) row.fill(0, 4 * i, 4 * i + 4)
  while (a < n && !row[4 * a + 3]) a++
  if (a === n) return word(bytes, 0)
  while (!row[4 * b + 3]) b--
  a = Math.max(0, a - 1)
  b = Math.min(n - 1, b + 1)
  const stops = [a]
  simplify(row, a, b, tolerance, stops)
  word(bytes, stops.length)
  let prev = 0
  for (const x of stops) {
    const d = x - prev
    bytes.push(Math.min(d, 255))
    if (d >= 255) word(bytes, d)
    prev = x
    colors.push(row.readUInt32BE(4 * x))
  }
}

function palettePixels(colors) {
  const rows = Math.ceil(colors.length / 256)
  const input = Buffer.alloc(rows * 256 * 4)
  const pigments = new Set()
  for (const [i, color] of colors.entries()) {
    input.writeUInt32BE(color, 4 * i)
    if (pigments.size <= 255 && color & 255) pigments.add(color >>> 8)
  }
  // Palette index zero is reserved for transparent pixels.
  if (pigments.size <= 255) return input
  return execFileSync(
    'magick',
    [
      '-size',
      `256x${rows}`,
      '-depth',
      '8',
      'rgba:-',
      '+dither',
      '-colors',
      '255',
      '-depth',
      '8',
      'rgba:-'
    ],
    { input, maxBuffer: input.length + 4096 }
  )
}

// Store positions and pigments separately. A short ramp of related stone
// or cloth colours compresses better without the distances between stops.
function packStops(offsets, colors) {
  const count = colors.length
  const reduced = palettePixels(colors)
  const palette = new Map()
  const header = Buffer.alloc(4 + 256 * 3)
  header.writeUInt32LE(header.length + offsets.length)
  const indices = Buffer.alloc(count)
  for (let i = 0; i < count; i++) {
    if (!(colors[i] & 255)) continue
    const rgb = reduced.readUIntBE(i * 4, 3)
    if (!palette.has(rgb)) {
      const index = palette.size + 1
      header.writeUIntBE(rgb, 4 + 3 * index, 3)
      palette.set(rgb, index)
    }
    indices[i] = palette.get(rgb)
  }
  return Buffer.concat([header, Buffer.from(offsets), indices])
}
export function readDrawing(name) {
  const file = gunzipSync(readFileSync(`app/heroes/gradients/${name}.gradients.gz`))
  let offset = 4 + file.readUInt32LE(0)
  const entries = JSON.parse(file.toString('utf8', 4, offset))
  return entries.map(({ length, ...piece }) => {
    const bytes = file.subarray(offset, offset + length)
    offset += length
    return { ...piece, bytes }
  })
}
export function packDrawing(parts) {
  const header = Buffer.from(
    JSON.stringify(parts.map(({ bytes, ...piece }) => ({ ...piece, length: bytes.length })))
  )
  const length = Buffer.alloc(4)
  length.writeUInt32LE(header.length)
  return gzipSync(Buffer.concat([length, header, ...parts.map((p) => p.bytes)]), {
    level: 9
  })
}

export function writeDrawing(name, parts) {
  const bundle = packDrawing(parts)
  writeFileSync(`app/heroes/gradients/${name}.gradients.gz`, bundle)
  console.log(name, parts.length, bundle.length)
}
