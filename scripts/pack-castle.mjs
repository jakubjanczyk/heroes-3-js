import { readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

import { extendHall, WALL_WIDTH } from './town-hall-wall.mjs'

// Import the original gradient drawings as sparse light and material samples.
// The high nibble selects a material and the low nibble its light level.
function sample(hex) {
  const rgb = Number.parseInt(hex.slice(0, 6), 16)
  const r = rgb >> 16
  const g = (rgb >> 8) & 255
  const b = rgb & 255
  if (hex.length === 8 && Number.parseInt(hex.slice(6), 16) < 110) return 0
  const light = (3 * r + 5 * g + 2 * b) / 10
  const level = Math.min(15, Math.round(light / 17))
  return 16 * material(r, g, b, light) + level
}

function material(r, g, b, light) {
  const chroma = Math.max(r, g, b) - Math.min(r, g, b)
  if (chroma < 11) return 1
  if (b > r && b > g) {
    if (r > g + 5) return 2
    if (b - r < 42) return 3
    return b - r < 94 ? 4 : 5
  }
  if (g > r + 6) return 6
  if (b < g && r - g < (g - b) * 0.43) return g - b > light * 0.49 ? 7 : 8
  return warmMaterial(r, g, b, light)
}

function warmMaterial(r, g, b, light) {
  if (r - b < light * 0.27) return 9
  if (r - g > (g - b) * 2) return 10
  if (r - b > light * 0.91) return r - g > g - b ? 11 : 12
  if (r - b > light * 0.59) return r - g > g - b ? 13 : 14
  return 15
}

function simplify(points, limit) {
  const result = [points[0]]
  function visit(first, last) {
    const a = points[first],
      b = points[last]
    let worst = limit,
      split
    for (let i = first + 1; i < last; i++) {
      const p = points[i],
        t = (p.x - a.x) / (b.x - a.x)
      const error = Math.abs(p.light - a.light - (b.light - a.light) * t)
      if (error > worst) {
        worst = error
        split = i
      }
    }
    if (split) {
      visit(first, split)
      visit(split, last)
    } else result.push(b)
  }
  if (points.length > 1) visit(0, points.length - 1)
  return result
}

function landscapeSample(hex, y) {
  const rgb = Number.parseInt(hex, 16)
  const r = rgb >> 16
  const g = (rgb >> 8) & 255
  const b = rgb & 255
  if (b > g && b - r > 31 && y >= 192 && y < 235) return 32 + Math.min(15, Math.round(g / 17))
  if (b > g && b > 160 && b >= r && y < 192) {
    const base = 49 + (103 * y) / 209
    const cloud = Math.max(0, Math.min(1, (r - base) / (255 - base)))
    return 48 + Math.round(cloud * 47)
  }
  const value = sample(hex)
  return value >= 32 && value < 96 ? 16 + (value % 16) : value
}

function rowData(line, id, widthScale) {
  const landscape = id === 'LAND' || id === 'CARD'
  const y = Number(line.match(/\) 0 (\d+)px/)[1])
  const stops = Array.from(line.matchAll(/#([\da-f]+) (\d+)\.5px/g), ([, hex, x]) => ({
    x: Number(x),
    hex
  }))
  const drawing = id === 'TOWN_HALL' ? extendHall(stops, y) : stops
  const points = drawing.map(({ x, hex }) => {
    const value = landscape ? landscapeSample(hex, widthScale * y) : sample(hex)
    const rgb = Number.parseInt(hex.slice(0, 6), 16)
    const light = ((rgb >> 16) * 3 + ((rgb >> 8) & 255) * 5 + (rgb & 255) * 2) / 10
    return { x, value, light: value ? light : -255 }
  })
  let last = 0
  const data = []
  const tolerance = landscape && y < 170 ? 8 : 18
  for (const { x, value } of simplify(points, tolerance)) {
    let delta = x - last
    while (delta >= 255) {
      data.push(255)
      delta -= 255
    }
    data.push(delta, value)
    last = x
  }
  return [y, data.length, ...data]
}

const source = readFileSync(process.argv[2], 'utf8')
const chunks = []
function word(value) {
  const buf = Buffer.alloc(2)
  buf.writeUInt16LE(value)
  chunks.push(buf)
}
for (const block of source.trim().split(/\n\n/)) {
  const id =
    block.match(/data-castle-art="(\w+)"/)?.[1] ?? (block.startsWith('.castle') ? 'LAND' : 'CARD')
  const rows = block.split('\n').filter((line) => line.includes('linear-gradient('))
  const width = Number(block.match(/--piece-width: (\d+)/)?.[1] ?? 1000)
  const height = Number(block.match(/--piece-height: (\d+)/)?.[1] ?? 468)
  word(id.length)
  chunks.push(Buffer.from(id))
  word(id === 'TOWN_HALL' ? width + WALL_WIDTH : width)
  word(height)
  word(rows.length)
  for (const line of rows) {
    const [y, length, ...data] = rowData(line, id, 1000 / width)
    word(y)
    word(length)
    chunks.push(Buffer.from(data))
  }
}
writeFileSync('app/heroes/creator/castle.pack', gzipSync(Buffer.concat(chunks), { level: 9 }))
