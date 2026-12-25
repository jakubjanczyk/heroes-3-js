import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { sites, sizes } from '../../app/heroes/presentation/castle-sites.js'
import { encodeStops, writeDrawing } from './stops.mjs'

// Follow the top and bottom silhouette. An open door or arch remains clickable.
function outline({ pixels, width, height }) {
  const upper = [],
    lower = []
  for (let x = 0; x < width; x += 3) {
    let top = height,
      bottom = -1
    const end = Math.min(x + 3, width)
    for (let y = 0; y < height; y++) {
      for (let u = x; u < end; u++) {
        if (!pixels[4 * (y * width + u) + 3]) continue
        top = Math.min(top, y)
        bottom = y + 1
      }
    }
    if (bottom < 0) continue
    upper.push([x, top], [end, top])
    lower.push([x, bottom], [end, bottom])
  }
  if (!upper.length) throw new Error('Empty Castle building')
  const points = upper.concat(lower.reverse())
  return points.filter(([x, y], i) => {
    const prev = points.at(i - 1),
      next = points[(i + 1) % points.length]
    return !((prev[0] === x && next[0] === x) || (prev[1] === y && next[1] === y))
  })
}

// The base dwellings borrow the masonry, roof or tent from the upgraded design.
// Work in the original proportions before fitting each piece to its plot.
const basePieces = {
  BARRACKS(x, y) {
    if (y < 0.115 || y > 0.345) return [x, y]
    if (x < 0.13 || x > 0.87) return null
    if (x < 0.24) return [0.25 + (x - 0.13), y]
    if (x > 0.76) return [0.64 + (x - 0.76), y]
    return [x, y]
  },
  GUARDHOUSE(x, y) {
    if (y < 0.115 || y > 0.355) return [x, y]
    if (x > 0.91) return null
    if (x > 0.2 && x < 0.405)
      return [0.409 + (x - 0.2) * 0.55, y < 0.24 ? y : 0.54 + (y - 0.24) * 0.6]
    if (x > 0.75) return [1.5 - x, y < 0.24 ? y : 0.54 + (y - 0.24) * 0.6]
    return [x, y]
  },
  ARCHERS_TOWER(x, y) {
    if (y < 0.43 && x > 0.52) return [0.84 - x, y]
    return [x, y]
  },
  GRIFFIN_TOWER(x, y) {
    if (x > 0.68 && x < 0.83 && y < 0.56) return [0.85 + (x - 0.68) * 0.45, y - 0.04]
    return [x, y]
  },
  MONASTERY(x, y) {
    const u = x * 0.7,
      v = 0.39 + 0.61 * y
    return [u > 0.35 ? 0.7 - u : u, v]
  },
  TRAINING_GROUNDS(x, y) {
    if (y < 0.44 && x > 0.52) return null
    if (y < 0.45 && x > 0.3 && x < 0.47) return [0.6 - x, y]
    return [x, y]
  },
  PORTAL_OF_GLORY(x, y) {
    return [0.193 + x * 0.614, y]
  }
}

function gate(x, y) {
  const dx = x - 0.494
  const radius = Math.hypot(dx, Math.min(0, y - 0.421) * 0.347)
  if (Math.abs(dx) > 0.069 || y > 0.793 || y < 0.19) return
  if (radius > 0.058) return 0
  if (radius > 0.05 || (y > 0.39 && y < 0.427)) return 0xd69539ff
  if (radius > 0.036) return dx < 0 ? 0xfff8d8ff : 0xe7d9bbff
  if (y < 0.36) return 0x684828ff
  if (y > 0.72 || (y > 0.51 && y < 0.54)) return 0xe3aa45ff
  if (Math.abs(dx) < 0.004) return 0x764629ff
  return Math.round(dx * 188) % 2 ? 0xffe59bff : 0xd79638ff
}

function fit(source, id, width, height, w, h) {
  const portal = id.endsWith('PORTAL_OF_GLORY')
  if (!basePieces[id] && !portal) return source
  const sample = basePieces[id] ?? ((x, y) => [x, y])
  const detail = portal ? gate : () => undefined
  const pixels = Buffer.alloc(width * height * 4)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const uv = sample((x + 0.5) / width, (y + 0.5) / height)
      if (!uv) continue
      const u = Math.floor(uv[0] * w),
        v = Math.floor(uv[1] * h)
      if (u < 0 || v < 0 || u >= w || v >= h) continue
      const lintel = detail(...uv)
      pixels.writeUInt32BE(lintel ?? source.readUInt32BE(4 * (v * w + u)), 4 * (y * width + x))
    }
  return pixels
}

function tolerance(id, y) {
  if (id === 'LAND') return y < 145 ? 10 : 30
  if (id === 'STREET' || id === 'RIDGE') return 24
  return 18
}

export function layer(filename, id, width, height, shared = false) {
  const land = id === 'LAND'
  const w = shared && basePieces[id] ? width * 3 : width
  const h = shared && basePieces[id] ? height * 3 : height
  const source = execFileSync(
    'magick',
    [
      filename,
      ...(land
        ? []
        : [
            '-channel',
            'A',
            '-threshold',
            '50%',
            '+channel',
            '-bordercolor',
            'none',
            '-border',
            '1',
            '-trim',
            '+repage'
          ]),
      '-resize',
      `${w}x${h}!`,
      '-unsharp',
      land ? '0x0.5+0.32+0.025' : '0x0.62+0.55+0.025',
      '-channel',
      'A',
      '-threshold',
      '45%',
      '+channel',
      '-depth',
      '8',
      'rgba:-'
    ],
    { maxBuffer: 8000000 }
  )
  if (source.length !== 4 * w * h) throw Error('Expected one building layer.')
  return castleDrawing(id, width, height, shared ? fit(source, id, width, height, w, h) : source)
}

export function castleDrawing(id, width, height, pixels) {
  const bytes = encodeStops(pixels, width, height, (y) => tolerance(id, y))
  const hit = sites[id] ? outline({ pixels, width, height }) : undefined
  return { id, width, height, hit, bytes }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const directory = process.argv[2]
  if (!directory) throw Error('Pass the Castle source directory.')
  const parts = Object.entries({ ...sizes, LAND: [0, 0, 1000, 468] }).map(
    ([id, [, , width, height]]) => {
      const name = id === 'LAND' ? 'land' : id.replace(/^UPG_/, '')
      return layer(join(directory, `${name}.png`), id, width, height, true)
    }
  )
  writeDrawing('castle', parts)
}
