import { gradientImage } from './gradient-image.js'

const props = {
  MINE: '.entity[data-mine-type="GOLD_MINE"]::before',
  MILL: '.entity[data-sprite="windmill"]::before',
  SAILS: '.entity[data-sprite="windmill"]::after',
  MAP_LIGHTHOUSE: '.entity[data-sprite="lighthouse"]::before',
  LEAN_TO: '.entity[data-bonus-object-type="LEAN_TO"]::before',
  PANDORAS_BOX: '.entity[data-bonus-object-type="PANDORAS_BOX"]::before',
  SWAN_POND: '.entity[data-bonus-object-type="SWAN_POND"]::before',
  FIRE: '.entity[data-bonus-object-type="CAMPFIRE"]::before',
  GRASS_1: '.grass-strip--1',
  GRASS_2: '.grass-strip--2',
  GRASS_3: '.grass-strip--3',
  GRASS_4: '.grass-strip--4',
  GRASS_RIDGE_A: '.grass-ridge--a',
  GRASS_RIDGE_B: '.grass-ridge--b',
  GRASS_RIDGE_C: '.grass-ridge--c',
  GRASS_RIDGE_D: '.grass-ridge--d',
  GRASS_RIDGE_E: '.grass-ridge--e',
  GRASS_RIDGE_F: '.grass-ridge--f',
  GRASS_WEAR: '.grass-wear::before',
  HALL_1: '.hall-icon[data-level="1"]::before',
  HALL_2: '.hall-icon[data-level="2"]::before',
  HALL_3: '.hall-icon[data-level="3"]::before',
  HALL_4: '.hall-icon[data-level="4"]::before',
  FORT_1: '.fort-icon:is([data-level="0"],[data-level="1"])::before',
  FORT_2: '.fort-icon[data-level="2"]::before',
  FORT_3: '.fort-icon[data-level="3"]::before',
  MEADOW:
    ':root [data-faction="RAMPART"]:is(.creature-art--standing,.creature-art--recruit,.creature-art--portrait)::before,:root .fort-card__creature:has([data-faction="RAMPART"])::before',
  COURT:
    ':is(.creature-art--recruit,.creature-art--standing)::before,.fort-card__creature.has-creature-art::before'
}

function mapRule({ pose, stature, id }, style) {
  const unit = `.entity--monster[data-sprite="${id.toLowerCase()}"][data-nearby]`
  if (pose === 'watch') {
    return `:not(.entity-layer) > ${unit}::after{content:"";position:absolute;pointer-events:none;bottom:-5px;left:50%;translate:-50% 0;transform-origin:bottom;width:40px;height:48px;scale:calc(40 * var(--stature,1) / ${stature});opacity:0;${style}}
 @media(prefers-reduced-motion:no-preference){:not(.entity-layer) > ${unit}::before{animation:creature-watch-hide 5.3s steps(1) infinite;animation-delay:var(--watch-delay,0s)}:not(.entity-layer) > ${unit}::after{animation:creature-watch-show 5.3s steps(1) infinite;animation-delay:var(--watch-delay,0s)}}`
  }
  return `${unit}::before{width:40px;height:48px;scale:calc(40 * var(--stature,1) / ${stature});${style}}`
}

const isGrassStrip = (id) => /^GRASS_\d+$/.test(id)

export async function grassRule(piece, background) {
  const { id, width, height } = piece
  const repeats = isGrassStrip(id)
  const image = await gradientImage(background, { width, height, repeats })
  if (!image) return unitRule(piece, background)
  // The position stays a declaration of its own: a var() beside the image would make the browser
  // parse the whole image again for every strip.
  const box = repeats
    ? 'background-repeat:repeat-x;background-position-x:var(--grass-x,0px)'
    : 'background-repeat:no-repeat'
  return `${props[id]}{background:${image};background-size:${width}px ${height}px;${box}}`
}

function unitBox(id, vertical, width) {
  if (isGrassStrip(id))
    return `background-repeat:repeat-x;background-size:${width}px 2px;background-position-x:var(--grass-x,0px)`
  if (id !== 'COURT') return 'background-repeat:no-repeat'
  return vertical
    ? 'background-position-y:-0.5px;background-size:2px calc(100% + 1px);background-repeat:no-repeat'
    : 'background-position-x:-0.5px;background-size:calc(100% + 1px) 2px;background-repeat:no-repeat'
}

export function unitRule(piece, background) {
  const { id, pose, width, ready, vertical, drawing } = piece
  const artWidth = drawing?.[0] ?? width
  const style = `background:${background};${unitBox(id, vertical, width)}`
  if (pose === 'prop') return `${props[id]}{${style}}`
  if (pose === 'map' || pose === 'watch') return mapRule(piece, style)
  const unit = `:root [data-creature-art="${id.toLowerCase()}"]`
  const sprite = ' > .creature-art__sprite'
  if (pose === 'portrait')
    return `${unit}.creature-art--portrait${sprite}:not([data-pose])::before{--art-width:${artWidth};${style}}`
  if (pose === 6)
    return `:root .battle-stack--dead [data-creature-art="${id.toLowerCase()}"]${sprite}:not([data-pose])::before,${unit} [data-pose="6"]::before{${style}}`
  if (pose !== 0) return `${unit} [data-pose="${pose}"]::before{${style}}`
  return `${unit}{--ready-height:${ready};--art-width:${artWidth}}
 ${unit}${sprite}:not([data-pose])::before,${unit} [data-pose="0"]::before{${style}}`
}
