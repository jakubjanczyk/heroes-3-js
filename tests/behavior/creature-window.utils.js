import { screen, within } from '@testing-library/dom'
import { expect } from 'vitest'
import { readMoraleAndLuck } from './adventure-panels.utils.js'

// Held on a right-click it is a tooltip; opened by a click on the framed stack, a dialog with buttons.
export function queryCreatureWindow() {
  return (
    screen.queryByRole('tooltip', { name: 'Creature info' }) ??
    screen.queryByRole('dialog', { name: 'Creature info' })
  )
}

function getCreatureWindow() {
  const creatureWindow = queryCreatureWindow()
  expect(creatureWindow).toBeTruthy()
  return creatureWindow
}

function readText(element) {
  return element.textContent.replace(/\s+/g, ' ').trim()
}

export function readCreatureWindowTitle() {
  return within(getCreatureWindow()).getByRole('heading').textContent
}

export function readCreatureWindowCount() {
  return within(getCreatureWindow()).getByLabelText('Number in the stack').textContent
}

// Each stat as "<label> <value>", e.g. "Attack 4 (6)".
export function readCreatureWindowStats() {
  const stats = within(getCreatureWindow()).getByRole('list', { name: 'Stats' })
  return within(stats).getAllByRole('listitem').map(readText)
}

// Each spell on the stack as "<name> <rounds left>", e.g. "Haste 2".
export function readCreatureWindowSpells() {
  const spells = within(getCreatureWindow()).getByRole('list', { name: 'Spells' })
  return within(spells).queryAllByRole('listitem').map(readText)
}

export function readCreatureWindowAbilities() {
  return within(getCreatureWindow()).queryByLabelText('Abilities')?.textContent ?? null
}

export function readCreatureWindowMoraleAndLuck() {
  return readMoraleAndLuck(getCreatureWindow())
}

export async function releaseRightButton(user) {
  await user.pointer({ keys: '[/MouseRight]' })
}

export function readCreatureWindowButtons() {
  return within(getCreatureWindow())
    .queryAllByRole('button')
    .map((button) => button.getAttribute('aria-label') ?? button.textContent)
}

export async function clickCreatureWindowButton(user, name) {
  await user.click(within(getCreatureWindow()).getByRole('button', { name }))
}

export function readCreatureWindowUpgradePicture() {
  const upgradeButton = within(getCreatureWindow()).getByRole('button', { name: 'Upgrade' })
  return within(upgradeButton).getByRole('img').getAttribute('aria-label')
}
