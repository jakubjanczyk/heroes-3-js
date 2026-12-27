import { griffinRule, unitRule } from './unit-gradients.js'

async function resource(path) {
  const response = await fetch(new URL(path, import.meta.url))
  if (!response.ok) throw Error(path)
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
  BASTION_CARD: '.town-hall__picture > [data-castle-art="GRIFFIN_BASTION"]',
  VISTA:
    '.town-hall__picture:has([data-castle-art])::before,:is(.hero-screen__army,.town-panel__slots) .creature-art--portrait::before'
}

function rule(piece, background) {
  const { id, hit } = piece
  const [width, height] = piece.drawing ?? [piece.width, piece.height]
  const selector = castleSelectors[id] ?? `[data-castle-art="${id}"]`
  const outline = hit
    ? `--site-outline:polygon(${hit.map(([x, y]) => `${x}px ${y}px`).join(',')});`
    : ''
  return `${selector}{${outline}--piece-width:${width}px;--piece-height:${height}px;background:${background};background-size:100% 2px;background-repeat:no-repeat}`
}

function dye(wasm, recipe, pose) {
  const rgb = (color) => Number.parseInt(color.slice(1), 16)
  wasm.plumage(
    rgb(recipe.coat),
    rgb(recipe.wings),
    rgb(recipe.crest),
    recipe.pattern,
    pose === 'portrait' ? -1 : pose
  )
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

async function load(name, ids, studio) {
  const [pack, program] = await Promise.all([
    ids ? motion(ids) : unpack(name),
    resource('gradient.wasm')
      .then((r) => r.arrayBuffer())
      .then((bytes) => WebAssembly.instantiate(bytes))
  ])
  const drawings = studio
    ? pack.filter(({ piece }) => piece.id === 'GRIFFIN' || piece.id === 'COURT')
    : pack
  return [drawings, program]
}

// Studio keeps the same worker while the colour picker is open.
let resources
async function draw({ name, season = -1, recipe, studio, ids }) {
  resources ??= load(name, ids, studio)
  const [pack, program] = await resources
  const wasm = program.instance.exports
  const decoder = new TextDecoder()
  const rules = []
  for (const { piece, source } of pack) {
    const custom = piece.id === 'GRIFFIN' && recipe
    if (custom) dye(wasm, recipe, piece.pose)
    new Uint8Array(wasm.memory.buffer, wasm.input(), source.length).set(source)
    const length = wasm.render(
      source.length,
      piece.drawing?.[1] ?? piece.height,
      piece.id === 'LAND',
      custom ? -2 : season,
      piece.drawing?.[0] ?? 0
    )
    if (!length) throw Error(`Missing Castle gradients for ${piece.id}`)
    const background = decoder.decode(new Uint8Array(wasm.memory.buffer, wasm.output(), length))
    if (custom) rules.push(griffinRule(piece, background, studio))
    else if (name === 'castle') rules.push(rule(piece, background))
    else rules.push(unitRule(piece, background))
  }
  return rules
}

function stylesheet(rules, studio) {
  // Studio edits a live stylesheet. The game can hand the browser a local CSS resource
  // without flattening and copying several megabytes of text across the worker boundary.
  return studio ? rules.join('\n') : new Blob(rules, { type: 'text/css' })
}

self.onmessage = async ({ data }) => {
  try {
    self.postMessage(stylesheet(await draw(data), data.studio))
  } catch (error) {
    console.error(error)
    self.postMessage(null)
  }
}
