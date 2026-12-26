import { expect, test } from 'vitest'
import { parseRecipe, saveName } from './recipe.js'

const frost = {
  version: 1,
  prefix: 'Frost',
  coat: '#5487bb',
  wings: '#456adf',
  crest: '#edf5ff',
  pattern: 2,
  health: 36,
  attack: 10,
  defense: 9
}
test('a shared design restores the same recipe', () => {
  expect(parseRecipe(JSON.stringify(frost))).toEqual(frost)
})
test('a variant and its revisions keep separate saves', () => {
  const name = saveName('preview', frost)
  expect(name).not.toBe('preview')
  expect(name).not.toBe(saveName('preview', { ...frost, health: 35 }))
  expect(name).not.toBe(saveName('main', frost))
})
test.each([
  { version: 2 },
  { attack: 99 },
  { prefix: 'Royal' },
  { wings: 'url(x)' },
  { pattern: 1.5 },
  { prefix: '<script>' },
  { defense: null },
  { health: 0 }
])('rejects invalid recipe field %j', (patch) => {
  expect(parseRecipe(JSON.stringify({ ...frost, ...patch }))).toBeNull()
})
