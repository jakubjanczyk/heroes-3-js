import { campfire, campfirePalette } from './campfire.js'
import { creatures } from './creatures/index.js'
import { griffinSheet } from './griffin.js'
import { installGriffinStyle } from './griffin-map.js'
import { roost, roostPalette } from './griffin-roost.js'
import { griffinVariants } from './griffin-variant.js'
import landmarks from './landmarks.js'
import { pixelStrip, stripBackground } from './pixel-strip.js'

const byName = new Map()
const byId = new Map([['GRIFFIN', 'griffin']])
for (const creature of creatures) {
  for (const key of [creature.id, creature.name, creature.namePlural]) byName.set(key, creature)
  byId.set(creature.id, creature.id.toLowerCase())
}

export function mapSprite(id) {
  return byId.get(id)
}

function installStyle(document, id, selector, background, properties = '') {
  if (document.getElementById(id)) return
  const style = document.createElement('style')
  style.id = id
  style.textContent = `@layer ui { ${selector} { ${properties} background: ${stripBackground(document, background())} } }`
  document.head.append(style)
}

export function installCreatureStyles(document) {
  if (!document?.head) return
  installGriffinStyle(document)
  installStyle(
    document,
    'campfire-map-art',
    '.entity[data-bonus-object-type="CAMPFIRE"]::before',
    () => pixelStrip(campfirePalette, 28, campfire)
  )
  for (const [part, selector, width] of [
    ['mine', '.entity[data-mine-type="GOLD_MINE"]::before', 96],
    ['tower', '.entity[data-sprite="windmill"]::before', 40],
    ['sails', '.entity[data-sprite="windmill"]::after', 40]
  ]) {
    installStyle(document, `${part}-map-art`, selector, () =>
      pixelStrip(landmarks.palette, width, landmarks[part])
    )
  }
  for (const { id, palette, map } of creatures) {
    const key = mapSprite(id)
    installStyle(
      document,
      `${key}-map-art`,
      `.entity[data-sprite="${key}"][data-nearby]::before`,
      () => pixelStrip(palette, 40, ...map),
      `--map-height: ${map[0].trim().split('\n').length};`
    )
  }
}

function installSheet(document, kind, key, creature) {
  if (kind === 'recruit' || kind === 'standing') {
    installStyle(
      document,
      'creature-courtyard-art',
      ':is(.creature-art--recruit, .creature-art--standing)::before',
      () => pixelStrip(roostPalette, 132, roost)
    )
  }
  // Imported creatures use the first battle pose in the two static full-body views.
  let sheet = kind === 'recruit' ? 'battle' : kind
  if (creature && kind !== 'portrait') sheet = 'battle'
  installStyle(
    document,
    `${key}-${sheet}-art`,
    `[data-creature-art="${key}"]:where([data-sheet="${sheet}"]) > .creature-art__sprite`,
    () => {
      if (!creature) return griffinSheet(document, sheet)
      return pixelStrip(creature.palette, 64, ...creature[sheet])
    }
  )
  return sheet
}

export function addCreatureArt(document, frame, name, kind = 'portrait') {
  const creature = byName.get(name)
  const singular = griffinVariants.get(document)?.name ?? 'Griffin'
  if (!creature && !['GRIFFIN', singular, `${singular}s`].includes(name)) return false
  const key = mapSprite(creature?.id ?? 'GRIFFIN')
  const art = document.createElement('span')
  art.className = `creature-art creature-art--${kind}`
  art.dataset.creatureArt = key
  if (creature && kind !== 'portrait') {
    art.style.setProperty('--ready-height', creature.readyHeight)
  }
  art.dataset.motion = creature?.motion ?? 'fly'
  art.dataset.sheet = installSheet(document, kind, key, creature)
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
    backgroundPositionX: `${-64 * pose}px`,
    easing: 'steps(1)'
  }))
  sprite.animate(frames, timing)
}

export function animateCreatureMove(stack, duration, foot) {
  const sprite = stack.querySelector('.creature-art__sprite')
  if (!canAnimate(sprite)) return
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
