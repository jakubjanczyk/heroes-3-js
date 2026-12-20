import { fireEvent, screen, within } from '@testing-library/dom'
import { expect } from 'vitest'

import { confirmTileClickByDispatch } from './adventure-map.utils.js'
import { readArmySlots } from './adventure-panels.utils.js'
import { flushMicrotasks, shiftClick } from './app.utils.js'
import {
  clickRecruitMax,
  dragRecruitSlider,
  getRecruitWindow,
  recruit
} from './recruit-window.utils.js'

export function queryTownScreen() {
  return screen.queryByRole('dialog', { name: 'Town' })
}

export function getTownScreen() {
  const townScreen = queryTownScreen()
  expect(townScreen).toBeTruthy()
  return townScreen
}

export async function enterTownAt(x, y) {
  confirmTileClickByDispatch(x, y)
  await flushMicrotasks()
  getTownScreen()
}

export function readTownName() {
  return within(getTownScreen()).getByRole('heading').textContent
}

// The gold the town earns a day, as the panel shows it.
export function readTownIncome() {
  return within(getTownScreen()).getByLabelText('Daily income').textContent
}

// Seven slots, each "<creature> <count>" or '' when empty.
export function readGarrison() {
  return readArmySlots(getTownScreen(), 'Garrison')
}

// Seven slots, one per creature tier: "<creature plural> +<weekly growth>", or '' when the town
// has no dwelling of that tier.
export function readCreatureGrowth() {
  return readArmySlots(getTownScreen(), 'Creature growth')
}

export function readVisitingHeroArmy() {
  return readArmySlots(getTownScreen(), 'Visiting hero army')
}

export function getVisitingHero(heroName) {
  return within(getTownScreen()).getByRole('button', { name: heroName })
}

function getTownScreenTownList() {
  return within(getTownScreen()).getByRole('list', { name: 'Towns' })
}

export function readTownScreenTownList() {
  return within(getTownScreenTownList())
    .queryAllByRole('button')
    .map((town) => town.getAttribute('aria-label'))
}

export function getTownInTownScreenList(townName) {
  return within(getTownScreenTownList()).getByRole('button', { name: townName })
}

export async function leaveTown(user) {
  await user.click(within(getTownScreen()).getByRole('button', { name: 'Leave town' }))
}

export function queryHall() {
  return screen.queryByRole('dialog', { name: 'Hall' })
}

function getHall() {
  const hall = queryHall()
  expect(hall).toBeTruthy()
  return hall
}

export async function openHall(user) {
  await user.click(getHallIcon())
  getHall()
}

export async function closeHall(user) {
  await user.click(within(getHall()).getByRole('button', { name: 'Close' }))
}

// The Hall's rows, each the names of the buildings its slots show.
export function readHall() {
  return within(getHall())
    .getAllByRole('list')
    .map((row) => within(row).getAllByRole('button').map(readAccessibleName))
}

function readAccessibleName(element) {
  return element.getAttribute('aria-label') ?? element.textContent.trim()
}

function getBuildingInHall(buildingName) {
  return within(getHall()).getByRole('button', { name: buildingName })
}

// What the Hall says about a building: built, can be built, or why it can't.
export function readHallStatus(buildingName) {
  const building = getBuildingInHall(buildingName)
  return document.getElementById(building.getAttribute('aria-describedby')).textContent
}

export async function openBuildingWindow(user, buildingName) {
  await user.click(getBuildingInHall(buildingName))
  return screen.getByRole('dialog', { name: buildingName })
}

export async function holdRightButtonOnHallSlot(user, buildingName) {
  await user.pointer({ keys: '[MouseRight>]', target: getBuildingInHall(buildingName) })
}

// A building's window or popup held open by the right button, or null.
export function queryBuildingPopup(buildingName) {
  return screen.queryByRole('tooltip', { name: buildingName })
}

export function readBuildingDescription(buildingWindow) {
  return within(buildingWindow).getByRole('paragraph', { name: 'Description' }).textContent
}

export function queryBuildingButtons(buildingWindow) {
  return within(buildingWindow).queryAllByRole('button')
}

// The box a dwelling's right-click shows: its creature's plural name, "Available: N" and each
// "<amount> <resource>" of the cost per troop.
export function readDwellingBox(dwellingName) {
  const box = within(screen.getByRole('tooltip', { name: dwellingName }))
  return {
    creature: box.getByRole('heading').textContent,
    available: box.getByRole('paragraph', { name: 'Available' }).textContent,
    cost: within(box.getByRole('list', { name: 'Cost Per Troop' }))
      .getAllByRole('listitem')
      .map((item) => item.textContent)
  }
}

// Each "<amount> <resource>", as the building window lists them.
export function readBuildingCost(buildingWindow) {
  return within(within(buildingWindow).getByRole('list', { name: 'Cost' }))
    .getAllByRole('listitem')
    .map((item) => item.textContent)
}

export function readBuildingRequirements(buildingWindow) {
  return within(buildingWindow).queryByText(/^Requires/)?.textContent ?? null
}

export function getBuildButton(buildingWindow) {
  return within(buildingWindow).getByRole('button', { name: 'Build' })
}

// From the town screen: opens the Hall and builds the building there.
export async function buildInTown(user, buildingName) {
  await openHall(user)
  const buildingWindow = await openBuildingWindow(user, buildingName)
  await user.click(getBuildButton(buildingWindow))
}

function getCreatureGrowthPanel() {
  return within(getTownScreen()).getByRole('list', { name: 'Creature growth' })
}

// The creature panel's slot for a tier, 1 to 7, whether a creature shows in it or not.
export async function clickCreatureSlot(user, tier) {
  await user.click(within(getCreatureGrowthPanel()).getAllByRole('listitem')[tier - 1])
}

export async function openRecruitWindow(user, creaturePlural) {
  await user.click(
    within(getCreatureGrowthPanel()).getByRole('button', { name: `Recruit ${creaturePlural}` })
  )
  return getRecruitWindow()
}

// From the town screen: recruits `count` of the creature, or as many as Max picks.
export async function recruitInTown(user, creaturePlural, { count, max = false }) {
  await openRecruitWindow(user, creaturePlural)
  if (max) {
    await clickRecruitMax(user)
  } else {
    dragRecruitSlider(count)
  }
  await recruit(user)
}

function getTownMessage() {
  return within(getTownScreen()).getByRole('alertdialog')
}

export function readTownMessage() {
  return within(getTownMessage()).getByRole('paragraph').textContent
}

export async function closeTownMessage(user) {
  await user.click(within(getTownMessage()).getByRole('button', { name: 'OK' }))
}

const FORT_NAMES = /^(Fort|Citadel|Castle)$/

// The town panel's Fort icon, named after the town's fort; null when the town has none. The fort
// on the town picture has the same name.
export function queryFortIcon(fortName = FORT_NAMES) {
  return (
    within(getTownScreen())
      .queryAllByRole('button', { name: fortName })
      .find((button) => !getTownPicture().contains(button)) ?? null
  )
}

// The Fort window, titled after the town's fort (Fort, Citadel or Castle).
export function queryFortWindow(fortName = FORT_NAMES) {
  return screen.queryByRole('dialog', { name: fortName })
}

function getFortWindow() {
  const fortWindow = queryFortWindow()
  expect(fortWindow).toBeTruthy()
  return fortWindow
}

export async function openFortWindow(user, fortName) {
  await user.click(queryFortIcon(fortName))
  getFortWindow()
}

export async function closeFortWindow(user) {
  await user.click(within(getFortWindow()).getByRole('button', { name: 'Close' }))
}

function getFortCard(creaturePlural) {
  return within(getFortWindow()).getByRole('article', { name: creaturePlural })
}

// The creature named on each card, tier 1 to 7.
export function readFortCards() {
  return within(getFortWindow())
    .getAllByRole('article')
    .map((card) => card.getAttribute('aria-label'))
}

// A card's dwelling, "Available: N" and stats, each as shown: { Attack: '4', Damage: '1-3', ... }.
export function readFortCard(creaturePlural) {
  const card = within(getFortCard(creaturePlural))
  const [dwelling, available] = card.getAllByRole('paragraph').map((line) => line.textContent)
  const values = card.getAllByRole('definition')
  const stats = Object.fromEntries(
    card.getAllByRole('term').map((term, index) => [term.textContent, values[index].textContent])
  )
  return { dwelling, available, stats }
}

export async function clickFortCard(user, creaturePlural) {
  await user.click(getFortCard(creaturePlural))
}

function getTownPicture() {
  return within(getTownScreen()).getByRole('group', { name: 'Town picture' })
}

export function readTownBackdrop() {
  const [backdrop] = within(getTownPicture()).getAllByRole('img')
  return backdrop.getAttribute('aria-label')
}

// How many groups of village houses stand on the town picture.
export function readTownHouses() {
  return within(getTownPicture()).queryAllByRole('img', { name: 'Village houses' }).length
}

function getHousesOnPicture() {
  const [houses] = within(getTownPicture()).getAllByRole('img', { name: 'Village houses' })
  return houses
}

export async function hoverHousesOnPicture(user) {
  await user.hover(getHousesOnPicture())
}

export async function clickHousesOnPicture(user) {
  await user.click(getHousesOnPicture())
}

// The names of the buildings drawn on the town picture, in alphabetical order.
export function readTownPicture() {
  return within(getTownPicture())
    .queryAllByRole('button')
    .map((building) => building.getAttribute('aria-label'))
    .sort()
}

function getBuildingOnPicture(buildingName) {
  return within(getTownPicture()).getByRole('button', { name: buildingName })
}

export async function hoverBuildingOnPicture(user, buildingName) {
  await user.hover(getBuildingOnPicture(buildingName))
}

export async function unhoverBuildingOnPicture(user, buildingName) {
  await user.unhover(getBuildingOnPicture(buildingName))
}

export async function holdRightButtonOnBuildingOnPicture(user, buildingName) {
  await user.pointer({ keys: '[MouseRight>]', target: getBuildingOnPicture(buildingName) })
}

export async function clickBuildingOnPicture(user, buildingName) {
  await user.click(getBuildingOnPicture(buildingName))
}

export function readTownStatusBar() {
  return within(getTownScreen()).getByRole('status', { name: 'Town status bar' }).textContent
}

function getArmySlotInTown(listName, slot) {
  const army = within(getTownScreen()).getByRole('list', { name: listName })
  return within(army).getAllByRole('listitem')[slot - 1]
}

// Slots count from 1, as the player sees them from the left.
export async function clickGarrisonSlot(user, slot) {
  await user.click(getArmySlotInTown('Garrison', slot))
}

export async function clickVisitingHeroSlot(user, slot) {
  await user.click(getArmySlotInTown('Visiting hero army', slot))
}

// The framed stack, as "<row> <slot>" ("Garrison 2"), or null when none is.
export function readSelectedStack() {
  const selected = ['Garrison', 'Visiting hero army'].flatMap((listName) => {
    const slots = within(getTownScreen()).getByRole('list', { name: listName }).children
    const index = [...slots].findIndex((slot) => slot.getAttribute('aria-current') === 'true')
    return index >= 0 ? [`${listName} ${index + 1}`] : []
  })
  return selected[0] ?? null
}

export async function holdRightButtonOnGarrisonSlot(user, slot) {
  await user.pointer({ keys: '[MouseRight>]', target: getArmySlotInTown('Garrison', slot) })
}

export async function holdRightButtonOnVisitingHeroSlot(user, slot) {
  await user.pointer({
    keys: '[MouseRight>]',
    target: getArmySlotInTown('Visiting hero army', slot)
  })
}

export async function hoverGarrisonSlot(user, slot) {
  await user.hover(getArmySlotInTown('Garrison', slot))
}

export async function hoverVisitingHeroSlot(user, slot) {
  await user.hover(getArmySlotInTown('Visiting hero army', slot))
}

export async function unhoverGarrisonSlot(user, slot) {
  await user.unhover(getArmySlotInTown('Garrison', slot))
}

const HALL_NAMES = /^(Village Hall|Town Hall|City Hall|Capitol)$/

// The town panel's Hall icon, named after the town's highest hall. The hall on the town picture
// has the same name.
export function getHallIcon(hallName = HALL_NAMES) {
  const icon = within(getTownScreen())
    .queryAllByRole('button', { name: hallName })
    .find((button) => !getTownPicture().contains(button))
  expect(icon).toBeTruthy()
  return icon
}

export function getLeaveTownButton() {
  return within(getTownScreen()).getByRole('button', { name: 'Leave town' })
}

// The creature panel's slot for a tier, 1 to 7.
export function getCreatureSlot(tier) {
  return within(getCreatureGrowthPanel()).getAllByRole('listitem')[tier - 1]
}

// The frame left of the visiting hero's army, with the hero's portrait or empty without a hero.
export function getVisitingHeroFrame() {
  return within(getTownScreen()).getByRole('list', { name: 'Visiting hero army' })
    .previousElementSibling
}

export async function shiftClickGarrisonSlot(user, slot) {
  await shiftClick(user, getArmySlotInTown('Garrison', slot))
}

export async function shiftClickVisitingHeroSlot(user, slot) {
  await shiftClick(user, getArmySlotInTown('Visiting hero army', slot))
}

export function getSplitButton() {
  return within(getTownScreen()).getByRole('button', { name: 'Split' })
}

export async function clickSplitButton(user) {
  await user.click(getSplitButton())
}

export function queryTavern() {
  return screen.queryByRole('dialog', { name: 'Tavern' })
}

function getTavern() {
  const tavern = queryTavern()
  expect(tavern).toBeTruthy()
  return tavern
}

export async function openTavern(user) {
  await clickBuildingOnPicture(user, 'Tavern')
  getTavern()
}

export async function closeTavern(user) {
  await user.click(within(getTavern()).getByRole('button', { name: 'Close' }))
}

export function readTavernRumour() {
  return within(getTavern()).getByRole('paragraph', { name: 'Rumour' }).textContent
}

function getHeroesForHire() {
  return within(within(getTavern()).getByRole('group', { name: 'Heroes for hire' })).getAllByRole(
    'button'
  )
}

function getHeroForHire(heroName) {
  return within(within(getTavern()).getByRole('group', { name: 'Heroes for hire' })).getByRole(
    'button',
    { name: heroName }
  )
}

export function readHeroesForHire() {
  return getHeroesForHire().map((hero) => hero.getAttribute('aria-label'))
}

export function readSelectedHeroForHire() {
  return getHeroesForHire()
    .find((hero) => hero.getAttribute('aria-pressed') === 'true')
    ?.getAttribute('aria-label')
}

export function readHeroForHireDescription() {
  return within(getTavern()).getByRole('paragraph', { name: 'Hero for hire' }).textContent
}

export async function selectHeroForHire(user, heroName) {
  await user.click(getHeroForHire(heroName))
}

export async function hoverHeroForHire(user, heroName) {
  await user.hover(getHeroForHire(heroName))
}

// Holds the right mouse button down on a hero's portrait, which opens their hero box.
export async function holdRightButtonOnHeroForHire(user, heroName) {
  await user.pointer({ keys: '[MouseRight>]', target: getHeroForHire(heroName) })
}

export async function releaseRightButton(user) {
  await user.pointer({ keys: '[/MouseRight]' })
}

export function readHiringCost() {
  return within(getTavern()).getByLabelText('Cost').textContent
}

export function getHireButton() {
  return within(getTavern()).getByRole('button', { name: 'Recruit' })
}

export async function hireHero(user, heroName) {
  await selectHeroForHire(user, heroName)
  await user.click(getHireButton())
}

export function readTavernStatusBar() {
  return within(getTavern()).getByRole('status', { name: 'Tavern status bar' }).textContent
}

export function queryMageGuild() {
  return screen.queryByRole('dialog', { name: 'Mage Guild' })
}

function getMageGuild() {
  const mageGuild = queryMageGuild()
  expect(mageGuild).toBeTruthy()
  return mageGuild
}

export async function openMageGuild(user, buildingName = 'Mage Guild Level 1') {
  await clickBuildingOnPicture(user, buildingName)
  getMageGuild()
}

export function readMageGuildWindowView() {
  return within(getMageGuild()).getByRole('img', { name: /view/i }).getAttribute('aria-label')
}

function getMageGuildCloseButton() {
  return within(getMageGuild()).getByRole('button', { name: 'Close' })
}

export async function closeMageGuild(user) {
  await user.click(getMageGuildCloseButton())
}

export async function hoverMageGuildCloseButton(user) {
  await user.hover(getMageGuildCloseButton())
}

// Each level's scrolls: the spells' names in alphabetical order, then "Closed scroll" for each
// place of a level not built yet.
export function readMageGuildLevels() {
  return Object.fromEntries(
    within(getMageGuild())
      .getAllByRole('group')
      .map((level) => [
        level.getAttribute('aria-label'),
        [
          ...within(level)
            .queryAllByRole('button')
            .map((spell) => spell.getAttribute('aria-label'))
            .sort(),
          ...within(level)
            .queryAllByRole('img')
            .map((scroll) => scroll.getAttribute('aria-label'))
        ]
      ])
  )
}

function getMageGuildSpell(spellName) {
  return within(getMageGuild()).getByRole('button', { name: spellName })
}

export async function clickMageGuildSpell(user, spellName) {
  await user.click(getMageGuildSpell(spellName))
}

export async function hoverMageGuildSpell(user, spellName) {
  await user.hover(getMageGuildSpell(spellName))
}

export async function holdRightButtonOnMageGuildSpell(user, spellName) {
  await user.pointer({ keys: '[MouseRight>]', target: getMageGuildSpell(spellName) })
}

export function readMageGuildStatusBar() {
  return within(getMageGuild()).getByRole('status', { name: 'Mage Guild status bar' }).textContent
}

function getMageGuildMessage() {
  return within(getMageGuild()).getByRole('alertdialog')
}

// What the guild says on clicking a spell, as [title, text].
export function readMageGuildMessage() {
  const message = getMageGuildMessage()
  return [within(message).getByRole('heading').textContent, message.querySelector('p').textContent]
}

export function queryMageGuildMessage() {
  return within(getMageGuild()).queryByRole('alertdialog')
}

export async function closeMageGuildMessage(user) {
  await user.click(within(getMageGuildMessage()).getByRole('button', { name: 'OK' }))
}

export function queryThievesGuild() {
  return screen.queryByRole('dialog', { name: "Thieves' Guild" })
}

function getThievesGuild() {
  const guild = queryThievesGuild()
  expect(guild).toBeTruthy()
  return guild
}

export async function openThievesGuild(user) {
  await user.click(within(getTavern()).getByRole('button', { name: "Thieves' Guild" }))
  getThievesGuild()
}

export function getThievesGuildExit() {
  return within(getThievesGuild()).getByRole('button', { name: 'Exit' })
}

export function readThievesGuildStatusBar() {
  return within(getThievesGuild()).getByRole('status', { name: "Thieves' Guild status bar" })
    .textContent
}

export function readThievesGuildPlaces() {
  return within(getThievesGuild())
    .getAllByRole('columnheader')
    .slice(1)
    .map((header) => header.textContent)
}

function getThievesGuildRow(rowName) {
  return within(getThievesGuild()).getByRole('row', { name: rowName })
}

function cellsOf(rowName) {
  return within(getThievesGuildRow(rowName)).queryAllByRole('cell')
}

// "Blue player flag" is blue.
function playerOfFlag(flag) {
  return flag.getAttribute('aria-label').replace(' player flag', '').toLowerCase()
}

function flagsIn(cell) {
  return within(cell)
    .queryAllByRole('img')
    .filter((image) => image.getAttribute('aria-label').endsWith(' player flag'))
}

// The players standing in each place of a row, by place: { '1st': ['red'], '2nd': ['blue'] }.
// Places nobody stands in are left out.
export function readThievesGuildRanking(rowName) {
  const places = readThievesGuildPlaces()
  return Object.fromEntries(
    cellsOf(rowName)
      .map((cell, index) => [places[index], flagsIn(cell).map(playerOfFlag)])
      .filter(([, players]) => players.length > 0)
  )
}

// The rows with anything in them, in the window's order.
export function readFilledThievesGuildRows() {
  return within(getThievesGuild())
    .getAllByRole('row')
    .slice(1)
    .filter((row) =>
      within(row)
        .queryAllByRole('cell')
        .some((cell) => cell.textContent.trim() !== '' || within(cell).queryAllByRole('img').length)
    )
    .map((row) => within(row).getByRole('rowheader').textContent)
}

// A row of boxes, one per player in its colour, read by the player whose flag is in the box.
function readPlayerBoxes(rowName, readBox) {
  return Object.fromEntries(
    cellsOf(rowName)
      .filter((cell) => flagsIn(cell).length > 0)
      .map((cell) => [playerOfFlag(flagsIn(cell)[0]), readBox(cell)])
  )
}

export function readBestHeroes() {
  return readPlayerBoxes('Best Hero', (cell) => {
    const portrait = within(cell).queryByRole('img', { name: /^(?!.* player flag$)/ })
    return portrait ? portrait.getAttribute('aria-label') : null
  })
}

// Each best hero's primary skills: { red: { Attack: 2, Defense: 1, Power: 1, Knowledge: 1 } };
// an empty object when they aren't shown.
export function readBestHeroSkills() {
  return readPlayerBoxes('Best Hero', (cell) =>
    Object.fromEntries(
      within(cell)
        .queryAllByRole('listitem')
        .map((item) => [
          item.firstElementChild.textContent,
          Number(item.lastElementChild.textContent)
        ])
    )
  )
}

export function readPersonalities() {
  return readPlayerBoxes('Personality', (cell) => cell.textContent.trim())
}

export function readBestMonsters() {
  return readPlayerBoxes('Best Monster', (cell) => {
    const monster = within(cell).queryByRole('img', { name: /^(?!.* player flag$)/ })
    return monster ? monster.getAttribute('aria-label') : null
  })
}

export function queryMarketplace() {
  return screen.queryByRole('dialog', { name: 'Marketplace' })
}

const TRADING_WINDOWS = /^(Marketplace|Freelancer's Guild)$/

function getMarketplace() {
  const marketplace = screen.queryByRole('dialog', { name: TRADING_WINDOWS })
  expect(marketplace).toBeTruthy()
  return marketplace
}

export async function openMarketplace(user) {
  await clickBuildingOnPicture(user, 'Marketplace')
  getMarketplace()
}

function getMarketplacePanel(panelName) {
  return within(getMarketplace()).getByRole('group', { name: panelName })
}

function getMarketplaceResource(panelName, resourceName) {
  return within(getMarketplacePanel(panelName)).getByRole('button', { name: resourceName })
}

// Each "<resource> <amount or rate>", as the panel shows it.
function readMarketplacePanel(panelName) {
  return within(getMarketplacePanel(panelName))
    .getAllByRole('button')
    .map((resource) => `${resource.getAttribute('aria-label')} ${resource.textContent}`.trim())
}

export function readKingdomResources() {
  return readMarketplacePanel('Kingdom Resources')
}

export function readTradeRates() {
  return readMarketplacePanel('Available for Trade')
}

export function readMerchantLine() {
  return within(getMarketplace()).getByRole('paragraph', { name: 'Merchant' }).textContent
}

export async function pickResourceToGive(user, resourceName) {
  await user.click(getMarketplaceResource('Kingdom Resources', resourceName))
}

export async function pickResourceToReceive(user, resourceName) {
  await user.click(getMarketplaceResource('Available for Trade', resourceName))
}

function readPickedResource(panelName) {
  return within(getMarketplacePanel(panelName))
    .getAllByRole('button')
    .find((resource) => resource.getAttribute('aria-pressed') === 'true')
    ?.getAttribute('aria-label')
}

export function readPickedResourceToGive() {
  return readPickedResource('Kingdom Resources')
}

export function readPickedResourceToReceive() {
  return readPickedResource('Available for Trade')
}

function getTradeSlider() {
  return within(getMarketplace()).getByRole('slider', { name: 'Quantity to trade' })
}

export function setTradeQuantity(lots) {
  fireEvent.input(getTradeSlider(), { target: { value: String(lots) } })
}

export function readTradeQuantity() {
  return Number(getTradeSlider().value)
}

export function readAmountToGive() {
  return within(getMarketplace()).getByLabelText('To give').textContent
}

export function readAmountToReceive() {
  return within(getMarketplace()).getByLabelText('To receive').textContent
}

export function getTradeButton() {
  return within(getMarketplace()).getByRole('button', { name: 'Trade' })
}

export async function clickTradeMax(user) {
  await user.click(within(getMarketplace()).getByRole('button', { name: 'Max' }))
}

export async function trade(user) {
  await user.click(getTradeButton())
}

export async function closeMarketplace(user) {
  await user.click(within(getMarketplace()).getByRole('button', { name: 'Done' }))
}

export function queryFreelancersGuild() {
  return screen.queryByRole('dialog', { name: "Freelancer's Guild" })
}

export async function openFreelancersGuild(user) {
  await clickBuildingOnPicture(user, "Freelancer's Guild")
}

function getCreaturesToSell() {
  return within(getMarketplace()).getByRole('group', { name: /'s Creatures$/ })
}

export function readCreaturesToSellTitle() {
  return getCreaturesToSell().getAttribute('aria-label')
}

// Each "<creature> <count>" in the hero's slots, empty slots left out.
export function readCreaturesToSell() {
  return within(getCreaturesToSell())
    .queryAllByRole('button')
    .map((stack) => `${stack.getAttribute('aria-label')} ${stack.textContent}`.trim())
}

// Each of the hero's seven slots: "<creature> <count>", or null when the slot is empty.
export function readCreatureSlotsToSell() {
  return Array.from(getCreaturesToSell().children, (slot) =>
    slot.getAttribute('aria-label')
      ? `${slot.getAttribute('aria-label')} ${slot.textContent}`.trim()
      : null
  )
}

export async function pickCreaturesToSell(user, creatureName) {
  await user.click(within(getCreaturesToSell()).getByRole('button', { name: creatureName }))
}

export function queryTradingWindowButton(buttonName) {
  return within(getMarketplace()).queryByRole('button', { name: buttonName })
}

export async function switchTradingWindow(user, buttonName) {
  await user.click(within(getMarketplace()).getByRole('button', { name: buttonName }))
}

export function queryTownGate() {
  return screen.queryByRole('dialog', { name: 'Town Gate' })
}

function getTownGate() {
  return screen.getByRole('dialog', { name: 'Town Gate' })
}

export function readTownGatePrompt() {
  return within(getTownGate()).getByRole('paragraph').textContent
}

export function readTownGateTowns() {
  return within(getTownGate())
    .queryAllByRole('option')
    .map((town) => town.textContent)
}

export async function goThroughTownGate(user, townName) {
  const gate = getTownGate()
  await user.click(within(gate).getByRole('option', { name: townName }))
  await user.click(within(gate).getByRole('button', { name: 'OK' }))
}

export async function cancelTownGate(user) {
  await user.click(within(getTownGate()).getByRole('button', { name: 'Cancel' }))
}

function getSkeletonTransformer() {
  return screen.getByRole('dialog', { name: 'Skeleton Transformer' })
}

export function querySkeletonTransformer() {
  return screen.queryByRole('dialog', { name: 'Skeleton Transformer' })
}

export function readSkeletonTransformerTexts() {
  return within(getSkeletonTransformer())
    .getAllByRole('paragraph')
    .map((paragraph) => paragraph.textContent)
}

export function readSkeletonTransformerHeadings() {
  return within(getSkeletonTransformer())
    .getAllByRole('heading')
    .map((heading) => heading.textContent)
}

// Each stack as "<creature plural> <count>", in slot order.
function readTransformerArea(areaName) {
  const area = within(getSkeletonTransformer()).getByRole('list', { name: areaName })
  return within(area)
    .queryAllByRole('button')
    .map((stack) => stack.getAttribute('aria-label'))
}

export function readTransformerHoldingArea() {
  return readTransformerArea('Holding Area')
}

export function readTransformerSide() {
  return readTransformerArea('Skeleton Transformer')
}

export async function clickTransformerStack(user, stackText) {
  await user.click(within(getSkeletonTransformer()).getByRole('button', { name: stackText }))
}

async function clickTransformerButton(user, name) {
  await user.click(within(getSkeletonTransformer()).getByRole('button', { name }))
}

export async function moveAllIntoTransformer(user) {
  await clickTransformerButton(user, 'Move all')
}

export function getConvertButton() {
  return within(getSkeletonTransformer()).getByRole('button', { name: 'Convert' })
}

export async function convertInTransformer(user) {
  await clickTransformerButton(user, 'Convert')
}

export async function cancelTransformer(user) {
  await clickTransformerButton(user, 'Cancel')
}

function getUniversity() {
  return screen.getByRole('dialog', { name: /University$/ })
}

export function queryUniversity() {
  return screen.queryByRole('dialog', { name: /University$/ })
}

export function readUniversityTitle() {
  return within(getUniversity()).getByRole('heading').textContent
}

export function readUniversitySpeech() {
  return getUniversity().querySelector('.university__speech').textContent
}

// Each skill as "<skill>, <can learn | known | cannot learn>", in the window's order.
export function readUniversitySkills() {
  const skills = within(getUniversity()).getByRole('list', { name: 'Skills' })
  return within(skills)
    .getAllByRole('button')
    .map((button) => button.getAttribute('aria-label'))
}

function getUniversitySkill(skillName) {
  const skills = within(getUniversity()).getByRole('list', { name: 'Skills' })
  return within(skills).getByRole('button', { name: new RegExp(`^${skillName},`) })
}

export async function clickUniversitySkill(user, skillName) {
  await user.click(getUniversitySkill(skillName))
}

export async function hoverOnUniversitySkill(user, skillName) {
  await user.hover(getUniversitySkill(skillName))
}

export async function holdRightButtonOnUniversitySkill(user, skillName) {
  await user.pointer({ keys: '[MouseRight>]', target: getUniversitySkill(skillName) })
}

export function readUniversityStatus() {
  return within(getUniversity()).getByRole('status', { name: 'University status' }).textContent
}

export async function closeUniversity(user) {
  await user.click(within(getUniversity()).getByRole('button', { name: 'OK' }))
}

function getUniversityConfirm() {
  return screen.getByRole('dialog', { name: /^Basic / })
}

export function queryUniversityConfirm() {
  return screen.queryByRole('dialog', { name: /^Basic / })
}

// The skill, its level, the gold it costs and the clerk's line.
export function readUniversityConfirm() {
  const confirm = getUniversityConfirm()
  return {
    title: confirm.getAttribute('aria-label'),
    cost: within(confirm).getByLabelText('Gold').textContent,
    speech: confirm.querySelector('.university-confirm__speech').textContent
  }
}

export function getUniversityPurchaseButton() {
  return within(getUniversityConfirm()).getByRole('button', { name: 'Purchase' })
}

export async function purchaseInUniversity(user) {
  await user.click(getUniversityPurchaseButton())
}

export async function cancelUniversityConfirm(user) {
  await user.click(within(getUniversityConfirm()).getByRole('button', { name: 'Cancel' }))
}
