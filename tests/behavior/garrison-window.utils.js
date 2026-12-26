// The window between a map garrison, or a mine, and the hero visiting it. Slots count from 1.

import { screen, within } from '@testing-library/dom'
import { expect } from 'vitest'

import { holdRightButtonOn } from './adventure-map.utils.js'
import { readArmySlots } from './adventure-panels.utils.js'
import { shiftClick } from './app.utils.js'

const WINDOW_TITLE = /^(Garrison|Leave Guards)$/
const GARRISON_LIST = /^(Garrison|Guards)$/
const HERO_LIST = 'Visiting hero army'

export function queryGarrisonWindow() {
  return screen.queryByRole('dialog', { name: WINDOW_TITLE })
}

function getGarrisonWindow() {
  const garrisonWindow = queryGarrisonWindow()
  expect(garrisonWindow).toBeTruthy()
  return garrisonWindow
}

export function readGarrisonWindowTitle() {
  return within(getGarrisonWindow()).getByRole('heading').textContent
}

export function readGarrisonWindowCreatures() {
  return readArmySlots(getGarrisonWindow(), GARRISON_LIST)
}

export function readGarrisonWindowHeroArmy() {
  return readArmySlots(getGarrisonWindow(), HERO_LIST)
}

// The picture at the start of each row: the owner's flag and the hero's portrait.
export function readGarrisonWindowRowPictures() {
  return [GARRISON_LIST, HERO_LIST].map((name) =>
    within(getGarrisonWindow())
      .getByRole('list', { name })
      .previousElementSibling.getAttribute('aria-label')
  )
}

export function readGarrisonWindowStatus() {
  return within(getGarrisonWindow()).getByRole('status').textContent
}

function getSlot(listName, slot) {
  const list = within(getGarrisonWindow()).getByRole('list', { name: listName })
  return within(list).getAllByRole('listitem')[slot - 1]
}

export async function clickGarrisonWindowSlot(user, slot) {
  await user.click(getSlot(GARRISON_LIST, slot))
}

export async function clickGarrisonWindowHeroSlot(user, slot) {
  await user.click(getSlot(HERO_LIST, slot))
}

export async function shiftClickGarrisonWindowSlot(user, slot) {
  await shiftClick(user, getSlot(GARRISON_LIST, slot))
}

export async function shiftClickGarrisonWindowHeroSlot(user, slot) {
  await shiftClick(user, getSlot(HERO_LIST, slot))
}

export async function hoverGarrisonWindowSlot(user, slot) {
  await user.hover(getSlot(GARRISON_LIST, slot))
}

export async function hoverGarrisonWindowHeroSlot(user, slot) {
  await user.hover(getSlot(HERO_LIST, slot))
}

async function clickButton(user, name) {
  await user.click(within(getGarrisonWindow()).getByRole('button', { name }))
}

export async function clickGarrisonWindowSplit(user) {
  await clickButton(user, 'Split')
}

export async function closeGarrisonWindow(user) {
  await clickButton(user, 'OK')
}

export async function readGarrisonPopup(user, { x, y }) {
  await holdRightButtonOn(user, x, y)
  return screen.getByRole('tooltip')
}
