import {
  down,
  fallen,
  folded,
  glide,
  palette,
  portrait,
  recoil,
  standing,
  strike,
  up
} from './griffin-art.js'
import { roost, roostPalette } from './griffin-roost.js'
import { griffinVariants } from './griffin-variant.js'
import { pixelStrip, stripBackground } from './pixel-strip.js'

export const sheets = {
  portrait: [portrait],
  standing: [standing],
  folded: [folded],
  battle: [standing, up, glide, down, strike, recoil, fallen]
}

function installStyle(document, id, selector, background) {
  if (document.getElementById(id)) return
  const style = document.createElement('style')
  style.id = id
  style.textContent = `@layer ui { ${selector} { background: ${stripBackground(document, background())} } }`
  document.head.append(style)
}

function installSheet(document, kind) {
  if (kind === 'recruit' || kind === 'standing') {
    installStyle(
      document,
      'griffin-roost-art',
      '.griffin--recruit::before, .griffin--standing::before',
      () => pixelStrip(roostPalette, 132, roost)
    )
  }

  // Recruitment and combat share the same poses.
  const sheet = kind === 'recruit' ? 'battle' : kind
  const selector =
    sheet === 'battle' ? ':is(.griffin--battle, .griffin--recruit)' : `.griffin--${sheet}`
  installStyle(document, `griffin-${sheet}-art`, `${selector} > .griffin-sprite`, () => {
    const variant = griffinVariants.get(document)
    if (variant) return variant.art[sheet]
    const frames = sheets[sheet].map(({ top, rows }) => '\n'.repeat(top) + rows)
    return pixelStrip(palette, 64, ...frames)
  })
}

export function addGriffin(document, frame, name, kind = 'portrait') {
  const singular = griffinVariants.get(document)?.name ?? 'Griffin'
  if (!['GRIFFIN', singular, `${singular}s`].includes(name)) return false
  installSheet(document, kind)
  const bird = document.createElement('span')
  bird.className = `griffin griffin--${kind}`
  bird.setAttribute('aria-hidden', 'true')
  const sprite = document.createElement('span')
  sprite.className = 'griffin-sprite'
  bird.append(sprite)
  frame.classList.add('has-griffin')
  frame.append(bird)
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
    backgroundPositionX: `${-64 * sheets.battle.indexOf(pose)}px`,
    easing: 'steps(1)'
  }))
  sprite.animate(frames, timing)
}

export function flyGriffin(stack, duration) {
  const sprite = stack.querySelector('.griffin-sprite')
  if (!canAnimate(sprite)) return
  const beats = Math.max(1, Math.round(duration / 350))
  playPoses(sprite, [up, glide, down, glide, up], { duration: duration / beats, iterations: beats })
}
export function animateGriffinStrikes(stacks, strikes = []) {
  function react(id, distance, delay) {
    const stack = stacks.get(id)?.stack
    const frame = stack?.querySelector('.has-griffin')
    if (!canAnimate(frame) || stack.classList.contains('battle-stack--dead')) return
    playPoses(frame.querySelector('.griffin-sprite'), [distance > 0 ? strike : recoil, standing], {
      duration: 180,
      delay
    })
    const direction = stack.classList.contains('battle-stack--attacker') ? 1 : -1
    frame.animate(
      [{ translate: '0 0' }, { translate: `${direction * distance}% -9%` }, { translate: '0 0' }],
      { duration: 200, delay, easing: 'ease-out' }
    )
  }
  strikes.forEach(({ attackerId, defenderId, fireShield, alsoHits = [] }, i) => {
    if (!fireShield) react(attackerId, 32, i * 200)
    react(defenderId, -16, i * 200 + 85)
    for (const hit of alsoHits) react(hit.defenderId, -16, i * 200 + 85)
  })
}
