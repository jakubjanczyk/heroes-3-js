import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { creatures } from '../../../app/heroes/presentation/creatures/index.js'
import { courtyard, courtyardPalette } from '../../../art-source/castle/courtyard.mjs'
import { campfire, campfirePalette } from '../../../art-source/objects/campfire.mjs'
import landmarks from '../../../art-source/objects/landmarks.mjs'
import { lighthouse, lighthousePalette } from '../../../art-source/objects/lighthouse.mjs'
import { boxPalette, pandorasBox } from '../../../art-source/objects/pandoras-box.mjs'
import { shipyard, shipyardPalette } from '../../../art-source/objects/shipyard.mjs'
import { palette as iconPalette, townIcons } from '../../../art-source/objects/town-icons.mjs'
import {
  leanTo,
  swanPond,
  palette as waysidePalette
} from '../../../art-source/objects/wayside.mjs'
import {
  grassArt,
  palette as grassPalette,
  grassSizes
} from '../../../art-source/terrain/grass.mjs'
import { meadow } from '../../rampart/meadow.mjs'
import { encodeStops, readDrawing, writeDrawing } from '../stops.mjs'
import { shadeCastle } from './colours.mjs'
import { gallop, passingStep } from './movement.mjs'
import { bounds, decode, frames, grid } from './sheet.mjs'

export const labels = [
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
const order = [1, 3, 4, 5, 6, 7, 8, 2]
const size = 112

// Resizing can carry the pale matte into opaque pixels. Shade the inside
// of the silhouette at the final resolution, keeping thin weapons intact.
function shadeEdge(pixels, width = size) {
  const neighbours = [-width - 1, -width, -width + 1, -1, 1, width - 1, width, width + 1]
  const edge = new Set()
  for (let i = 0; i < pixels.length / 4; i++) {
    if (pixels[4 * i + 3] && neighbours.some((d) => !pixels[4 * (i + d) + 3])) edge.add(i)
  }
  for (let i = 0; i < pixels.length / 4; i++) {
    const start = 4 * i
    if (!pixels[start + 3]) continue
    const limit = edge.has(i) ? 92 : 165
    if (!edge.has(i) && !neighbours.some((d) => edge.has(i + d))) continue
    capBrightness(pixels, start, limit)
  }
}

function capBrightness(pixels, start, limit) {
  const peak = Math.max(pixels[start], pixels[start + 1], pixels[start + 2])
  if (peak <= limit) return
  for (let j = start; j < start + 3; j++) pixels[j] = Math.round((pixels[j] * limit) / peak)
}

export function drawing(id, pose, pixels, width = size, height = size) {
  const bytes = encodeStops(pixels, width, height, () => (pose === 'portrait' ? 10 : 15))
  return { id, pose, width, height, bytes }
}

function prop(id, art, width, height, palette) {
  const pixels = Buffer.alloc(width * height * 4)
  for (const [y, row] of art.split('\n').slice(0, height).entries()) {
    for (const [x, key] of Array.from(row).slice(0, width).entries()) {
      const hex = palette[key]
      if (hex)
        pixels.writeUInt32BE(Number.parseInt(`${hex.slice(0, 6)}ff`, 16), 4 * (width * y + x))
    }
  }
  return drawing(id, 'prop', pixels, width, height)
}

function shortcutDrawings() {
  return Object.entries(townIcons).map(([id, art]) => prop(id, art, 48, 48, iconPalette))
}

function shade(id, buf, width, pose) {
  const shaded = Buffer.from(buf)
  shadeCastle(id, shaded, width, pose)
  const mix = id === 'GRIFFIN' ? 0.55 : 0.86
  for (let i = 0; i < buf.length; i++) {
    if (i % 4 === 3) continue
    shaded[i] = Math.min(255, Math.round((shaded[i] * mix + buf[i] * (1 - mix)) * 1.065))
  }
  return shaded
}
function heightOf(pixels, width) {
  let top = 0,
    bottom = pixels.length / 4 - 1
  while (top < bottom && !pixels[4 * top + 3]) top++
  while (bottom > top && !pixels[4 * bottom + 3]) bottom--
  return Math.floor(bottom / width) - Math.floor(top / width) + 1
}
function onMap(sheet, bodies, id) {
  if (id === 'GRIFFIN' || id === 'ROYAL_GRIFFIN') return []
  const map = frames(sheet, bodies.slice(0, 2), 40, 48, 4)
  if (id === 'GOLD_DRAGON') for (const frame of map) shadeEdge(frame, 40)
  const stature = heightOf(map[0], 40)
  return map.map((buf, i) => ({
    ...drawing(
      id,
      i ? 'watch' : 'map',
      sheet.preserveColors ? buf : shade(id, buf, 40, 'map'),
      40,
      48
    ),
    stature
  }))
}

export function unit(sheet, { id, motion }, core, moves) {
  const lines = grid(sheet)
  const [bust, ...bodies] = Array.from({ length: 9 }, (_, i) => bounds(sheet, i, lines))
  const poses = [...frames(sheet, [bust], size, size, 2), ...frames(sheet, bodies, size, size, 4)]
  const art = sheet.preserveColors ? poses : poses.map((buf, i) => shade(id, buf, size, labels[i]))
  if (id === 'GOLD_DRAGON') {
    for (const frame of art) shadeEdge(frame)
  } else if (sheet.preserveColors) shadeEdge(art[0])
  const ready = (heightOf(art[1], size) * 64) / size
  core.push(...onMap(sheet, bodies, id), drawing(id, 'portrait', art[0]), {
    ...drawing(id, 0, art[1]),
    ready
  })
  // The sheet's kneeling cast would interrupt a walking step.
  if (id === 'MONK' || id === 'ZEALOT') art[4] = passingStep(art[2])
  const actions = id === 'GRIFFIN' ? core : moves
  for (let i = 1; i < order.length; i++) actions.push(drawing(id, i, art[order[i]]))
  if (motion === 'ride') {
    for (let i = 0; i < 8; i++) moves.push(drawing(id, 8 + i, gallop(art[4], id === 'CHAMPION', i)))
  }
}

function compile(directory, selected) {
  const matches = (creature) =>
    !selected || creature.id === selected || creature.faction === selected
  if (!directory)
    throw Error('Pass the directory of creature sheets and optionally a unit ID or faction.')
  if (!creatures.some(matches)) throw Error(`Unknown creature: ${selected}`)
  const previous = selected ? [readDrawing('units'), readDrawing('motion')] : null
  const core = previous
    ? previous[0].filter((piece) => piece.pose === 'prop' && piece.id !== 'MEADOW')
    : [
        prop('MINE', landmarks.mine, 96, 56, landmarks.palette),
        prop('MILL', landmarks.tower, 40, 48, landmarks.palette),
        prop('SAILS', landmarks.sails, 40, 40, landmarks.palette),
        prop('MAP_LIGHTHOUSE', lighthouse, 44, 110, lighthousePalette),
        prop('MAP_SHIPYARD', shipyard, 74, 61, shipyardPalette),
        prop('LEAN_TO', leanTo, 64, 32, waysidePalette),
        prop('PANDORAS_BOX', pandorasBox, 32, 32, boxPalette),
        prop('SWAN_POND', swanPond, 64, 32, waysidePalette),
        prop('FIRE', campfire, 28, 28, campfirePalette),
        ...Object.entries(grassArt).map(([id, art]) =>
          prop(id, art, ...grassSizes[id], grassPalette)
        ),
        prop('COURT', courtyard, 132, 96, courtyardPalette),
        ...shortcutDrawings()
      ]
  core.push(meadow())
  const moves = []
  for (const creature of creatures) {
    if (matches(creature)) {
      const sheet = decode(readFileSync(join(directory, `${creature.id}.png`)))
      sheet.preserveColors = creature.faction === 'RAMPART'
      unit(sheet, creature, core, moves)
    } else {
      core.push(...previous[0].filter((piece) => piece.id === creature.id))
      moves.push(...previous[1].filter((piece) => piece.id === creature.id))
    }
  }
  saveUnits(core, moves, creatures.filter(matches))
}

const MAP_PROPS = new Set([
  'MINE',
  'MILL',
  'SAILS',
  'MAP_LIGHTHOUSE',
  'MAP_SHIPYARD',
  'LEAN_TO',
  'PANDORAS_BOX',
  'SWAN_POND',
  'FIRE',
  'GRASS_1',
  'GRASS_2',
  'GRASS_3',
  'GRASS_4',
  'GRASS_RIDGE_A',
  'GRASS_RIDGE_B',
  'GRASS_RIDGE_C',
  'GRASS_RIDGE_D',
  'GRASS_RIDGE_E',
  'GRASS_RIDGE_F',
  'GRASS_WEAR',
  'MEADOW'
])

export function isMapUnitPiece(piece) {
  return piece.pose === 'map' || (piece.pose === 'prop' && MAP_PROPS.has(piece.id))
}

function saveUnits(core, moves, selected) {
  writeDrawing('units', core)
  writeDrawing('motion', moves)
  writeDrawing('map-units', core.filter(isMapUnitPiece))
  writeDrawing(
    'screen-units',
    core.filter(
      (piece) => !isMapUnitPiece(piece) && piece.pose !== 'watch' && piece.pose !== 'portrait'
    )
  )
  mkdirSync('app/heroes/gradients/motion', { recursive: true })
  mkdirSync('app/heroes/gradients/portraits', { recursive: true })
  for (const { id } of selected) {
    const frames = moves.filter((piece) => piece.id === id)
    if (frames.length) writeDrawing(`motion/${id}`, frames)
    const portrait = core.filter((piece) => piece.id === id && piece.pose === 'portrait')
    if (portrait.length) writeDrawing(`portraits/${id}`, portrait)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  compile(process.argv[2], process.argv[3])
