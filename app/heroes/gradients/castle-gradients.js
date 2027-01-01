import { cardTiles } from '../presentation/castle-sites.js'
import { unitRule } from './unit-gradients.js'

let wasmPromise = null

async function resource(path) {
  const url = new URL(path, import.meta.url)
  let response = await fetch(url).catch(() => null)
  if (!response || response.status >= 500) response = await fetch(url, { cache: 'reload' })
  if (!response.ok) throw Error(`${path}: HTTP ${response.status}`)
  return response
}

function getWasm() {
  wasmPromise ??= resource('gradient.wasm')
    .then((r) => r.arrayBuffer())
    .then((bytes) => WebAssembly.instantiate(bytes))
    .then((program) => program.instance.exports)
    .catch((error) => {
      wasmPromise = null
      throw error
    })
  return wasmPromise
}

const castlePackCache = new Map()
const MAP_PROPS = new Set([
  'MINE',
  'MILL',
  'SAILS',
  'MAP_LIGHTHOUSE',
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

async function loadPack(name) {
  const response = await resource(`${name}.gradients.gz`)
  const bytes = await new Response(
    response.body.pipeThrough(new DecompressionStream('gzip'))
  ).arrayBuffer()
  const length = new DataView(bytes).getUint32(0, true)
  const entries = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, length)))
  let offset = length + 4
  return entries.map((piece) => {
    const source = new Uint8Array(bytes, offset, piece.length)
    offset += piece.length
    return { piece, source }
  })
}

function loadCastlePack(evictAfter) {
  let cached = castlePackCache.get('castle')
  if (!cached) {
    cached = loadPack('castle').catch((error) => {
      castlePackCache.delete('castle')
      throw error
    })
    castlePackCache.set('castle', cached)
  }
  if (evictAfter) {
    return cached.finally(() => castlePackCache.delete('castle'))
  }
  return cached
}

const castleSelectors = {
  LAND: '.castle-landscape::before,.mage-guild__window.castle-view::before',
  BASTION_CARD: '.castle-backdrop > [data-castle-art="GRIFFIN_BASTION"]',
  VISTA: ':is(.hero-screen__army,.town-panel__slots) .creature-art--portrait::before'
}

const BACKDROPS = new Set(['LAND', 'VISTA', 'COURT'])

function paintBox(vertical, rowHeight = 2) {
  return vertical
    ? `background-position-y:-0.5px;background-size:${rowHeight}px calc(100% + 1px);background-repeat:no-repeat`
    : `background-position-x:-0.5px;background-size:calc(100% + 1px) ${rowHeight}px;background-repeat:no-repeat`
}

function selectorFor(faction, id) {
  if (faction !== 'rampart') return castleSelectors[id] ?? `[data-castle-art="${id}"]`
  if (id === 'HIGHLANDS_CARD') return '.castle-backdrop [data-rampart-art="LAND"]'
  return `[data-rampart-art="${id}"]`
}

function rule(piece, background, target, rowHeight = 2, faction = 'castle') {
  const { id, hit, vertical } = piece
  const [width, height] = piece.drawing ?? [piece.width, piece.height]
  const selector = target ?? selectorFor(faction, id)
  const outline = hit
    ? `--site-outline:polygon(${hit.map(([x, y]) => `${x}px ${y}px`).join(',')});`
    : ''
  const box =
    target || (faction === 'castle' && BACKDROPS.has(id))
      ? paintBox(vertical, rowHeight)
      : 'background-repeat:no-repeat'
  return `${selector}{${outline}--piece-width:${width}px;--piece-height:${height}px;background:${background};${box}}`
}

function landBaseRule(wasm, decoder) {
  const baseLength = wasm.renderLandBase()
  if (!baseLength) return ''
  const base = decoder.decode(new Uint8Array(wasm.memory.buffer, wasm.output(), baseLength))
  return `.castle-landscape,.mage-guild__window.castle-view{background:${base}}[data-castle-tile]{background:${base} 0 calc(-1 * var(--tile-top)) / 100% 468px no-repeat}`
}

function cardTileRules(piece, wasm, decoder) {
  const [width, height] = piece.drawing ?? [piece.width, piece.height]
  const scaleX = width / piece.width
  const scaleY = height / piece.height
  const rules = []
  for (const { id, x, y, w, h } of cardTiles) {
    // Overlap by one town pixel so fractional zoom cannot expose a seam.
    const first = Math.max(0, Math.floor(y * scaleY) - 2)
    const last = Math.ceil((y + h) * scaleY) + 2
    const left = Math.floor(x * scaleX - 2)
    const right = Math.ceil((x + w) * scaleX + 2)
    const selector = `[data-castle-tile="${id}"]`
    const frame = `${selector}{--tile-left:${x}px;--tile-top:${y}px;width:${w + 1}px;height:${h + 1}px}`
    const length = wasm.renderLandTile(first, last, left, right)
    if (!length) {
      rules.push(frame)
      continue
    }
    const bands = decoder.decode(new Uint8Array(wasm.memory.buffer, wasm.output(), length))
    rules.push(frame + rule(piece, bands, `${selector}::before`, 3))
  }
  return rules
}

async function loadMotion(ids) {
  if (ids.length >= 7) {
    const all = await loadPack('motion')
    return all.filter(({ piece }) => ids.includes(piece.id))
  }
  try {
    const packs = await Promise.all(ids.map((id) => loadPack(`motion/${id}`)))
    return packs.flat()
  } catch {
    // A missing individual pack must not freeze the other stacks in the battle.
    const all = await loadPack('motion')
    return all.filter(({ piece }) => ids.includes(piece.id))
  }
}

async function loadPortraits(ids) {
  try {
    const packs = await Promise.all(ids.map((id) => loadPack(`portraits/${id}`)))
    return packs.flat()
  } catch {
    const all = await loadPack('units')
    return all.filter(({ piece }) => piece.pose === 'portrait' && ids.includes(piece.id))
  }
}

async function loadMapUnits() {
  try {
    return await loadPack('map-units')
  } catch {
    const all = await loadPack('units')
    return all.filter(
      ({ piece }) => piece.pose === 'map' || (piece.pose === 'prop' && MAP_PROPS.has(piece.id))
    )
  }
}

async function loadScreenUnits() {
  try {
    return await loadPack('screen-units')
  } catch {
    const all = await loadPack('units')
    return all.filter(({ piece }) => {
      if (piece.pose === 'map' || piece.pose === 'watch' || piece.pose === 'portrait') return false
      return !(piece.pose === 'prop' && MAP_PROPS.has(piece.id))
    })
  }
}

function loadRequestedPack({ name, ids }) {
  if (name === 'castle') return loadCastlePack(false)
  if (name === 'castle-cards') return loadCastlePack(true)
  if (name === 'map-units') return loadMapUnits()
  if (name === 'portraits') return loadPortraits(ids)
  if (name === 'units-screen') return loadScreenUnits()
  if (ids) return loadMotion(ids)
  return loadPack(name)
}

let renderQueue = Promise.resolve()

function renderPiece(wasm, piece, source, season, decoder) {
  new Uint8Array(wasm.memory.buffer, wasm.input(), source.length).set(source)
  const vertical = Boolean(piece.vertical)
  const renderFn = vertical ? wasm.renderVertical : wasm.render
  const width = piece.drawing?.[0] ?? piece.width
  const height = piece.drawing?.[1] ?? piece.height
  const axisLen = vertical ? width : height
  const crossLen = vertical ? height : width
  const length = renderFn(
    source.length,
    axisLen,
    piece.id === 'LAND',
    season,
    piece.drawing ? crossLen : 0,
    BACKDROPS.has(piece.id) ? crossLen : 0
  )
  if (!length) throw Error(`Missing Castle gradients for ${piece.id}`)
  return decoder.decode(new Uint8Array(wasm.memory.buffer, wasm.output(), length))
}

function renderCastleCards(pack, wasm, season, decoder) {
  const land = pack.find(({ piece }) => piece.id === 'LAND')
  if (!land) return []
  renderPiece(wasm, land.piece, land.source, season, decoder)
  return cardTileRules(land.piece, wasm, decoder)
}

function renderPackRules(name, pack, wasm, season, decoder) {
  if (name === 'rampart') {
    return pack.map(({ piece, source }) => {
      // The Highlands terrain is a complete drawing. Castle's LAND uses a separate base colour.
      const drawing = piece.id === 'LAND' ? { ...piece, id: 'HIGHLANDS' } : piece
      return rule(piece, renderPiece(wasm, drawing, source, -1, decoder), undefined, 2, name)
    })
  }
  if (name === 'castle-cards') return renderCastleCards(pack, wasm, season, decoder)
  const rules = []
  for (const { piece, source } of pack) {
    const background = renderPiece(wasm, piece, source, season, decoder)
    if (piece.id === 'LAND') {
      const base = landBaseRule(wasm, decoder)
      if (base) rules.push(base)
    }
    rules.push(name === 'castle' ? rule(piece, background) : unitRule(piece, background))
  }
  return rules
}

async function draw({ name, season = -1, ids }) {
  const [pack, wasm] = await Promise.all([loadRequestedPack({ name, ids }), getWasm()])
  const run = async () => {
    const decoder = new TextDecoder()
    return new Blob(renderPackRules(name, pack, wasm, season, decoder), { type: 'text/css' })
  }
  // Serialize access to the shared WASM input/output buffers across concurrent messages.
  const result = renderQueue.then(run, run)
  renderQueue = result.catch(() => {})
  return result
}

self.onmessage = async ({ data }) => {
  const { requestId } = data
  try {
    const blob = await draw(data)
    self.postMessage(requestId != null ? { requestId, blob } : blob)
  } catch (error) {
    console.error(error)
    self.postMessage(requestId != null ? { requestId, blob: null } : null)
  }
}
