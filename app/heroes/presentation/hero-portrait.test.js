// @vitest-environment jsdom
import { expect, test } from 'vitest'
import { portraitNames, showHeroPortrait } from './hero-portrait.js'

test('a shared portrait slot returns to the initial when the next hero has no artwork', () => {
  const slot = document.createElement('div')
  showHeroPortrait(slot, portraitNames[0])
  expect(slot.dataset.heroPortrait).toBe('0')

  showHeroPortrait(slot, 'Unknown captain')
  expect(slot.dataset.heroPortrait).toBeUndefined()
  expect(slot.textContent).toBe('U')
})
