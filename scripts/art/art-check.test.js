import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { creatures } from '../../app/heroes/presentation/creatures/index.js'
import { checkArt } from './art-check.mjs'
import { decodePieceToRgba } from './optimize-packs.mjs'
import { encodeStops, readDrawing } from './stops.mjs'
import { bounds } from './units/sheet.mjs'

function brief(id) {
  const root = mkdtempSync(join(tmpdir(), 'workshop-'))
  try {
    execFileSync(process.execPath, ['scripts/art.mjs', 'init', id, root])
    return readFileSync(join(root, `${id}.md`), 'utf8')
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

test('the brief asks for missing full figure and portrait references for the chosen variant', () => {
  const text = brief('GREEN_DRAGON')
  expect(text).toContain('Green Dragon full figure')
  expect(text).toContain('Green Dragon army portrait')
  expect(text).toContain('Ask the user')
})

test('a building brief asks for a panorama and the isolated upgrade', () => {
  const text = brief('UPG_MONASTERY')
  expect(text).toContain('Castle town panorama')
  expect(text).toContain('UPG_MONASTERY isolated')
})

test('a campfire draft opens a gallery and game preview without ImageMagick', () => {
  const root = mkdtempSync(join(tmpdir(), 'workshop-'))
  let preview
  try {
    execFileSync(process.execPath, ['scripts/art.mjs', 'init', 'FIRE', root])
    const result = spawnSync(
      process.execPath,
      ['scripts/art.mjs', 'preview', 'FIRE', join(root, 'FIRE.json')],
      { encoding: 'utf8', env: { ...process.env, PATH: '' } }
    )
    preview = result.stdout.match(/dist\/art-[a-zA-Z0-9]+(?=\/)/)?.[0]
    expect(result.status, result.stderr).toBe(0)
    expect(preview).toBeDefined()
    expect(existsSync(join(preview, 'app/heroes/gradients/art.html'))).toBe(true)
    expect(existsSync(join(preview, 'index.html'))).toBe(true)
    expect(existsSync(join(preview, 'app/heroes/gradients/units.gradients.gz'))).toBe(true)
  } finally {
    if (preview) rmSync(preview, { recursive: true, force: true })
    rmSync(root, { recursive: true, force: true })
  }
})

function sheet() {
  const size = 60
  const pixels = Buffer.alloc(size * size * 4)
  for (const x of [3, 24, 44])
    for (const y of [2, 25, 45]) {
      const width = x === 3 ? 19 : 12
      const height = y === 2 ? 20 : 12
      for (let row = y; row < y + height; row++)
        pixels.fill(255, 4 * (row * size + x), 4 * (row * size + x + width))
    }
  return { size, pixels }
}

test('uneven gutters preserve an extended wing and exclude the adjacent pose', () => {
  const source = sheet()
  expect(bounds(source, 0)).toEqual({ left: 3, top: 2, width: 19, height: 20 })
  expect(bounds(source, 1)).toEqual({ left: 24, top: 2, width: 12, height: 20 })
  expect(bounds(source, 3)).toEqual({ left: 3, top: 25, width: 19, height: 12 })
})

test('two joined poses cannot be cut through a limb', () => {
  const source = sheet()
  source.pixels.fill(255, (60 * 10 + 22) * 4, (60 * 10 + 24) * 4)
  expect(() => bounds(source, 0)).toThrow(/gutter/)
})

test('a repeated wing beat fails even if the labels and both packs agree', () => {
  const moves = readDrawing('motion')
  const id = 'ARCHANGEL'
  const frames = moves.filter((p) => p.id === id)
  frames[1].bytes = frames[0].bytes
  const changed = new Map([
    ['motion', moves],
    [`motion/${id}`, frames]
  ])
  expect(() => checkArt(creatures, changed)).toThrow(/ARCHANGEL.*identical/)
})

test('the brief shows how to preserve fine edges and the authored palette', () => {
  expect(brief('CAPITOL')).toContain('preview CAPITOL CAPITOL.png --detailed')
  expect(brief('ARCHANGEL')).toContain('preview ARCHANGEL ARCHANGEL.png --detailed')
})

test('the brief includes each end of a flight stroke for flyers', () => {
  expect(brief('GREEN_DRAGON')).toContain('wing root at raised, pass and down')
  expect(brief('PIKEMAN')).not.toContain('wing root at raised, pass and down')
})

test('a taller sheet keeps the bottom row in the same column', () => {
  const { size, pixels } = sheet()
  const bottom = pixels.subarray(40 * size * 4)
  const tall = {
    size,
    height: 70,
    pixels: Buffer.concat([pixels.subarray(0, 40 * size * 4), Buffer.alloc(10 * size * 4), bottom])
  }
  expect(bounds(tall, 8)).toEqual({ left: 44, top: 55, width: 12, height: 12 })
})

test('a cropped tip at the outer edge needs more transparent margin', () => {
  const source = sheet()
  source.pixels.fill(255, 60 * 4 * 10, (60 * 10 + 3) * 4)
  expect(() => bounds(source, 0)).toThrow(/edge of cell 1/)
})

test('the renderer softens an isolated sky stripe while keeping the skyline sharp', () => {
  const wasm = new WebAssembly.Instance(
    new WebAssembly.Module(readFileSync('app/heroes/gradients/gradient.wasm'))
  ).exports
  const rows = [160, 160, 160, 184, 160, 160, 160, 30, 30, 30]
  const pixels = Buffer.from(rows.flatMap((red) => [red, 170, 220, 255, red, 170, 220, 255]))
  const bytes = encodeStops(pixels, 2, rows.length, () => 0)
  new Uint8Array(wasm.memory.buffer, wasm.input(), bytes.length).set(bytes)
  const size = wasm.render(bytes.length, rows.length, false, -1, 0, 2)
  const css = new TextDecoder().decode(new Uint8Array(wasm.memory.buffer, wasm.output(), size))
  const reds = Array.from(css.matchAll(/90deg,#(..)/g), (match) =>
    Number.parseInt(match[1], 16)
  ).reverse()

  expect(reds[3]).toBeLessThan(172)
  expect(reds[6]).toBeGreaterThan(150)
  expect(reds[7]).toBeLessThan(40)
})

test('each Hall and Fort level has a distinct shortcut', () => {
  const icons = readDrawing('units').filter(({ id }) => /^(HALL|FORT)_/.test(id))
  expect(icons).toHaveLength(7)
  expect(new Set(icons.map(({ bytes }) => bytes.toString('base64'))).size).toBe(7)
})

test('Rampart portraits have no pale fringe against transparent pixels', () => {
  const units = readDrawing('units')
  for (const { id, faction } of creatures) {
    if (faction !== 'RAMPART') continue
    const portrait = units.find((p) => p.id === id && p.pose === 'portrait')
    const { w, h, rgba } = decodePieceToRgba(portrait, portrait.bytes)
    const neighbours = [-w, -1, 1, w]
    let palePixels = 0
    for (let i = 0; i < w * h; i++) {
      const offset = 4 * i
      if (!rgba[offset + 3] || Math.min(rgba[offset], rgba[offset + 1], rgba[offset + 2]) <= 150)
        continue
      if (neighbours.some((d) => !rgba[4 * (i + d) + 3])) palePixels++
    }
    expect(palePixels, id).toBe(0)
  }
})
