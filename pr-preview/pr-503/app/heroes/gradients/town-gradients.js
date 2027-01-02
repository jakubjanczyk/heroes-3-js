import { cardTiles } from '../presentation/castle-sites.js'
import { renderPiece } from './renderer.js'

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

function renderCastleCards(pack, context) {
  const { wasm, season, decoder } = context
  const land = pack.find(({ piece }) => piece.id === 'LAND')
  if (!land) return []
  renderPiece(context, land.piece, land.source, { season, land: true, backdrop: true })
  return cardTileRules(land.piece, wasm, decoder)
}

export function townRules(name, pack, context) {
  const { wasm, season, decoder } = context
  if (name === 'rampart') {
    return pack.map(({ piece, source }) => {
      return rule(piece, renderPiece(context, piece, source), undefined, 2, name)
    })
  }
  if (name === 'castle-cards') return renderCastleCards(pack, context)
  const rules = []
  for (const { piece, source } of pack) {
    const background = renderPiece(context, piece, source, {
      season,
      land: piece.id === 'LAND',
      backdrop: BACKDROPS.has(piece.id)
    })
    if (piece.id === 'LAND') {
      const base = landBaseRule(wasm, decoder)
      if (base) rules.push(base)
    }
    rules.push(rule(piece, background))
  }
  return rules
}
