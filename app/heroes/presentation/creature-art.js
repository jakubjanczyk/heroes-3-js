import { prepareMapUnits, preparePortrait, prepareUnits } from '../gradients/castle.js'
import { creatures } from './creatures/index.js'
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
  if (!document?.head) return
  prepareMapUnits(document)
}

const RECRUIT_STRIPS = {
  fly: [0, 5, 1, 2, 3, 4],
  pikeman: [0, 1, 2, 3, 4],
  walk: [0, 7, 1, 2, 3, 4],
  shoot: [0, 7, 4],
  ride: [0, 7, 8, 9, 10, 11, 12, 13, 14, 15, 4]
}

function buildStrip(document, poses) {
  const strip = document.createElement('span')
  strip.className = 'creature-art__strip'
  for (const pose of poses) {
    const frame = document.createElement('span')
    frame.className = 'creature-art__frame'
    frame.dataset.pose = String(pose)
    strip.append(frame)
  }
  return strip
}

export function addCreatureArt(document, frame, name, kind = 'portrait') {
  const creature = byName.get(name)
  if (!creature) return false
  if (kind === 'portrait' || kind === 'folded') preparePortrait(document, creature.id)
  else if (kind === 'standing') prepareUnits(document)
  else if (kind === 'battle' || kind === 'recruit') prepareUnits(document, creature.id)
  const key = mapSprite(creature.id)
  const art = document.createElement('span')
  art.className = `creature-art creature-art--${kind}`
  art.dataset.creatureArt = key
  art.dataset.motion = creature.motion
  if (creature.faction) art.dataset.faction = creature.faction
  art.setAttribute('aria-hidden', 'true')
  const sprite = document.createElement('span')
  sprite.className = 'creature-art__sprite'
  if (kind === 'recruit') {
    const poses = RECRUIT_STRIPS[key === 'pikeman' ? 'pikeman' : creature.motion]
    sprite.dataset.strip = ''
    sprite.append(buildStrip(document, poses))
  }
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

const activeStripAnims = new WeakMap()

function ensureStripPoses(sprite, poses) {
  let strip = sprite.querySelector('.creature-art__strip')
  const indexByPose = new Map()
  if (strip) {
    let idx = 0
    for (const child of strip.children) {
      indexByPose.set(Number(child.dataset.pose), idx)
      idx += 1
    }
  } else {
    strip = sprite.ownerDocument.createElement('span')
    strip.className = 'creature-art__strip'
    sprite.append(strip)
  }
  for (const pose of [0, ...poses]) {
    if (indexByPose.has(pose)) continue
    const frame = sprite.ownerDocument.createElement('span')
    frame.className = 'creature-art__frame'
    frame.dataset.pose = String(pose)
    strip.append(frame)
    indexByPose.set(pose, indexByPose.size)
  }
  return { strip, indexByPose }
}

function playPoses(sprite, poses, timing) {
  const { strip, indexByPose } = ensureStripPoses(sprite, poses)
  sprite.dataset.strip = ''
  const frames = poses.map((pose) => ({
    transform: `translateX(${-indexByPose.get(pose) * 64}px)`,
    easing: 'steps(1)'
  }))
  const animation = strip.animate(frames, timing)
  activeStripAnims.set(sprite, animation)
  const release = () => {
    if (activeStripAnims.get(sprite) === animation) {
      activeStripAnims.delete(sprite)
      delete sprite.dataset.strip
    }
  }
  animation.addEventListener?.('finish', release)
  animation.addEventListener?.('cancel', release)
  return animation
}

const journeys = new WeakMap()

export function stopCreatureMove(stack, resetFacing) {
  const journey = journeys.get(stack)
  if (journey) {
    if (journey.targetHex && stack.parentElement !== journey.targetHex) {
      journey.targetHex.append(stack)
    }
    for (const animation of [journey.travel, journey.stride, journey.bounce]) animation?.cancel()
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

export function animateCreatureMove(stack, duration, targetHex) {
  if (!duration || !canAnimate(stack)) return false
  const homeHex = stack.parentElement
  if (!homeHex || !targetHex) return false
  const homeRect = homeHex.getBoundingClientRect()
  const targetRect = targetHex.getBoundingClientRect()
  const journey = journeys.get(stack) ?? { x: 0, y: 0 }
  const toX = targetRect.left - homeRect.left
  const toY = targetRect.top - homeRect.top
  const dx = toX - journey.x
  journey.travel?.cancel()
  face(stack, dx)
  stack.dataset.travelling = ''
  const art = stack.querySelector('.creature-art')
  const motion = art?.dataset.motion
  const flying = motion === 'fly'
  journey.travel = stack.animate(
    [
      { transform: `translate3d(${journey.x}px, ${journey.y}px, 0)` },
      { transform: `translate3d(${toX}px, ${toY}px, 0)` }
    ],
    { duration, easing: flying ? 'cubic-bezier(.27,.12,.73,.88)' : 'linear', fill: 'forwards' }
  )
  journey.x = toX
  journey.y = toY
  journey.targetHex = targetHex
  if (art && !journey.stride) {
    const sprite = art.querySelector('.creature-art__sprite')
    journey.stride = stride(sprite, motion, duration)
    if (!flying)
      journey.bounce = art.animate(
        [
          { transform: 'translateY(0)' },
          { transform: 'translateY(-2px)' },
          { transform: 'translateY(0)' }
        ],
        { duration, easing: 'ease-in-out', iterations: Infinity }
      )
  }
  journeys.set(stack, journey)
  return true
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
