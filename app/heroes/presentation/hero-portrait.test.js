// @vitest-environment jsdom
import { expect, test } from 'vitest'
import { showHeroPortrait } from './hero-portrait.js'

test('a shared slot changes its portrait key and keeps an initial for missing artwork', () => {
  const slot = document.createElement('div')
  showHeroPortrait(slot, 'Lord Haart')
  expect(slot.dataset.heroPortrait).toBe('LORD_HAART')

  showHeroPortrait(slot, 'Unknown captain')
  expect(slot.dataset.heroPortrait).toBe('UNKNOWN_CAPTAIN')
  expect(slot.textContent).toBe('U')
})
