import { cardTiles } from '../presentation/castle-sites.js'
import { unitRule } from './unit-gradients.js'

async function resource(path) {
  const url = new URL(path, import.meta.url)
  let response = await fetch(url).catch(() => null)
  if (!response || response.status >= 500) response = await fetch(url, { cache: 'reload' })
  if (!response.ok) throw Error(`${path}: HTTP ${response.status}`)
  return response
}

async function unpack(name) {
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

const castleSelectors = {
  LAND: '.castle-landscape::before,.mage-guild__window.castle-view::before',
  BASTION_CARD: '.castle-backdrop > [data-castle-art="GRIFFIN_BASTION"]',
  VISTA: ':is(.hero-screen__army,.town-panel__slots) .creature-art--portrait::before'
}

function rule(piece, background, target) {
  const { id, hit } = piece
  const [width, height] = piece.drawing ?? [piece.width, piece.height]
  const selector = target ?? castleSelectors[id] ?? `[data-castle-art="${id}"]`
  const outline = hit
    ? `--site-outline:polygon(${hit.map(([x, y]) => `${x}px ${y}px`).join(',')});`
    : ''
  return `${selector}{${outline}--piece-width:${width}px;--piece-height:${height}px;background:${background};background-size:100% 2px;background-repeat:no-repeat}`
}

// Keep the gradient's original coordinates. The stops on either side of the
// crop must have explicit positions, so interpolation stays identical.
function cropRow(row) {
  const anchors = Array.from(row.matchAll(/#[0-9a-f]{6} (\d+)\.5px/g), (stop) => ({
    x: Number(stop[1]),
    start: stop.index,
    end: stop.index + stop[0].length
  }))
  const suffix = row.slice(row.indexOf(')'))
  return (left, right) => {
    const start = anchors.findLast((stop) => stop.x <= left)
    const end = anchors.find((stop) => stop.x >= right)
    return `linear-gradient(90deg,${row.slice(start?.start ?? row.indexOf('#'), end?.end ?? row.indexOf(')'))}${suffix}`
  }
}

function cardRules(piece, background) {
  const [width, height] = piece.drawing ?? [piece.width, piece.height]
  const rows = background
    .split(/,(?=linear-gradient)/)
    .reverse()
    .map(cropRow)
  const scaleX = width / piece.width
  const scaleY = height / piece.height
  return cardTiles.map(({ id, x, y, w, h }) => {
    // Overlap by one town pixel so fractional zoom cannot expose a seam.
    const first = Math.max(0, Math.floor(y * scaleY) - 2)
    const last = Math.ceil((y + h) * scaleY) + 2
    const bands = rows
      .slice(first, last)
      .reverse()
      .map((row) => row(x * scaleX - 2, (x + w) * scaleX + 2))
    const selector = `[data-castle-tile="${id}"]`
    const frame = `${selector}{--tile-left:${x}px;--tile-top:${y}px;width:${w + 1}px;height:${h + 1}px}`
    return frame + rule(piece, bands.join(','), `${selector}::before`)
  })
}

async function motion(ids) {
  try {
    const packs = await Promise.all(ids.map((id) => unpack(`motion/${id}`)))
    return packs.flat()
  } catch {
    // A missing individual pack must not freeze the other stacks in the battle.
    const all = await unpack('motion')
    return all.filter(({ piece }) => ids.includes(piece.id))
  }
}

async function draw({ name, season = -1, ids }) {
  const [pack, program] = await Promise.all([
    ids ? motion(ids) : unpack(name),
    resource('gradient.wasm')
      .then((r) => r.arrayBuffer())
      .then((bytes) => WebAssembly.instantiate(bytes))
  ])
  const wasm = program.instance.exports
  const decoder = new TextDecoder()
  const rules = []
  for (const { piece, source } of pack) {
    new Uint8Array(wasm.memory.buffer, wasm.input(), source.length).set(source)
    const length = wasm.render(
      source.length,
      piece.drawing?.[1] ?? piece.height,
      piece.id === 'LAND',
      season,
      piece.drawing?.[0] ?? 0,
      ['LAND', 'VISTA', 'COURT'].includes(piece.id) ? (piece.drawing?.[0] ?? piece.width) : 0
    )
    if (!length) throw Error(`Missing Castle gradients for ${piece.id}`)
    const background = decoder.decode(new Uint8Array(wasm.memory.buffer, wasm.output(), length))
    if (piece.id === 'LAND') rules.push(...cardRules(piece, background))
    if (name === 'castle') rules.push(rule(piece, background))
    else rules.push(unitRule(piece, background))
  }
  return new Blob(rules, { type: 'text/css' })
}

self.onmessage = async ({ data }) => {
  try {
    self.postMessage(await draw(data))
  } catch (error) {
    console.error(error)
    self.postMessage(null)
  }
}
