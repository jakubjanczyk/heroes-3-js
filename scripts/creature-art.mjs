import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'

import { shadeCastle } from './castle-colours.mjs'

const output = 'app/heroes/presentation/creatures'
const monsters = JSON.parse(readFileSync('game/data/monsters.json', 'utf8'))
const alphabet =
  '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!#%&()*+,-./:;<=>?@[]^_{}|~'

function motion({ abilities = [] }) {
  if (abilities.includes('flying')) return 'fly'
  if (abilities.includes('ranged')) return 'shoot'
  if (abilities.includes('jousting')) return 'ride'
  return 'walk'
}

function brief({ name, abilities }) {
  const movement = {
    fly: 'wings high, gliding, wings down',
    ride: 'galloping, gathering, extending',
    walk: 'left stride, passing step, right stride',
    shoot: 'left stride, passing step, right stride'
  }[motion({ abilities })]
  return `Original ${name} for a late 1990s fantasy strategy game. Transparent square PNG, 3 × 3 equal square cells separated by clear gutters. No text, lines, shadows or scenery. Same clothing, proportions and scale in every full-body drawing. Realistic proportions, strong silhouette, hand-painted pixel clusters, deep cool shadows, warm highlights, bright glints and restrained team colours. Design for 64 × 64 pixels. Face right and keep the whole figure and equipment inside each cell.
Row 1: close-up bust, standing ready, second idle pose with feet planted.
Row 2: ${movement}.
Row 3: ${abilities?.includes('ranged') ? 'shooting' : 'attacking'}, recoiling, lying fallen.
Keep the eyes of the portrait just above centre. Leave transparent margins even at the edges.`
}

function decode(source) {
  if (source.length < 24) throw Error('Expected a PNG sheet.')
  const size = source.readUInt32BE(16)
  if (
    source.toString('hex', 0, 8) !== '89504e470d0a1a0a' ||
    source.readUInt32BE(20) !== size ||
    size < 192 ||
    size > 4096
  )
    throw Error('Use a square transparent PNG between 192 and 4096 pixels wide.')
  const args = ['png:-', '-colorspace', 'sRGB', '-alpha', 'on', '-depth', '8', 'rgba:-']
  const pixels = magick(args, source)
  if (pixels.length !== size * size * 4) throw Error('Expected one image.')
  return { size, pixels }
}

function magick(args, input) {
  return execFileSync('magick', args, { input, maxBuffer: 72 * 1024 * 1024 })
}

function bounds({ size, pixels }, cell) {
  const col = cell % 3
  const row = Math.floor(cell / 3)
  const edge = (n) => Math.round((size * n) / 3)
  let left = size,
    top = size,
    right = -1,
    bottom = -1
  for (let y = edge(row); y < edge(row + 1); y++) {
    for (let x = edge(col); x < edge(col + 1); x++) {
      if (pixels[(y * size + x) * 4 + 3] < 128) continue
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
    }
  }
  if (right < left) throw Error(`Cell ${cell + 1} is empty.`)
  if (
    left === edge(col) ||
    right === edge(col + 1) - 1 ||
    top === edge(row) ||
    bottom === edge(row + 1) - 1
  )
    throw Error(`Art touches the edge of cell ${cell + 1}. Add a transparent gutter.`)
  return { width: right - left + 1, height: bottom - top + 1, left, top }
}

function frames(sheet, cells, width, height, margin) {
  // Feet share a baseline. A raised arm must not shrink the entire character.
  const scale = Math.min(
    (width - margin) / Math.max(...cells.map((cell) => cell.width)),
    (height - margin) / Math.max(...cells.map((cell) => cell.height))
  )
  return cells.map((cell) => {
    const crop = `${cell.width}x${cell.height}+${cell.left}+${cell.top}`
    const resized = `${Math.round(cell.width * scale)}x${Math.round(cell.height * scale)}!`
    const args = [
      '-size',
      `${sheet.size}x${sheet.size}`,
      '-depth',
      '8',
      'rgba:-',
      '-crop',
      crop,
      '+repage',
      '-filter',
      'Lanczos',
      '-resize',
      resized,
      '-unsharp',
      '0x0.65+0.9+0.02',
      '-modulate',
      '115,132,100',
      '-channel',
      'A',
      '-threshold',
      width === 40 ? '22%' : '34%',
      '+channel',
      '-background',
      'none',
      '-gravity',
      'south',
      '-extent',
      `${width}x${height - margin / 2}`,
      '-gravity',
      'north',
      '-extent',
      `${width}x${height}`,
      '-depth',
      '8',
      'rgba:-'
    ]
    return magick(args, sheet.pixels)
  })
}

function indexedRows(input) {
  const pixels = magick(
    [
      '-size',
      `64x${input.length / 256}`,
      '-depth',
      '8',
      'rgba:-',
      '+dither',
      '-colors',
      '80',
      '-depth',
      '8',
      'rgba:-'
    ],
    input
  )
  const palette = {}
  const keys = new Map()
  let offset = 0
  function pixel() {
    const rgb = pixels.toString('hex', offset, offset + 3)
    offset += 4
    if (pixels[offset - 1] < 128) return ' '
    if (!keys.has(rgb)) {
      const key = alphabet[keys.size]
      if (!key) throw Error('Palette overflow.')
      keys.set(rgb, key)
      palette[key] = rgb
    }
    return keys.get(rgb)
  }
  function rows(width, height) {
    const lines = Array.from({ length: height }, () =>
      Array.from({ length: width }, pixel).join('').trimEnd()
    )
    const drawing = lines.join('\n')
    if (!drawing.trim()) throw Error('A pose vanished at game scale.')
    return drawing
  }
  return { palette, rows }
}

function compile(sheet, castle) {
  const [bust, ...bodies] = Array.from({ length: 9 }, (_, cell) => bounds(sheet, cell))
  const poses = [...frames(sheet, [bust], 64, 64, 0), ...frames(sheet, bodies, 64, 64, 2)]
  const map = frames(sheet, bodies.slice(0, 2), 40, 48, 4)
  if (castle) {
    const names = [
      'portrait',
      'ready',
      'idle',
      'raised',
      'pass',
      'down',
      'attack',
      'recoil',
      'fallen'
    ]
    for (const [i, frame] of poses.entries()) shadeCastle(castle, frame, 64, names[i])
    for (const frame of map) shadeCastle(castle, frame, 40, 'map')
  }
  // Quantize all poses together to keep the highlights steady during movement.
  const input = Buffer.concat([...poses, ...map])
  const { palette, rows } = indexedRows(input)
  const [portrait, stand, idle, left, pass, right, strike, recoil, fallen] = poses.map(() =>
    rows(64, 64)
  )
  return {
    palette,
    // The full strip has room for attacks. Size the unit by the standing silhouette.
    readyHeight: stand.trim().split('\n').length,
    portrait: [portrait],
    battle: [stand, left, pass, right, strike, recoil, fallen, idle],
    map: map.map(() => rows(40, 48))
  }
}

function format(code) {
  return execFileSync('node_modules/.bin/biome', ['format', '--stdin-file-path=creature.js'], {
    input: code,
    encoding: 'utf8'
  })
}

function register(id, art) {
  const ids = [
    ...new Set([
      ...readdirSync(output)
        .filter((file) => /^[A-Z][A-Z0-9_]*\.js$/.test(file))
        .map((file) => file.slice(0, -3)),
      id
    ])
  ].sort()
  const imports = ids.map((key) => `import ${key} from './${key}.js'`)
  const entries = ids.map((key) => {
    const { name, namePlural } = monsters[key]
    return `{... ${key},motion:'${motion(monsters[key])}',id:'${key}',name:${JSON.stringify(name)},namePlural:${JSON.stringify(namePlural)}}`
  })
  const index = format(`${imports.join('\n')}\n\nexport const creatures=[${entries.join(',')}]\n`)
  const module = format(`export default ${JSON.stringify(art)}\n`)
  writeFileSync(join(output, `${id}.js`), module)
  writeFileSync(join(output, 'index.js'), index)
}

// The top half holds the mine. The lower squares hold the tower and its detachable sails.
function landmarks(file) {
  const sheet = decode(readFileSync(file))
  const half = Math.floor(sheet.size / 2)
  function crop(left, top, width, w, h) {
    return magick(
      [
        '-size',
        `${sheet.size}x${sheet.size}`,
        '-depth',
        '8',
        'rgba:-',
        '-crop',
        `${width}x${half}+${left}+${top}`,
        '+repage',
        '-channel',
        'A',
        '-threshold',
        '50%',
        '+channel',
        '-trim',
        '+repage',
        '-resize',
        `${w}x${h}!`,
        '-unsharp',
        '0x0.65+0.9+0.02',
        '-modulate',
        '110,125,100',
        '-channel',
        'A',
        '-threshold',
        '40%',
        '+channel',
        '-depth',
        '8',
        'rgba:-'
      ],
      sheet.pixels
    )
  }
  const { palette, rows } = indexedRows(
    Buffer.concat([
      crop(0, 0, sheet.size, 96, 56),
      crop(0, half, half, 40, 48),
      crop(half, half, half, 40, 40)
    ])
  )
  const art = { palette, mine: rows(96, 56), tower: rows(40, 48), sails: rows(40, 40) }
  writeFileSync(join(output, '../landmarks.js'), format(`export default ${JSON.stringify(art)}`))
}

function main() {
  const {
    positionals: [id, file],
    values
  } = parseArgs({
    allowPositionals: true,
    options: {
      landmarks: { type: 'string' },
      brief: { type: 'boolean' },
      castle: { type: 'boolean' },
      replace: { type: 'boolean' }
    }
  })
  if (values.landmarks) return landmarks(values.landmarks)
  if (!Object.hasOwn(monsters, id) || !/^[A-Z][A-Z0-9_]*$/.test(id))
    throw Error('Choose an existing creature ID from game/data/monsters.json.')
  if (values.brief) return console.log(brief(monsters[id]))
  if (!file) throw Error('Usage: node scripts/creature-art.mjs ID sheet.png [--replace] [--castle]')
  mkdirSync(output, { recursive: true })
  const path = join(output, `${id}.js`)
  if (existsSync(path) && !values.replace)
    throw Error(`${path} exists. Pass --replace to update it.`)
  const art = compile(decode(readFileSync(file)), values.castle ? id : null)
  register(id, art)
  console.log(
    `Registered ${monsters[id].name} with ${Object.keys(art.palette).length} colours in ${path}`
  )
}

try {
  main()
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
