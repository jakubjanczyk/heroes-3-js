import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { sites, sizes } from '../../app/heroes/presentation/castle-sites.js'
import { layout as highlands } from '../../app/heroes/presentation/rampart-sites.js'
import { townIcons } from '../../art-source/objects/town-icons.mjs'
import { grassSizes } from '../../art-source/terrain/grass.mjs'
import { readDrawing } from './stops.mjs'

export const plots = {
  ...sizes,
  LAND: [0, 0, 1000, 468],
  VISTA: [0, 0, 240, 112],
  BASTION_CARD: [0, 0, 88, 100]
}
export const props = {
  ...Object.fromEntries(Object.keys(townIcons).map((id) => [id, [48, 48]])),
  MINE: [96, 56],
  MILL: [40, 48],
  SAILS: [40, 40],
  MAP_LIGHTHOUSE: [44, 110],
  MAP_SHIPYARD: [74, 61],
  LEAN_TO: [64, 32],
  PANDORAS_BOX: [32, 32],
  SWAN_POND: [64, 32],
  FIRE: [28, 28],
  ...grassSizes,
  COURT: [132, 96]
}

function checkUnit({ id, motion }, read) {
  const base = read('units').filter((p) => p.id === id)
  const moves = read('motion').filter((p) => p.id === id)
  const map = id === 'GRIFFIN' || id === 'ROYAL_GRIFFIN' ? [] : ['map', 'watch']
  const poses = Array.from({ length: motion === 'ride' ? 16 : 8 }, (_, i) => i)
  const expected = [...map, 'portrait', ...poses]
  const parts = [...base, ...moves]
  assert.deepEqual(
    parts.map((p) => p.pose),
    expected,
    `${id} is missing a pose or has a duplicate.`
  )
  for (const piece of parts) {
    const onMap = map.includes(piece.pose)
    assert.equal(piece.width, onMap ? 40 : 112, id)
    assert.equal(piece.height, onMap ? 48 : 112, id)
    if (onMap) assert(piece.stature > 0, `${id} needs a positive map height.`)
    if (piece.pose === 0) assert(piece.ready > 0, `${id} needs a positive ready height.`)
  }
  const cycle = parts.filter((p) => typeof p.pose === 'number' && p.pose >= 1 && p.pose <= 3)
  for (const [i, frame] of cycle.entries()) {
    const repeated = cycle.slice(0, i).find((p) => p.bytes.equals(frame.bytes))
    assert(!repeated, `${id} has identical movement poses ${repeated?.pose} and ${frame.pose}.`)
  }
  if (id !== 'GRIFFIN')
    assert.deepEqual(read(`motion/${id}`), moves, `${id} motion packs disagree.`)
}

function checkCastle(parts) {
  assert.deepEqual(
    parts.map((p) => p.id).sort(),
    Object.keys(plots).sort(),
    'Castle layers disagree with castle-sites.js.'
  )
  for (const { id, width, height, hit } of parts) {
    const [, , w, h] = plots[id]
    assert(width === w && height === h, `${id} should be ${w} × ${h}.`)
    if (sites[id]) assert(hit?.length >= 3, `${id} is missing its clickable outline.`)
  }
}

function checkRampart(parts) {
  assert.deepEqual(
    parts.map((piece) => piece.id).sort(),
    [...highlands.map(([id]) => id), 'HIGHLANDS_CARD'].sort(),
    'Rampart layers disagree with rampart-sites.js.'
  )
  for (const piece of parts) {
    if (piece.id !== 'LAND' && piece.id !== 'HIGHLANDS_CARD')
      assert(piece.hit?.length >= 3, `${piece.id} is missing its outline.`)
  }
  render(
    parts.map((piece) => (piece.id === 'LAND' ? { ...piece, id: 'HIGHLANDS' } : piece)),
    -1
  )
}

function renderPiece(wasm, { id, pose, width, height, drawing, vertical, bytes }, season) {
  assert(bytes.length <= wasm.output() - wasm.input(), `${id} exceeds the renderer input buffer.`)
  new Uint8Array(wasm.memory.buffer, wasm.input(), bytes.length).set(bytes)
  const renderFn = vertical ? wasm.renderVertical : wasm.render
  const w = drawing?.[0] ?? width
  const h = drawing?.[1] ?? height
  const axisLen = vertical ? w : h
  const crossLen = vertical ? h : w
  const length = renderFn(
    bytes.length,
    axisLen,
    id === 'LAND',
    season,
    drawing ? crossLen : 0,
    ['LAND', 'VISTA', 'COURT'].includes(id) ? crossLen : 0
  )
  assert(length > 0, `Failed to draw ${id} ${pose ?? ''} under lighting ${season}.`)
}

function render(parts, season) {
  const module = new WebAssembly.Module(readFileSync('app/heroes/gradients/gradient.wasm'))
  const wasm = new WebAssembly.Instance(module).exports
  for (const piece of parts) renderPiece(wasm, piece, season)
}

export function checkArt(roster, changes = new Map()) {
  const cache = new Map(changes)
  function read(name) {
    if (!cache.has(name)) cache.set(name, readDrawing(name))
    return cache.get(name)
  }
  const ids = new Set(roster.map((c) => c.id))
  assert.equal(ids.size, roster.length, 'Duplicate creature ID.')
  for (const c of roster) checkUnit(c, read)
  const units = read('units')
  for (const [id, [width, height]] of Object.entries(props)) {
    const parts = units.filter((p) => p.id === id)
    assert(
      parts.length === 1 &&
        parts[0].pose === 'prop' &&
        parts[0].width === width &&
        parts[0].height === height,
      `Missing or invalid ${id}.`
    )
  }
  const meadow = units.filter((piece) => piece.id === 'MEADOW')
  assert(
    meadow.length === 1 &&
      meadow[0].pose === 'prop' &&
      meadow[0].width === 132 &&
      meadow[0].height === 96,
    'Missing Rampart meadow.'
  )
  const drawings = units.concat(read('motion'))
  for (const p of drawings)
    assert(
      p.id === 'MEADOW' || ids.has(p.id) || Object.hasOwn(props, p.id),
      `Unexpected drawing ${p.id}.`
    )
  checkCastle(read('castle'))
  checkRampart(read('rampart'))
  const portraits = read('hero-portraits')
  const heroes = JSON.parse(readFileSync('game/data/heroes.json', 'utf8'))
  const portraitIds = new Set()
  for (const piece of portraits) {
    assert(Object.hasOwn(heroes, piece.id), `Unknown hero portrait: ${piece.id}`)
    assert.equal(heroes[piece.id].name.toUpperCase().replaceAll(' ', '_'), piece.id)
    assert(!portraitIds.has(piece.id), `Duplicate hero portrait: ${piece.id}`)
    portraitIds.add(piece.id)
    assert(piece.width === 80 && piece.height === 80, `Invalid portrait for ${piece.id}.`)
  }
  render(portraits, -1)
  render(drawings, -1)
  for (const season of [0, 1, 2]) render(read('castle'), season)
  console.log(
    `Verified ${portraits.length} hero portraits, ${ids.size} creatures, ${Object.keys(props).length + meadow.length} props and ${read('castle').length} Castle layers and ${highlands.length} Rampart layers with the game’s WebAssembly renderer.`
  )
}
