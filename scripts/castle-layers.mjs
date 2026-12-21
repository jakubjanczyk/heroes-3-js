import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { foreground, sites, wallSize } from '../app/heroes/presentation/castle-sites.js'

// Follow the top and bottom silhouette. An open door or arch remains clickable.
function outline({ pixels, w, width, height }) {
  const upper = [],
    lower = []
  for (let x = 0; x < width; x += 3) {
    let top = height,
      bottom = -1
    const end = Math.min(x + 3, width)
    for (let y = 0; y < height; y++) {
      for (let u = x; u < end; u++) {
        if (!pixels[4 * (y * w + u) + 3]) continue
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

function drawing(directory, id, width, height) {
  const w = Math.ceil(width / 8) * 8
  const h = Math.ceil(height / 8) * 8
  const land = id === 'LAND' || id === 'CARD'
  const source = join(directory, land ? 'land.png' : `${id}.png`)
  const trim = land
    ? []
    : [
        '-channel',
        'A',
        '-threshold',
        '50%',
        '+channel',
        '-background',
        'none',
        '-bordercolor',
        'none',
        '-border',
        '1',
        '-trim',
        '+repage'
      ]
  const pixels = execFileSync(
    'magick',
    [
      source,
      ...trim,
      '-resize',
      `${width}x${height}!`,
      '-unsharp',
      land ? '0x0.5+0.13+0.03' : '0x0.65+0.6+0.025',
      '-channel',
      'A',
      '-threshold',
      '45%',
      '+channel',
      '-background',
      'none',
      '-gravity',
      'NorthWest',
      '-extent',
      `${w}x${h}`,
      '-depth',
      '8',
      'rgba:-'
    ],
    { maxBuffer: 8 * 1024 * 1024 }
  )
  const art = { id, width, height, w, h, pixels }
  if (sites[id]) art.outline = outline(art)
  return art
}

// Keep the narrow arches and banner edges legible at fractional town scales.
const detailed = new Set([
  'GRIFFIN_BASTION',
  'CASTLE',
  'TRAINING_GROUNDS',
  'TOWN_HALL',
  'BARRACKS',
  'ARCHERS_TOWER',
  'GUARDHOUSE',
  'BROTHERHOOD_OF_THE_SWORD',
  'PORTAL_OF_GLORY',
  'MONASTERY',
  'MAGE_GUILD_1'
])

export function castleLayers(directory) {
  if (!directory) throw new Error('Usage: node scripts/pack-castle.mjs <art directory>')
  return [
    drawing(directory, 'LAND', 1000, 468),
    drawing(directory, 'CARD', 192, 90),
    drawing(directory, 'WALL', ...wallSize),
    ...Object.entries(foreground).map(([id, [, , width, height]]) =>
      drawing(directory, id, width, height)
    ),
    ...Object.entries(sites).map(([id, [, , width, height]]) => {
      const scale = detailed.has(id) ? 1.5 : 1
      return drawing(directory, id, Math.round(width * scale), Math.round(height * scale))
    })
  ]
}
