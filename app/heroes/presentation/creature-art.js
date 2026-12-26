import { prepareCastle, prepareUnits } from '../creator/castle.js'
import { creatures } from './creatures/index.js'
import { applyPlumage, griffinVariants } from './griffin-variant.js'
import { launchProjectile } from './projectile.js'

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
  return sprite.animate(frames, timing)
}

const journeys = new WeakMap()

export function stopCreatureMove(stack, resetFacing) {
  const journey = journeys.get(stack)
  if (journey) {
    for (const animation of Object.values(journey)) animation.cancel()
    journeys.delete(stack)
    delete stack.dataset.travelling
  }
  if (resetFacing && stack.dataset.facing) delete stack.dataset.facing
}

function face(stack, dx) {
  const facing = dx > 0 ? 'right' : 'left'
  if (Math.abs(dx) > 0.5 && stack.dataset.facing !== facing) stack.dataset.facing = facing
}

function stride(sprite, motion, duration) {
  if (motion === 'fly') {
    const beats = Math.max(1, Math.round(duration / 360))
    return playPoses(sprite, [1, 2, 3, 2, 1], { duration: duration / beats, iterations: beats })
  }
  const poses = motion === 'ride' ? [8, 9, 10, 11, 12, 13, 14, 15, 8] : [1, 2, 3, 2, 1]
  return playPoses(sprite, poses, { duration: duration * 2, iterations: Infinity })
}

function fly(art, duration, before, after) {
  // The shadow and count stay on the ground. Leave room above the top row.
  const ceiling = art.closest('.battle-screen__field').getBoundingClientRect().top
  const room = (before.top + after.top) / 2 - ceiling - after.height
  const lift = Math.max(0, Math.min(room, after.height * 0.85, duration / 16))
  return art.animate(
    [
      { translate: '0 0', easing: 'ease-out' },
      { translate: `0 -${lift}px`, easing: 'ease-in' },
      { translate: '0 0' }
    ],
    { duration }
  )
}

export function animateCreatureMove(stack, duration, before) {
  if (!duration || !canAnimate(stack)) return
  const journey = journeys.get(stack) ?? {}
  journey.travel?.cancel()
  const after = stack.getBoundingClientRect()
  const dx = after.left - before.left
  face(stack, dx)
  stack.dataset.travelling = ''
  const art = stack.querySelector('.creature-art')
  const motion = art?.dataset.motion
  const flying = motion === 'fly'
  journey.travel = stack.animate(
    [{ translate: `${-dx}px ${before.top - after.top}px` }, { translate: '0 0' }],
    { duration, easing: flying ? 'cubic-bezier(.27,.12,.73,.88)' : 'linear' }
  )
  if (art && !journey.stride) {
    const sprite = art.querySelector('.creature-art__sprite')
    journey.stride = stride(sprite, motion, duration)
    if (flying) journey.lift = fly(art, duration, before, after)
    else
      journey.bounce = sprite.animate(
        [{ transform: 'none' }, { transform: 'translateY(-2px)' }, { transform: 'none' }],
        { duration, easing: 'ease-in-out', iterations: Infinity }
      )
  }
  journeys.set(stack, journey)
}

function strikePose(stack, direction, striking, timing, ranged) {
  const art = stack.querySelector('.creature-art')
  if (!art) return
  const sprite = art.querySelector('.creature-art__sprite')
  playPoses(sprite, striking ? [0, 4, 4, 0] : [5, 0], timing)
  const reach = ranged ? 5 : 26
  const distance = striking ? reach : 14
  const lift = art.dataset.motion === 'fly' && striking ? '-9%' : '0'
  // Move the art inside the frame so packed stacks keep their stagger and shadow.
  art.animate(
    [
      { translate: '0 0' },
      { translate: striking ? `${-direction * 4}% 0` : '0 0', offset: 0.17 },
      { translate: `${direction * distance}% ${lift}`, offset: 0.45 },
      { translate: '0 0' }
    ],
    timing
  )
}

function strikeDirection(stack, dx) {
  return Math.sign(dx) || (stack.classList.contains('battle-stack--attacker') ? 1 : -1)
}

function aimAt(stack, field) {
  const rect = stack.querySelector('.battle-stack__creature').getBoundingClientRect()
  return {
    x: rect.left + rect.width / 2 - field.left,
    y: rect.top + rect.height * 0.56 - field.top
  }
}

export function animateCreatureStrikes(stacks, strikes, options) {
  const { battlefield, stepDelayMs, projectileMs = 0, burstAt } = options
  if (!canAnimate(battlefield)) return
  const field = battlefield.getBoundingClientRect()
  const ranged = projectileMs > 0
  strikes.forEach(({ attackerId, defenderId, fireShield, alsoHits = [], areaShot }, i) => {
    const attacker = stacks.get(attackerId)
    const defender = stacks.get(defenderId)
    if (!attacker || !defender) return
    const from = aimAt(attacker.stack, field)
    const to = areaShot ? burstAt(areaShot.hex) : aimAt(defender.stack, field)
    const dx = to.x - from.x
    const direction = strikeDirection(attacker.stack, dx)
    const delay = i * (stepDelayMs + projectileMs)
    const release = delay + stepDelayMs * 0.45
    if (!fireShield) {
      face(attacker.stack, dx)
      strikePose(attacker.stack, direction, true, { duration: stepDelayMs, delay }, ranged)
      if (ranged)
        launchProjectile(battlefield, attacker.creature, from, to, {
          delay: release,
          duration: projectileMs
        })
      else face(defender.stack, -dx)
    }
    const hit = { duration: stepDelayMs, delay: release + projectileMs }
    strikePose(defender.stack, direction, false, hit, ranged)
    for (const target of alsoHits) {
      const other = stacks.get(target.defenderId)
      if (other) strikePose(other.stack, direction, false, hit, ranged)
    }
  })
}
