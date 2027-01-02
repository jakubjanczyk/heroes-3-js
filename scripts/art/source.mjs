import { readFileSync } from 'node:fs'
import { courtyard, courtyardPalette } from '../../art-source/castle/courtyard.mjs'
import { campfire, campfirePalette } from '../../art-source/objects/campfire.mjs'
import landmarks from '../../art-source/objects/landmarks.mjs'
import { lighthouse, lighthousePalette } from '../../art-source/objects/lighthouse.mjs'
import { boxPalette, pandorasBox } from '../../art-source/objects/pandoras-box.mjs'
import { shipyard, shipyardPalette } from '../../art-source/objects/shipyard.mjs'
import { palette as iconPalette, townIcons } from '../../art-source/objects/town-icons.mjs'
import { leanTo, swanPond, palette as waysidePalette } from '../../art-source/objects/wayside.mjs'
import { grassArt, palette as grassPalette } from '../../art-source/terrain/grass.mjs'
import { labels } from './units/compile.mjs'

const patterns = {
  ...Object.fromEntries(Object.entries(grassArt).map(([id, art]) => [id, [art, grassPalette]])),
  ...Object.fromEntries(Object.entries(townIcons).map(([id, art]) => [id, [art, iconPalette]])),
  MINE: [landmarks.mine, landmarks.palette],
  MILL: [landmarks.tower, landmarks.palette],
  SAILS: [landmarks.sails, landmarks.palette],
  MAP_LIGHTHOUSE: [lighthouse, lighthousePalette],
  MAP_SHIPYARD: [shipyard, shipyardPalette],
  LEAN_TO: [leanTo, waysidePalette],
  PANDORAS_BOX: [pandorasBox, boxPalette],
  SWAN_POND: [swanPond, waysidePalette],
  FIRE: [campfire, campfirePalette],
  COURT: [courtyard, courtyardPalette]
}

const palette = {
  k: '080910',
  s: '515364',
  m: '999ba1',
  h: 'fffcf4',
  b: '101647',
  B: '334da1',
  l: '98b2f3',
  w: '321f19',
  W: '89503c',
  g: 'c6a251',
  G: 'ffedb5'
}

export function template({ id, kind, width, height }) {
  if (kind === 'creature')
    return { palette, frames: Object.fromEntries(labels.map((label) => [label, []])) }
  if (kind === 'object') {
    const [art, colors] = patterns[id]
    const rows = art
      .split('\n')
      .slice(0, height)
      .map((row) => row.slice(0, width).trimEnd())
    return {
      palette: Object.fromEntries(Object.entries(colors).map(([k, v]) => [k, v.slice(0, 6)])),
      rows
    }
  }
  return { palette, rows: [] }
}

function pigment(color, symbol, key, x, y) {
  if (typeof color !== 'string' || !/^[a-f0-9]{6}$/i.test(color))
    throw Error(`${key} row ${y + 1}, column ${x + 1} needs a six-digit colour for "${symbol}".`)
  return Number.parseInt(`${color}ff`, 16)
}

function paint(source, target, key, width, height, stride = width, start = 0) {
  const rows = source.frames ? source.frames[key] : source.rows
  if (!Array.isArray(rows) || !rows.length) throw Error(`${key} needs rows of text.`)
  if (rows.length > height) throw Error(`${key} exceeds ${height} rows.`)
  let count = 0
  for (const [y, row] of rows.entries()) {
    if (typeof row !== 'string' || row.length > width)
      throw Error(`${key} row ${y + 1} must be a string up to ${width} columns.`)
    for (let x = 0; x < row.length; x++) {
      const symbol = row[x]
      if (symbol === ' ') continue
      const value = pigment(source.palette?.[symbol], symbol, key, x, y)
      target.writeUInt32BE(value, 4 * (start + y * stride + x))
      count++
    }
  }
  if (!count) throw Error(`${key} is empty.`)
}

export function textSource(path, spec) {
  const source = JSON.parse(readFileSync(path, 'utf8'))
  if (source.id && source.id !== spec.id)
    throw Error(`Draft is for ${source.id}, requested ${spec.id}.`)
  if (spec.kind !== 'creature') {
    const { id, width, height } = spec
    const pixels = Buffer.alloc(width * height * 4)
    paint(source, pixels, id, width, height)
    return pixels
  }
  // Each frame has a transparent border, including when a stroke reaches its last column.
  const cell = 114
  const size = cell * 3
  const pixels = Buffer.alloc(size * size * 4)
  for (const [i, key] of labels.entries()) {
    const start = (Math.floor(i / 3) * cell + 1) * size + (i % 3) * cell + 1
    paint(source, pixels, key, cell - 2, cell - 2, size, start)
  }
  return { size, pixels }
}
