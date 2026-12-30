// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest'

import { animateCreatureMove, animateCreatureStrikes, stopCreatureMove } from './creature-art.js'

const originalAnimate = Element.prototype.animate
const originalMatchMedia = window.matchMedia

afterEach(() => {
  Element.prototype.animate = originalAnimate
  window.matchMedia = originalMatchMedia
})

function mockAnimationSupport() {
  window.matchMedia = () => ({ matches: false })
  const calls = []
  Element.prototype.animate = vi.fn(function animate(keyframes, options) {
    calls.push({ element: this, keyframes, options })
    return {
      cancel: vi.fn(),
      addEventListener: vi.fn()
    }
  })
  return calls
}

function createBattleStack(creature, side, left) {
  const hex = document.createElement('div')
  hex.getBoundingClientRect = () => ({ left, top: 0, width: 40, height: 46 })
  const stack = document.createElement('div')
  stack.className = `battle-stack battle-stack--${side}`
  const body = document.createElement('div')
  body.className = 'battle-stack__creature'
  body.getBoundingClientRect = () => ({ left, top: 0, width: 40, height: 46 })
  const art = document.createElement('span')
  art.className = 'creature-art creature-art--battle'
  art.dataset.creatureArt = creature.toLowerCase()
  art.dataset.motion = 'walk'
  const sprite = document.createElement('span')
  sprite.className = 'creature-art__sprite'
  art.append(sprite)
  body.append(art)
  stack.append(body)
  hex.append(stack)
  return { hex, stack, sprite, creature }
}

describe('creature strike animation timing', () => {
  test('ranged hit keeps idle pose 0 at rest during projectile flight before shifting to hit pose 5', () => {
    const calls = mockAnimationSupport()
    const battlefield = document.createElement('div')
    battlefield.getBoundingClientRect = () => ({ left: 0, top: 0, width: 600, height: 400 })
    const attacker = createBattleStack('MARKSMAN', 'attacker', 40)
    const defender = createBattleStack('ROYAL_GRIFFIN', 'defender', 500)
    battlefield.append(attacker.hex, defender.hex)

    const stacks = new Map([
      ['attacker-0', { stack: attacker.stack, creature: attacker.creature }],
      ['defender-0', { stack: defender.stack, creature: defender.creature }]
    ])

    animateCreatureStrikes(stacks, [{ attackerId: 'attacker-0', defenderId: 'defender-0' }], {
      battlefield,
      stepDelayMs: 180,
      projectileMs: 400
    })

    const defenderStrip = defender.sprite.querySelector('.creature-art__strip')
    const stripCall = calls.find(({ element }) => element === defenderStrip)

    expect(defenderStrip.children[0].dataset.pose).toBe('0')
    expect(defenderStrip.children[1].dataset.pose).toBe('5')
    expect(stripCall.options.delay).toBe(180 * 0.45 + 400)
    expect(stripCall.keyframes[0].transform).toBe('translateX(-64px)')
    expect(stripCall.keyframes[1].transform).toBe('translateX(0px)')
  })

  test('walking before being struck keeps idle pose 0 at strip index 0', () => {
    mockAnimationSupport()
    const battlefield = document.createElement('div')
    battlefield.getBoundingClientRect = () => ({ left: 0, top: 0, width: 600, height: 400 })
    const targetHex = document.createElement('div')
    targetHex.getBoundingClientRect = () => ({ left: 200, top: 0, width: 40, height: 46 })
    const mover = createBattleStack('PIKEMAN', 'defender', 280)
    battlefield.append(mover.hex, targetHex)

    animateCreatureMove(mover.stack, 180, targetHex)
    stopCreatureMove(mover.stack, false)

    const strip = mover.sprite.querySelector('.creature-art__strip')

    expect(strip.children[0].dataset.pose).toBe('0')
  })
})
