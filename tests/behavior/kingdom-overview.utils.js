import { screen, within } from '@testing-library/dom'
import { expect } from 'vitest'

import { getKingdomOverviewButton, readArmySlots } from './adventure-panels.utils.js'

export function queryKingdomOverviewScreen() {
  return screen.queryByRole('dialog', { name: 'Kingdom Overview' })
}

function getKingdomOverviewScreen() {
  const overview = queryKingdomOverviewScreen()
  expect(overview).toBeTruthy()
  return overview
}

export async function openKingdomOverview(user) {
  await user.click(getKingdomOverviewButton())
  getKingdomOverviewScreen()
}

export async function closeKingdomOverview(user) {
  await user.click(within(getKingdomOverviewScreen()).getByRole('button', { name: 'Exit' }))
}

function getPlaces() {
  const list = within(getKingdomOverviewScreen()).getByRole('list', { name: 'Your heroes' })
  return [...list.children]
}

const portraitIn = (place) => within(place).queryByRole('button')

// Each place's hero by name, '' for a place without one.
export function readHeroesInKingdomOverview() {
  return getPlaces().map((place) => portraitIn(place)?.getAttribute('aria-label') ?? '')
}

export function getHeroRow(heroName) {
  const row = getPlaces().find(
    (place) => portraitIn(place)?.getAttribute('aria-label') === heroName
  )
  expect(row).toBeTruthy()
  return row
}

export async function clickHeroInKingdomOverview(user, heroName) {
  await user.click(portraitIn(getHeroRow(heroName)))
}

const readText = (element) => element.textContent.replace(/\s+/g, ' ').trim()

export function readNameInHeroRow(heroName) {
  return readText(within(getHeroRow(heroName)).getByRole('heading'))
}

// Experience or Spell Points.
export function readBoxInHeroRow(heroName, label) {
  return readText(within(getHeroRow(heroName)).getByRole('group', { name: label }))
}

export function readSpecialtyInHeroRow(heroName) {
  const box = within(getHeroRow(heroName)).getByRole('group', { name: 'Specialty' })
  return within(box).getByRole('img').getAttribute('aria-label')
}

// Each skill as "<skill> <level>", '' for an empty place.
export function readSecondarySkillsInHeroRow(heroName) {
  const list = within(getHeroRow(heroName)).getByRole('list', { name: 'Secondary skills' })
  return within(list)
    .getAllByRole('listitem')
    .map((place) => {
      const skill = within(place).queryByRole('img')
      return skill ? `${skill.getAttribute('aria-label')} ${readText(place)}` : ''
    })
}

export function readArmyInHeroRow(heroName) {
  return readArmySlots(getHeroRow(heroName))
}

function getSkillPlace(row, listName, skill) {
  const list = within(row).getByRole('list', { name: listName })
  return within(list)
    .getAllByRole('listitem')
    .find((place) => within(place).queryByRole('img', { name: skill }))
}

// A part by the name read out with it: a skill ('Attack', 'Archery') or a box ('Morale', 'Experience').
function getPartOfHeroRow(heroName, name) {
  const row = getHeroRow(heroName)
  const part =
    within(row).queryByRole('group', { name }) ??
    getSkillPlace(row, 'Primary skills', name) ??
    getSkillPlace(row, 'Secondary skills', name)
  expect(part).toBeTruthy()
  return part
}

// Places and slots count from 1, as the player sees them from the left.
function getPlaceInHeroRow(heroName, listName, number) {
  const list = within(getHeroRow(heroName)).getByRole('list', { name: listName })
  return within(list).getAllByRole('listitem')[number - 1]
}

export function readKingdomOverviewStatusBar() {
  return within(getKingdomOverviewScreen()).getByRole('status', {
    name: 'Kingdom Overview status bar'
  }).textContent
}

export async function hoverPortraitInKingdomOverview(user, heroName) {
  await user.hover(portraitIn(getHeroRow(heroName)))
}

export async function hoverKingdomOverviewExit(user) {
  await user.hover(within(getKingdomOverviewScreen()).getByRole('button', { name: 'Exit' }))
}

export async function hoverPartOfHeroRow(user, heroName, part) {
  await user.hover(getPartOfHeroRow(heroName, part))
}

export async function unhoverPartOfHeroRow(user, heroName, part) {
  await user.unhover(getPartOfHeroRow(heroName, part))
}

export async function hoverSecondarySkillPlaceInHeroRow(user, heroName, place) {
  await user.hover(getPlaceInHeroRow(heroName, 'Secondary skills', place))
}

export async function clickPartOfHeroRow(user, heroName, part) {
  await user.click(getPartOfHeroRow(heroName, part))
}

export async function holdRightButtonOnPartOfHeroRow(user, heroName, part) {
  await user.pointer({ keys: '[MouseRight>]', target: getPartOfHeroRow(heroName, part) })
}

export async function holdRightButtonOnArmySlotOfHeroRow(user, heroName, slot) {
  await user.pointer({
    keys: '[MouseRight>]',
    target: getPlaceInHeroRow(heroName, 'Army', slot)
  })
}

export async function touchPartOfHeroRow(user, heroName, part) {
  await user.pointer({ keys: '[TouchA>]', target: getPartOfHeroRow(heroName, part) })
}

export async function touchArmySlotOfHeroRow(user, heroName, slot) {
  await user.pointer({ keys: '[TouchA>]', target: getPlaceInHeroRow(heroName, 'Army', slot) })
}

export async function liftFinger(user) {
  await user.pointer({ keys: '[/TouchA]' })
}
