const props = {
  MINE: '.entity[data-mine-type="GOLD_MINE"]::before',
  MILL: '.entity[data-sprite="windmill"]::before',
  SAILS: '.entity[data-sprite="windmill"]::after',
  FIRE: '.entity[data-bonus-object-type="CAMPFIRE"]::before',
  HALL_1: '.hall-icon[data-level="1"]::before',
  HALL_2: '.hall-icon[data-level="2"]::before',
  HALL_3: '.hall-icon[data-level="3"]::before',
  HALL_4: '.hall-icon[data-level="4"]::before',
  FORT_1: '.fort-icon:is([data-level="0"],[data-level="1"])::before',
  FORT_2: '.fort-icon[data-level="2"]::before',
  FORT_3: '.fort-icon[data-level="3"]::before',
  COURT:
    ':is(.creature-art--recruit,.creature-art--standing)::before,.fort-card__creature.has-creature-art::before'
}

function mapRule({ pose, stature, id }, style) {
  const unit = `.entity--monster[data-sprite="${id.toLowerCase()}"][data-nearby]`
  const selector = `${unit}::before`
  if (pose === 'watch') return `@container style(--pose: 7){${selector}{${style}}}`
  return `${selector}{width:40px;height:48px;scale:calc(40 * var(--stature,1) / ${stature});${style}}
 @media(prefers-reduced-motion:no-preference){:not(.entity-layer) > ${unit}{animation:creature-watch 5.3s steps(1) infinite;animation-delay:var(--watch-delay,0s)}}`
}

export function unitRule(piece, background) {
  const { id, pose, width, ready } = piece
  const style = `background:${background};background-size:100% 2px;background-repeat:no-repeat`
  if (pose === 'prop') return `${props[id]}{${style}}`
  if (pose === 'map' || pose === 'watch') return mapRule(piece, style)
  const unit = `:root [data-creature-art="${id.toLowerCase()}"]`
  const sprite = ' > .creature-art__sprite'
  const poseSelector = `${unit}${sprite}::before`
  if (pose === 'portrait') return `${unit}.creature-art--portrait${sprite}::before{${style}}`
  if (pose !== 0) return `@container style(--pose: ${pose}){${poseSelector}{${style}}}`
  return `${unit}{--ready-height:${ready}}
 ${poseSelector}{content:"";position:absolute;inset:0 auto auto 0;width:${width}px;height:${width}px;transform-origin:0 0;scale:calc(64 / ${width});${style}}`
}
