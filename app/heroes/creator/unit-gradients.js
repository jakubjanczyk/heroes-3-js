const props = {
  MINE: '.entity[data-mine-type="GOLD_MINE"]::before',
  MILL: '.entity[data-sprite="windmill"]::before',
  SAILS: '.entity[data-sprite="windmill"]::after',
  FIRE: '.entity[data-bonus-object-type="CAMPFIRE"]::before',
  COURT:
    ':is(.creature-art--recruit,.creature-art--standing)::before,.fort-card__creature.has-creature-art::before,#scene::before'
}

function mapRule({ pose, stature, id }, style) {
  const unit = `.entity--monster[data-sprite="${id.toLowerCase()}"][data-nearby]`
  const selector = `${unit}::before`
  if (pose === 'watch') return `@container style(--pose: 7){${selector}{${style}}}`
  return `${selector}{width:40px;height:48px;scale:calc(40 * var(--stature,1) / ${stature});animation:none;${style}}
 @media(prefers-reduced-motion:no-preference){${unit}{animation:creature-watch 5.3s steps(1) infinite;animation-delay:var(--watch-delay,0s)}}`
}

export function unitRule(piece, background) {
  const { id, pose, width, ready } = piece
  const style = `background:${background};background-size:100% 2px;background-repeat:no-repeat`
  if (pose === 'prop') return `${props[id]}{${style}}`
  if (pose === 'map' || pose === 'watch') return mapRule(piece, style)
  const root = id === 'GRIFFIN' ? ':root:not([data-custom-griffin])' : ':root'
  const unit = `${root} [data-creature-art="${id.toLowerCase()}"]`
  const sprite = ' > .creature-art__sprite'
  const poseSelector = `${unit}${sprite}::before`
  if (pose === 'portrait') return `${unit}.creature-art--portrait${sprite}::before{${style}}`
  if (pose !== 0) return `@container style(--pose: ${pose}){${poseSelector}{${style}}}`
  return `${unit}{--ready-height:${ready}}
 ${unit}${sprite}{background:none}
 ${poseSelector}{content:"";position:absolute;inset:0 auto auto 0;width:${width}px;height:${width}px;transform-origin:0 0;scale:calc(64 / ${width});${style}}`
}

const mapGriffin = ':root[data-custom-griffin] .entity--monster[data-sprite="griffin"][data-nearby]'
export function griffinRule(piece, background, studio) {
  const { pose, width } = piece
  const sprite = studio
    ? '#battle::after'
    : ':root [data-creature-art="griffin"] > .creature-art__sprite::before'
  const portrait = studio
    ? '#portrait::after'
    : ':root [data-creature-art="griffin"].creature-art--portrait > .creature-art__sprite::before'
  const map = studio ? '#map::after' : `${mapGriffin}::before`
  const style = `background:${background};background-size:100% 2px;background-repeat:no-repeat`
  const box = `content:"";position:absolute;width:${width}px;height:${width}px;transform-origin:top left;inset:0 auto auto 0;scale:calc(64 / ${width})`
  if (pose === 'portrait') return `${portrait}{${box};${style}}`
  const targets = pose <= 3 ? `${sprite},${map}` : sprite
  if (pose !== 0) return `@container style(--pose: ${pose}){${targets}{${style}}}`
  const setup = studio
    ? '#battle,#portrait,#map{background:none}#portrait{position:relative}'
    : `:root [data-creature-art="griffin"]{--ready-height:${piece.ready}}:root [data-creature-art="griffin"] > .creature-art__sprite{background:none}
 @media(prefers-reduced-motion:no-preference){${mapGriffin}{animation:griffin-map-wings 5.3s steps(1) infinite;animation-delay:var(--watch-delay,0s)}}`
  return `${setup}
 ${sprite}{${box}}
 ${map}{content:"";position:absolute;width:${width}px;height:${width}px;bottom:-5px;left:50%;translate:-50% 0;transform-origin:50% 100%;scale:calc(36 / ${width});animation:none}
 ${targets}{${style}}`
}
