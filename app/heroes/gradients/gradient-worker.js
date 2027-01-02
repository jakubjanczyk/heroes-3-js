import { heroPortraitRule } from './hero-portraits.js'
import { renderPiece } from './renderer.js'
import { townRules } from './town-gradients.js'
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

const packCache = new Map()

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

function unpack(name) {
  let cached = packCache.get(name)
  if (!cached) {
    cached = loadPack(name).catch((error) => {
      packCache.delete(name)
      throw error
    })
    packCache.set(name, cached)
  }
  return cached
}

async function motion(ids) {
  if (ids.length >= 7) {
    const all = await unpack('motion')
    return all.filter(({ piece }) => ids.includes(piece.id))
  }
  try {
    const packs = await Promise.all(ids.map((id) => unpack(`motion/${id}`)))
    return packs.flat()
  } catch {
    // A missing individual pack must not freeze the other stacks in the battle.
    const all = await unpack('motion')
    return all.filter(({ piece }) => ids.includes(piece.id))
  }
}

let renderQueue = Promise.resolve()

function renderPackRules(name, pack, context) {
  switch (name) {
    case 'hero-portraits':
      return pack.map(({ piece, source }) =>
        heroPortraitRule(piece, renderPiece(context, piece, source))
      )
    case 'motion':
    case 'units':
      return pack.map(({ piece, source }) =>
        unitRule(piece, renderPiece(context, piece, source, { backdrop: piece.id === 'COURT' }))
      )
    case 'castle':
    case 'castle-cards':
    case 'rampart':
      return townRules(name, pack, context)
    default:
      throw Error(`Unknown gradient pack: ${name}`)
  }
}

async function draw({ name, season = -1, ids }) {
  const packName = name === 'castle-cards' ? 'castle' : name
  const [pack, wasm] = await Promise.all([ids ? motion(ids) : unpack(packName), getWasm()])
  const run = async () => {
    const decoder = new TextDecoder()
    return new Blob(renderPackRules(name, pack, { wasm, season, decoder }), { type: 'text/css' })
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
