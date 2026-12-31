import { execFileSync } from 'node:child_process'
import { layout } from '../../app/heroes/presentation/rampart-sites.js'
import { outline } from '../art/compile.mjs'
import { encodeStops, readDrawing, writeDrawing } from '../art/stops.mjs'
import { optimizeHighlands } from './optimize.mjs'

const sheet = process.argv[2]
if (!sheet) throw Error('Pass the transparent 1536 × 1024 Highlands building sheet.')

const crops = {
  UPG_HOMESTEAD: '1148x520+6+13',
  FOUNTAIN_OF_FORTUNE: '1128x422+14+571',
  GRAIL: '335x1005+1178+9'
}

function building([id, center, ground, width, height, level]) {
  const w = Math.round(width * 1.35)
  const h = Math.round(height * 1.35)
  const pixels = execFileSync('magick', [
    sheet,
    '-crop',
    crops[id],
    '+repage',
    '-resize',
    `${w}x${h}!`,
    '-unsharp',
    '0x1.1+1.15+0.025',
    '-channel',
    'A',
    '-level',
    '16%,96%',
    '+channel',
    '-depth',
    '8',
    'rgba:-'
  ])
  const hit = outline({ pixels, width: w, height: h }, 100)
  const bytes = encodeStops(pixels, w, h, () => 8, true)
  return {
    id,
    family: id,
    x: Math.round(center - width / 2),
    y: ground - height,
    width,
    height,
    level,
    drawing: [w, h],
    hit,
    bytes
  }
}

const existing = new Map(readDrawing('rampart').map((part) => [part.id, part]))
const parts = layout.map((row) =>
  crops[row[0]] ? optimizeHighlands(building(row)) : existing.get(row[0])
)
parts.push(existing.get('HIGHLANDS_CARD'))
writeDrawing('rampart', parts)
