import { prepareCastle, prepareUnits } from '../creator/castle.js'
import { creatures } from './creatures/index.js'
import { applyPlumage, griffinVariants } from './griffin-variant.js'

const byName = new Map()
const byId = new Map()
for (const creature of creatures) {
  for (const key of [creature.id, creature.name, creature.namePlural]) byName.set(key, creature)
  byId.set(creature.id, creature.id.toLowerCase())
}

export function mapSprite(id) {
  return byId.get(id)
}

export function installCreatureStyles(document) {
  if (!document?.head || document.getElementById('castle-units')) return
  prepareCastle(document)
  prepareUnits(document)
  const style = document.createElement('style')
  style.id = 'castle-units'
  style.textContent = creatures
    .map(({ id }) => {
      const unit = mapSprite(id)
      return `[data-sprite="${unit}"],[data-creature-art="${unit}"]{--unit:${unit}}`
    })
    .join('')
  document.head.append(style)
  const custom = griffinVariants.get(document)
  if (custom) {
    document.documentElement.dataset.customGriffin = ''
    applyPlumage(document.documentElement, custom.recipe)
  }
}

export function addCreatureArt(document, frame, name, kind = 'portrait') {
  const custom = griffinVariants.get(document)
  const creature =
    custom && [custom.name, `${custom.name}s`].includes(name)
      ? byName.get('GRIFFIN')
      : byName.get(name)
  if (!creature) return false
  if (kind === 'battle' || kind === 'recruit') prepareUnits(document, creature.id)
  const key = mapSprite(creature.id)
  const art = document.createElement('span')
  art.className = `creature-art creature-art--${kind}`
  art.dataset.creatureArt = key
  art.dataset.motion = creature.motion
  art.setAttribute('aria-hidden', 'true')
  const sprite = document.createElement('span')
  sprite.className = 'creature-art__sprite'
  art.append(sprite)
  frame.classList.add('has-creature-art')
  frame.append(art)
  return true
}

function canAnimate(element) {
  return (
    element?.animate &&
    !element.ownerDocument.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function playPoses(sprite, poses, timing) {
  const frames = poses.map((pose) => ({
    '--pose': String(pose),
    easing: 'steps(1)'
  }))
  sprite.animate(frames, timing)
}

export function animateCreatureMove(stack, duration, foot) {
  const sprite = stack.querySelector('.creature-art__sprite')
  if (!canAnimate(sprite)) return
  if (stack.querySelector('[data-motion="ride"]')) {
    const start = foot === 1 ? 8 : 12
    playPoses(sprite, [start, start + 1, start + 2, start + 3, start === 8 ? 12 : 8], { duration })
    return
  }
  // A ground step takes one hex. Alternate the leading foot across consecutive steps.
  if (stack.querySelector('[data-motion="walk"], [data-motion="shoot"]')) {
    playPoses(sprite, [foot, 2, 4 - foot], { duration })
    sprite.animate(
      [{ transform: 'none' }, { transform: 'translateY(-1px)' }, { transform: 'none' }],
      { duration, easing: 'ease-in-out' }
    )
    return
  }
  const beats = Math.max(1, Math.round(duration / 350))
  playPoses(sprite, [1, 2, 3, 2, 1], { duration: duration / beats, iterations: beats })
}
export function animateCreatureStrikes(stacks, strikes, duration) {
  function react(id, distance, delay) {
    const stack = stacks.get(id)?.stack
    const frame = stack?.querySelector('.has-creature-art')
    if (!canAnimate(frame) || stack.classList.contains('battle-stack--dead')) return
    const striking = distance > 0
    playPoses(frame.querySelector('.creature-art__sprite'), striking ? [0, 4, 4, 0] : [5, 0], {
      duration,
      delay
    })
    const direction = stack.classList.contains('battle-stack--attacker') ? 1 : -1
    const motion = frame.querySelector('.creature-art')?.dataset.motion
    if (motion === 'shoot' && striking) distance = 4
    const lift = motion === 'fly' ? '-9%' : '0'
    frame.animate(
      [
        { translate: '0 0' },
        { translate: striking ? `${-direction * 5}% 0` : '0 0', offset: 0.2 },
        { translate: `${direction * distance}% ${lift}`, offset: 0.45 },
        { translate: '0 0' }
      ],
      { duration, delay }
    )
  }
  strikes.forEach(({ attackerId, defenderId, fireShield, alsoHits = [] }, i) => {
    if (!fireShield) react(attackerId, 32, i * duration)
    react(defenderId, -16, (i + 0.45) * duration)
    for (const hit of alsoHits) react(hit.defenderId, -16, (i + 0.45) * duration)
  })
}
