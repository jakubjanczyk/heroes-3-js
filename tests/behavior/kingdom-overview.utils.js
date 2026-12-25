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
