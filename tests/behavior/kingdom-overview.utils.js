import { screen, within } from '@testing-library/dom'
import { expect } from 'vitest'

import { getKingdomOverviewButton, readArmySlots, readTownBox } from './adventure-panels.utils.js'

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

function getPlaces(listName) {
  const list = within(getKingdomOverviewScreen()).queryByRole('list', { name: listName })
  return [...(list?.children ?? [])]
}

const portraitIn = (place) => within(place).queryAllByRole('button')[0]

const nameInPlace = (place) => portraitIn(place)?.getAttribute('aria-label') ?? ''

function getRow(listName, name) {
  const row = getPlaces(listName).find((place) => nameInPlace(place) === name)
  expect(row).toBeTruthy()
  return row
}

// Each place's hero by name, '' for a place without one; no places while the towns are shown.
export function readHeroesInKingdomOverview() {
  return getPlaces('Your heroes').map(nameInPlace)
}

// As the heroes; no places while the heroes are shown.
export function readTownsInKingdomOverview() {
  return getPlaces('Your towns').map(nameInPlace)
}

export const getHeroRow = (heroName) => getRow('Your heroes', heroName)

const getTownRow = (townName) => getRow('Your towns', townName)

// The buttons beside Exit: View Heroes or View Towns.
export async function pickKingdomOverviewList(user, buttonName) {
  await user.click(within(getKingdomOverviewScreen()).getByRole('button', { name: buttonName }))
}

export async function clickTownInKingdomOverview(user, townName) {
  await user.click(portraitIn(getTownRow(townName)))
}

export function readNameInTownRow(townName) {
  return readText(within(getTownRow(townName)).getByRole('heading'))
}

export const readBuildingsAndIncomeInTownRow = (townName) => readTownBox(getTownRow(townName))

export const readGarrisonInTownRow = (townName) => readArmySlots(getTownRow(townName), 'Garrison')

export const readVisitingHeroArmyInTownRow = (townName) =>
  readArmySlots(getTownRow(townName), 'Visiting hero army')

// Each place as "<creature> +<weekly growth>", '' for a level without a dwelling.
export const readCreatureGrowthInTownRow = (townName) =>
  readArmySlots(getTownRow(townName), 'Creature Bonuses')

// Each place as "<creature> <number for hire>", '' for a level without a dwelling.
export const readCreaturesForHireInTownRow = (townName) =>
  readArmySlots(getTownRow(townName), 'Creatures Available')

async function clickCreatureInTownRow(user, townName, listName, creaturePlural) {
  const list = within(getTownRow(townName)).getByRole('list', { name: listName })
  await user.click(within(list).getByRole('button', { name: `Recruit ${creaturePlural}` }))
}

export const clickCreatureForHireInTownRow = (user, townName, creaturePlural) =>
  clickCreatureInTownRow(user, townName, 'Creatures Available', creaturePlural)

export const clickCreatureGrowthInTownRow = (user, townName, creaturePlural) =>
  clickCreatureInTownRow(user, townName, 'Creature Bonuses', creaturePlural)

// The hero's name, or null when nobody visits the town.
export function readVisitingHeroInTownRow(townName) {
  return getVisitingHeroPlace(townName).getAttribute('aria-label')
}

function getVisitingHeroPlace(townName) {
  const visiting = within(getTownRow(townName)).getByRole('group', { name: 'Visiting Hero' })
  return within(visiting).getByRole('button')
}

export async function clickVisitingHeroInTownRow(user, townName) {
  await user.click(getVisitingHeroPlace(townName))
}

const HOLD_RIGHT_BUTTON = '[MouseRight>]'
const HOLD_FINGER = '[TouchA>]'

function getBuildingInTownRow(townName, building) {
  const buildings = within(getTownRow(townName)).getByRole('group', { name: 'Buildings' })
  return within(buildings).getByRole('img', { name: building })
}

// Slots count from 1; the lists are Garrison, Visiting hero army, Creature Bonuses and Creatures
// Available.
function getSlotInTownRow(townName, listName, number) {
  const list = within(getTownRow(townName)).getByRole('list', { name: listName })
  const slot = within(list).getAllByRole('listitem')[number - 1]
  return within(slot).queryByRole('button') ?? slot
}

export async function hoverTownPicture(user, townName) {
  await user.hover(portraitIn(getTownRow(townName)))
}

export async function hoverVisitingHeroInTownRow(user, townName) {
  await user.hover(getVisitingHeroPlace(townName))
}

export async function hoverBuildingInTownRow(user, townName, building) {
  await user.hover(getBuildingInTownRow(townName, building))
}

export async function hoverSlotInTownRow(user, townName, listName, slot) {
  await user.hover(getSlotInTownRow(townName, listName, slot))
}

export async function holdRightButtonOnBuildingInTownRow(user, townName, building) {
  await user.pointer({ keys: HOLD_RIGHT_BUTTON, target: getBuildingInTownRow(townName, building) })
}

export async function holdRightButtonOnSlotInTownRow(user, townName, listName, slot) {
  await user.pointer({
    keys: HOLD_RIGHT_BUTTON,
    target: getSlotInTownRow(townName, listName, slot)
  })
}

export async function holdRightButtonOnVisitingHero(user, townName) {
  await user.pointer({ keys: HOLD_RIGHT_BUTTON, target: getVisitingHeroPlace(townName) })
}

export async function touchSlotInTownRow(user, townName, listName, slot) {
  await user.pointer({ keys: HOLD_FINGER, target: getSlotInTownRow(townName, listName, slot) })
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

function getArtifactListButton(heroName, listName) {
  const artifacts = within(getHeroRow(heroName)).getByRole('group', { name: 'Artifacts' })
  return within(artifacts).getByRole('button', { name: listName })
}

// The lists: Equipped, Miscellaneous or In Backpack.
export async function pickArtifactList(user, heroName, listName) {
  await user.click(getArtifactListButton(heroName, listName))
}

export async function hoverArtifactListButton(user, heroName, listName) {
  await user.hover(getArtifactListButton(heroName, listName))
}

export async function holdRightButtonOnArtifactListButton(user, heroName, listName) {
  await user.pointer({
    keys: '[MouseRight>]',
    target: getArtifactListButton(heroName, listName)
  })
}

const queryArtifactList = (heroName, listName) =>
  within(getHeroRow(heroName)).queryByRole('list', { name: listName })

const readArtifactIn = (place) => {
  const picture = within(place).queryByRole('img')
  return picture?.getAttribute('aria-label') ?? picture?.getAttribute('alt')
}

const placesWithArtifacts = (list) => within(list).getAllByRole('listitem').filter(readArtifactIn)

// As { '<place>': '<artifact>' }, or null while another list is shown.
export function readWornArtifactsInHeroRow(heroName, listName) {
  const list = queryArtifactList(heroName, listName)
  return (
    list &&
    Object.fromEntries(
      placesWithArtifacts(list).map((place) => [
        place.getAttribute('aria-label'),
        readArtifactIn(place)
      ])
    )
  )
}

// The artifacts in order, or null while another list is shown.
export function readBackpackInHeroRow(heroName) {
  const list = queryArtifactList(heroName, 'In Backpack')
  return list && placesWithArtifacts(list).map(readArtifactIn)
}

// A place of the list shown, by its name, e.g. 'Weapon', 'Misc 1' or 'Spell Book'.
function getArtifactPlace(heroName, placeName) {
  return within(getHeroRow(heroName)).getByRole('listitem', { name: placeName })
}

export async function hoverArtifactPlace(user, heroName, placeName) {
  await user.hover(getArtifactPlace(heroName, placeName))
}

export async function holdRightButtonOnArtifactPlace(user, heroName, placeName) {
  await user.pointer({ keys: '[MouseRight>]', target: getArtifactPlace(heroName, placeName) })
}

export async function touchArtifactPlace(user, heroName, placeName) {
  await user.pointer({ keys: '[TouchA>]', target: getArtifactPlace(heroName, placeName) })
}

const getSpellBookButton = (heroName) =>
  within(getHeroRow(heroName)).getByRole('button', { name: 'Spell Book' })

export async function clickSpellBookInHeroRow(user, heroName) {
  await user.click(getSpellBookButton(heroName))
}

export async function holdRightButtonOnSpellBookInHeroRow(user, heroName) {
  await user.pointer({ keys: '[MouseRight>]', target: getSpellBookButton(heroName) })
}

export function getBackpackArrow(heroName, direction) {
  return within(getHeroRow(heroName)).getByRole('button', {
    name: `Scroll backpack ${direction}`
  })
}

export async function clickBackpackArrow(user, heroName, direction) {
  await user.click(getBackpackArrow(heroName, direction))
}
