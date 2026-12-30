// The adventure screen around the map in behavior tests: the hero box and list, the resource bar
// and calendar, the buttons, the status bar and the dialogs the map opens.

import { fireEvent, screen, within } from '@testing-library/dom'
import { expect } from 'vitest'

import { confirmTileClickByDispatch } from './adventure-map.utils.js'
import { flushMicrotasks, shiftClick } from './app.utils.js'

export function getHeroList() {
  return screen.getByRole('list', { name: 'Heroes' })
}

export function getHeroInHeroList(heroName) {
  return within(getHeroList()).getByRole('button', { name: heroName })
}

// Each hero in the list as "<name> <movement points left>".
export function readHeroList() {
  return within(getHeroList())
    .getAllByRole('listitem')
    .map((item) => {
      const name = within(item).getByRole('button').getAttribute('aria-label')
      const movementPoints = within(item)
        .getByRole('progressbar', { name: 'Movement points' })
        .getAttribute('aria-valuenow')
      return `${name} ${movementPoints}`
    })
}

export function readSelectedHeroInHeroList() {
  return within(getHeroList())
    .getAllByRole('button')
    .filter((portrait) => portrait.getAttribute('aria-current') === 'true')
    .map((portrait) => portrait.getAttribute('aria-label'))
}

export function readArmySlots(container, listName = 'Army') {
  const army = within(container).getByRole('list', { name: listName })
  return within(army)
    .getAllByRole('listitem')
    .map((slot) => {
      const creature = within(slot).queryByRole('img')
      return creature
        ? `${creature.getAttribute('aria-label')} ${slot.textContent.trim()}`.trim()
        : ''
    })
}

function getAdventurePanel() {
  return screen.getByRole('complementary', { name: 'UI' })
}

function getTownList() {
  return within(getAdventurePanel()).getByRole('list', { name: 'Towns' })
}

export function getTownInTownList(townName) {
  return within(getTownList()).getByRole('button', { name: townName })
}

export function isMarkedBuiltToday(town) {
  return town.getAttribute('aria-description') === 'Built today'
}

export function readTownList() {
  return within(getTownList())
    .queryAllByRole('button')
    .map((town) => town.getAttribute('aria-label'))
}

export function readSelectedTownInTownList() {
  return within(getTownList())
    .queryAllByRole('button', { pressed: true })
    .map((town) => town.getAttribute('aria-label'))
}

export function getTownInfoBox() {
  return screen.getByRole('region', { name: 'Town info' })
}

// The town box's Hall and Fort icons, by the building each shows, and the gold the town earns a day.
export function readTownBox(container) {
  const buildings = within(container).getByRole('group', { name: 'Buildings' })
  return {
    buildings: within(buildings)
      .getAllByRole('img')
      .map((icon) => icon.getAttribute('aria-label')),
    income: within(container).queryByLabelText('Daily income')?.textContent ?? null
  }
}

export function getHeroInfoBox() {
  return screen.getByRole('region', { name: 'Hero info' })
}

export function readSleepingHeroesInHeroList() {
  return within(getHeroList())
    .queryAllByRole('button', { description: /asleep/ })
    .map((portrait) => portrait.getAttribute('aria-label'))
}

export function getSleepHeroButton() {
  return screen.getByRole('button', { name: 'Sleep hero' })
}

export function getWakeHeroButton() {
  return screen.getByRole('button', { name: 'Wake hero' })
}

export function getNextHeroButton() {
  return screen.getByRole('button', { name: 'Next hero' })
}

export function getKingdomOverviewButton() {
  return screen.getByRole('button', { name: 'Kingdom overview' })
}

export function getQuestLogButton() {
  return screen.getByRole('button', { name: 'Quest log' })
}

export function queryQuestLog() {
  return screen.queryByRole('dialog', { name: 'Quest Log' })
}

export async function openQuestLog(user) {
  await user.click(getQuestLogButton())
  expect(queryQuestLog()).toBeTruthy()
}

export async function closeQuestLog(user) {
  await user.click(within(queryQuestLog()).getByRole('button', { name: 'Close' }))
}

function questLogRows() {
  return within(queryQuestLog()).getAllByRole('row')
}

export function readQuestLogNames() {
  return questLogRows().map((row) => within(row).getByRole('rowheader').textContent)
}

const questLogPictures = (row) => within(within(row).getByRole('cell')).getAllByRole('img')

// Per quest, what it wants, e.g. [['10 Pikemen'], ['Axe', 'Helm']].
export function readQuestLogWanted() {
  return questLogRows().map((row) =>
    questLogPictures(row).map((picture) => picture.getAttribute('aria-label'))
  )
}

export function readQuestLogCrossedOut() {
  return questLogRows()
    .flatMap(questLogPictures)
    .filter((picture) => picture.getAttribute('aria-description') === 'To be beaten')
    .map((picture) => picture.getAttribute('aria-label'))
}

export async function hoverInQuestLog(user, name) {
  await user.hover(within(queryQuestLog()).getByRole('img', { name }))
}

export async function hoverQuestGiverInQuestLog(user, name) {
  await user.hover(within(queryQuestLog()).getByText(name))
}

export async function clickQuestGiverInQuestLog(user, name) {
  await user.click(within(queryQuestLog()).getByText(name))
}

export async function clickWantedInQuestLog(user, name) {
  await user.click(within(queryQuestLog()).getByRole('img', { name }))
}

export function readQuestLogStatusBar() {
  return within(queryQuestLog()).getByRole('status', { name: 'Quest Log status' }).textContent
}

export function getSystemOptionsButton() {
  return screen.getByRole('button', { name: 'System options' })
}

export function queryHelpPopup(title) {
  return screen.queryByRole('tooltip', { name: title })
}

export function readHelpPopupTitle(title) {
  return within(screen.getByRole('tooltip', { name: title })).getByRole('heading').textContent
}

export function readHelpPopupText(title) {
  return screen.getByRole('tooltip', { name: title }).querySelector('p').textContent
}

export function readOnlyPopupLine() {
  return screen.getByRole('tooltip').querySelector('p').textContent
}

export function readMovementPointsOf(heroName) {
  const item = getHeroInHeroList(heroName).closest('li')
  const bar = within(item).getByRole('progressbar', { name: 'Movement points' })
  return { value: bar.getAttribute('aria-valuenow'), max: bar.getAttribute('aria-valuemax') }
}

export function expectMovementPoints(current, max = 1500) {
  const movementBar = within(getHeroList()).getByRole('progressbar', { name: 'Movement points' })
  expect({
    value: movementBar.getAttribute('aria-valuenow'),
    max: movementBar.getAttribute('aria-valuemax')
  }).toEqual({ value: String(current), max: String(max) })
}

// Each resource bar entry as the player reads it, e.g. 'Gold 100'.
export function getResourceBarItems() {
  const resourceBar = screen.getByRole('list', { name: 'Resources' })
  return within(resourceBar)
    .getAllByRole('listitem')
    .map((item) => item.textContent.replace(/\s+/g, ' ').trim())
}

export function getResourceInResourceBar(resourceName) {
  const resourceBar = screen.getByRole('list', { name: 'Resources' })
  return within(resourceBar)
    .getAllByRole('listitem')
    .find((item) => item.textContent.trim().startsWith(`${resourceName} `))
}

export function getDateInResourceBar() {
  return screen.getByText(/^Month: \d+, Week: \d+, Day: \d+$/)
}

export function expectResourceTotal(resourceName, amount) {
  expect(getResourceBarItems()).toContain(`${resourceName} ${amount}`)
}

export function getInteractionModal() {
  return document.querySelector('interaction-modal, .interaction-modal')
}

export function getInteractionModalMessage() {
  return getInteractionModal()?.querySelector('.interaction-modal__message') ?? null
}

export function getInteractionModalOkButton() {
  return getInteractionModal()?.querySelector('.interaction-modal__ok-button') ?? null
}

export function expectInteractionModalOpen(messageIncludes = null) {
  const modal = getInteractionModal()
  expect(modal).toBeTruthy()

  if (messageIncludes !== null) {
    expect(getInteractionModalMessage()?.textContent ?? '').toContain(messageIncludes)
  }

  return modal
}

export function readMessageTitle() {
  const title = getInteractionModal()?.querySelector('.interaction-modal__title')
  return title && !title.hidden ? title.textContent : null
}

export function readMessage() {
  return getInteractionModalMessage()?.textContent ?? null
}

// The lines under the open message's text, such as the question it asks.
export function readMessageDetails() {
  return [...(getInteractionModal()?.querySelectorAll('.interaction-modal__detail') ?? [])].map(
    (line) => line.textContent
  )
}

// What the open message gives, as the player reads it under its pictures, e.g. ['3 Ore'] or
// ['+1 Attack'] or ['Basic Archery'].
export function readMessageRewards() {
  return within(getInteractionModal())
    .queryAllByRole('img', { name: /^([+-]?\d+|Basic) / })
    .map((picture) => picture.getAttribute('aria-label'))
}

// The pictures the open message shows under its text, by the names under them, e.g. ['Spell Book'].
export function readMessagePictures() {
  return within(getInteractionModal())
    .queryAllByRole('img')
    .map((picture) => picture.getAttribute('aria-label'))
}

// The bonuses the open message lets the player pick from, e.g. ['+2 Attack', '+2 Defense'].
export function readMessageChoices() {
  return within(getInteractionModal())
    .queryAllByRole('button', { name: /^\+\d+ / })
    .map((button) => button.getAttribute('aria-label'))
}

export function readMessageButtons() {
  return within(getInteractionModal())
    .getAllByRole('button')
    .map((button) => button.getAttribute('aria-label'))
}

export async function pickInMessage(user, choice) {
  const modal = getInteractionModal()
  await user.click(within(modal).getByRole('button', { name: choice }))
  await user.click(within(modal).getByRole('button', { name: 'OK' }))
}

export async function answerMessage(user, answer) {
  await user.click(within(getInteractionModal()).getByRole('button', { name: answer }))
}

export async function cancelMessage(user) {
  await user.click(within(getInteractionModal()).getByRole('button', { name: 'Cancel' }))
}

export function expectInteractionModalClosed() {
  expect(getInteractionModal()).toBeFalsy()
}

// A hero the scenario leaves unnamed is called 'Hero'.
export function queryLevelUpPopup(heroName = 'Hero') {
  return screen.queryByRole('dialog', { name: `${heroName} has gained a level.` })
}

function levelUpSkillButtons(heroName) {
  const popup = queryLevelUpPopup(heroName)
  expect(popup).toBeTruthy()
  return within(popup)
    .queryAllByRole('button')
    .filter((button) => button.getAttribute('aria-label') !== 'OK')
}

export function readLevelUpSkillOffers(heroName) {
  return levelUpSkillButtons(heroName).map((button) => button.getAttribute('aria-label'))
}

export function readPickedLevelUpSkills(heroName) {
  return levelUpSkillButtons(heroName)
    .filter((button) => button.getAttribute('aria-pressed') === 'true')
    .map((button) => button.getAttribute('aria-label'))
}

export async function closeLevelUpPopup(user, heroName = 'Hero') {
  const [firstOffer] = readLevelUpSkillOffers(heroName)
  if (firstOffer && readPickedLevelUpSkills(heroName).length === 0) {
    await pickLevelUpSkill(user, heroName, firstOffer)
  }
  await closeInteractionModal(user)
}

export async function pickLevelUpSkill(user, heroName, levelAndSkill) {
  const popup = queryLevelUpPopup(heroName)
  await user.click(within(popup).getByRole('button', { name: levelAndSkill }))
}

export function queryQuestion(title) {
  return screen.queryByRole('dialog', { name: title })
}

export async function answerQuestion(user, title, answer) {
  const question = queryQuestion(title)
  expect(question).toBeTruthy()
  await user.click(within(question).getByRole('button', { name: answer }))
}

// The browser moves the focus to an opened message's OK; jsdom doesn't.
export async function pressEnterOnMessage(user) {
  within(getInteractionModal()).getByRole('button', { name: 'OK' }).focus()
  await user.keyboard('{Enter}')
}

export async function closeInteractionModal(user) {
  const okButton = getInteractionModalOkButton()
  expect(okButton).toBeTruthy()
  await user.click(okButton)
}

export function getMoveButton() {
  return screen.getByRole('button', { name: 'Move hero' })
}

export function getEndTurnButton() {
  return screen.getByRole('button', { name: 'End turn' })
}

export const END_TURN_REMINDER =
  'One or more heroes may still move, are you sure you want to end your turn?'

export async function clickEndTurnButton(user) {
  const endTurnButton = getEndTurnButton()
  expect(endTurnButton).toBeTruthy()
  await user.click(endTurnButton)
}

// Ends the turn, answering Yes when the game reminds the player that heroes may still move.
export async function clickEndTurn(user) {
  await clickEndTurnButton(user)
  if (readMessage() === END_TURN_REMINDER) {
    await answerMessage(user, 'Yes')
    // jsdom puts Yes at (0, 0), on the map's edge, and the map would scroll from under the pointer
    // left there once the question closes; a player's pointer is on Yes, in the middle of the map.
    fireEvent.mouseLeave(document.querySelector('.viewport'))
  }
}

export function querySystemOptions() {
  return screen.queryByRole('dialog', { name: 'System options' })
}

export async function openSystemOptions(user) {
  await user.click(screen.getByRole('button', { name: 'System options' }))
  const systemOptions = querySystemOptions()
  expect(systemOptions).toBeTruthy()
  return systemOptions
}

export async function clickRestartScenario(user) {
  const systemOptions = await openSystemOptions(user)
  await user.click(within(systemOptions).getByRole('button', { name: 'Restart Scenario' }))
}

export async function restartScenario(user) {
  await clickRestartScenario(user)
  await answerMessage(user, 'Yes')
}

export function queryMusicVolume() {
  return within(querySystemOptions()).queryByRole('slider', { name: 'Music Volume' })
}

export function queryMusicButton() {
  return within(querySystemOptions()).queryByRole('button', { name: /^Music:/ })
}

export function readMusicVolume() {
  return queryMusicVolume().getAttribute('aria-valuetext')
}

export function expectCalendarDate({ month, week, day }) {
  expect(screen.getByText(`Month: ${month}, Week: ${week}, Day: ${day}`)).toBeTruthy()
}

export async function endTurns(user, count) {
  for (let turn = 0; turn < count; turn += 1) {
    await clickEndTurn(user)
    const okButton = getInteractionModalOkButton()
    if (okButton) {
      await user.click(okButton)
    }
  }
}

export function getTreasureChestDialog() {
  return screen.getByRole('dialog', { name: 'Chest' })
}

// The rewards the chest dialog offers, as the player reads them, e.g. ['1500 gold', '1000 experience'].
export function readTreasureChestChoices() {
  return within(getTreasureChestDialog())
    .getAllByRole('button', { name: /gold$|experience$/ })
    .map((button) => button.getAttribute('aria-label'))
}

export async function takeFromTreasureChestDialog(user, choice) {
  const dialog = getTreasureChestDialog()
  await user.click(within(dialog).getByRole('button', { name: new RegExp(`${choice}$`) }))
  await user.click(within(dialog).getByRole('button', { name: 'OK' }))
}

// Walks the hero up to the chest, picks 'gold' or 'experience' and confirms with OK.
export async function takeFromTreasureChest(user, { x, y }, choice) {
  confirmTileClickByDispatch(x, y)
  await flushMicrotasks()
  await takeFromTreasureChestDialog(user, choice)
}

// Each skill is an icon named for screen readers, with its value under it.
export function readPrimarySkills(container) {
  const list = within(container).getByRole('list', { name: 'Primary skills' })
  return within(list)
    .getAllByRole('listitem')
    .map((item) =>
      `${within(item).getByRole('img').getAttribute('aria-label')} ${item.textContent.trim()}`.trim()
    )
}

export function expectStatusBarText(text) {
  expect(screen.getByRole('status', { name: 'Status bar' }).textContent).toBe(text)
}

export function queryFoundResourcesBox() {
  return screen.queryByRole('region', { name: 'Resources found' })
}

// Each resource the info box shows as found, e.g. 'Gold 100'.
export function readFoundResources() {
  const box = screen.getByRole('region', { name: 'Resources found' })
  return within(box)
    .getAllByRole('listitem')
    .map((item) => {
      const picture = within(item).getByRole('img')
      return `${picture.getAttribute('aria-label')} ${item.textContent.trim()}`
    })
}

export function queryCapturedMineBox() {
  return screen.queryByRole('region', { name: 'Mine captured' })
}

// The captured mine's name and its daily income, e.g. { name: 'Gold Mine', income: 'Gold 1000 per day' }.
export function readCapturedMine() {
  const box = screen.getByRole('region', { name: 'Mine captured' })
  const income = within(box).getByRole('listitem')
  const picture = within(income).getByRole('img')
  return {
    name: within(box).getByRole('heading').textContent,
    income: `${picture.getAttribute('aria-label')} ${income.textContent.trim()}`
  }
}

export function getDateBox() {
  return screen.getByRole('region', { name: 'Date' })
}

export function queryDateBox() {
  return screen.queryByRole('region', { name: 'Date' })
}

// The date the info box shows and the name of its picture, e.g. { text: 'Day 2', picture: 'Sunrise' }.
export function readDateBox() {
  const box = getDateBox()
  return {
    text: within(box).getByRole('heading').textContent,
    picture: within(box).getByRole('img').getAttribute('aria-label')
  }
}

// The info box during another player's turn, e.g.
// { name: "Blue player's turn", pictures: ['Blue player flag', 'Hourglass'] }.
export function readTurnBox() {
  const box = screen.getByRole('region', { name: /player's turn$/ })
  return {
    name: box.getAttribute('aria-label'),
    pictures: within(box)
      .getAllByRole('img')
      .map((picture) => picture.getAttribute('aria-label'))
  }
}

export function getKingdomOverview() {
  return screen.getByRole('region', { name: 'Kingdom overview' })
}

export function queryKingdomOverview() {
  return screen.queryByRole('region', { name: 'Kingdom overview' })
}

// The number of the player's towns under each hall, e.g. { 'Village Hall': 1, 'Town Hall': 0, ... }.
export function readKingdomOverviewHalls() {
  const halls = within(getKingdomOverview()).getByRole('list', { name: 'Towns by hall' })
  return Object.fromEntries(
    within(halls)
      .getAllByRole('listitem')
      .map((item) => [
        within(item).getByRole('img').getAttribute('aria-label'),
        Number(item.textContent.trim())
      ])
  )
}

// The flags in the overview's Allies and Enemies rows, by the player each stands for.
export function readKingdomOverviewFlags() {
  const overview = getKingdomOverview()
  const flagsIn = (name) =>
    within(within(overview).getByRole('list', { name }))
      .queryAllByRole('img')
      .map((flag) => flag.getAttribute('aria-label'))
  return { allies: flagsIn('Allies'), enemies: flagsIn('Enemies') }
}

export function queryInfoBoxHelpPopup() {
  return screen.queryByRole('tooltip', { name: 'Status Window' })
}

// The popup's highlighted title and the text under it.
export function readInfoBoxHelpPopup() {
  const popup = screen.getByRole('tooltip', { name: 'Status Window' })
  return {
    title: within(popup).getByRole('heading').textContent,
    text: popup.querySelector('p').textContent
  }
}

// The point the popup is centred on, in screen pixels.
export function readInfoBoxHelpPopupPosition() {
  const popup = screen.getByRole('tooltip', { name: 'Status Window' })
  const { width, height } = popup.getBoundingClientRect()
  return {
    left: Number.parseFloat(popup.style.left) + width / 2,
    top: Number.parseFloat(popup.style.top) + height / 2
  }
}

function getInfoBoxArmySlots() {
  const infoBox = screen.getByRole('region', { name: /^(Hero|Town) info$/ })
  const army = within(infoBox).getByRole('list', { name: /^(Army|Garrison)$/ })
  return [...army.children]
}

// Slots count from 1, as the player sees them from the left.
export async function clickInfoBoxArmySlot(user, slot) {
  await user.click(getInfoBoxArmySlots()[slot - 1])
}

export async function shiftClickInfoBoxArmySlot(user, slot) {
  await shiftClick(user, getInfoBoxArmySlots()[slot - 1])
}

export async function holdRightButtonOnInfoBoxArmySlot(user, slot) {
  await user.pointer({ keys: '[MouseRight>]', target: getInfoBoxArmySlots()[slot - 1] })
}

export async function hoverInfoBoxArmySlot(user, slot) {
  await user.hover(getInfoBoxArmySlots()[slot - 1])
}

export function readInfoBoxArmy() {
  const infoBox = screen.getByRole('region', { name: /^(Hero|Town) info$/ })
  return readArmySlots(infoBox, /^(Army|Garrison)$/)
}

export function readInfoBoxSelectedSlot() {
  const index = getInfoBoxArmySlots().findIndex(
    (slot) => slot.getAttribute('aria-current') === 'true'
  )
  return index >= 0 ? index + 1 : null
}

// Morale and luck as "<name> <value>", e.g. ['Morale +1', 'Luck 0'].
export function readMoraleAndLuck(container) {
  return ['Morale', 'Luck'].map((name) => {
    const box = within(container).getByRole('group', { name })
    return `${name} ${box.textContent.trim()}`
  })
}

export function showsMoraleOrLuck(container) {
  return ['Morale', 'Luck'].some((name) => within(container).queryByRole('group', { name }))
}

export function showsSpellPoints(container) {
  return within(container).queryByRole('group', { name: 'Spell points' }) !== null
}

// The hero's spell points as the box shows them, e.g. '20'.
export function readSpellPoints(container) {
  return within(container).getByRole('group', { name: 'Spell points' }).textContent.trim()
}

// The spell points bar beside the hero's portrait: how far it is filled, out of its full length.
export function readHeroListSpellPoints() {
  const bar = within(getHeroList()).getByRole('progressbar', { name: 'Spell points' })
  return { value: bar.getAttribute('aria-valuenow'), max: bar.getAttribute('aria-valuemax') }
}

// The window the game ends with, 'Victorious' or 'Defeated'.
export function queryGameEndWindow(name) {
  return screen.queryByRole('dialog', { name })
}

export function readGameEndWindowText(name) {
  return queryGameEndWindow(name)?.querySelector('.game-end__text')?.textContent ?? null
}

export function readGameEndScore(name) {
  const window = queryGameEndWindow(name)
  if (!window) {
    return null
  }
  const labels = within(window).queryAllByRole('term')
  if (labels.length === 0) {
    return null
  }
  const values = within(window).queryAllByRole('definition')
  return Object.fromEntries(
    labels.map((label, index) => [label.textContent, values[index]?.textContent])
  )
}

export async function restartGame(user, name) {
  await user.click(within(queryGameEndWindow(name)).getByRole('button', { name: 'Restart' }))
}

export function queryAdventureOptions() {
  return screen.queryByRole('dialog', { name: 'Adventure Options' })
}

export async function openAdventureOptions(user) {
  await user.click(screen.getByRole('button', { name: 'Adventure options' }))
  const adventureOptions = queryAdventureOptions()
  expect(adventureOptions).toBeTruthy()
  return adventureOptions
}

// [{ name: 'View World', disabled: true }, ...] in the window's order.
export function readAdventureOptionsButtons() {
  return within(queryAdventureOptions())
    .getAllByRole('button')
    .map((button) => ({ name: button.getAttribute('aria-label'), disabled: button.disabled }))
}

export async function closeAdventureOptions(user) {
  await user.click(within(queryAdventureOptions()).getByRole('button', { name: 'Okay' }))
}

export function queryScenarioInfo() {
  return screen.queryByRole('dialog', { name: 'Scenario Information' })
}

export async function openScenarioInfo(user) {
  const adventureOptions = await openAdventureOptions(user)
  await user.click(within(adventureOptions).getByRole('button', { name: 'View Scenario Info' }))
  const scenarioInfo = queryScenarioInfo()
  expect(scenarioInfo).toBeTruthy()
  return scenarioInfo
}

export async function dig(user) {
  const adventureOptions = await openAdventureOptions(user)
  await user.click(within(adventureOptions).getByRole('button', { name: 'Dig' }))
}

export function queryPuzzleMap() {
  return screen.queryByRole('dialog', { name: 'Puzzle Map' })
}

export async function openPuzzleMap(user) {
  const adventureOptions = await openAdventureOptions(user)
  await user.click(within(adventureOptions).getByRole('button', { name: 'View Puzzle' }))
  expect(queryPuzzleMap()).toBeTruthy()
}

export async function closePuzzleMap(user) {
  await user.click(within(queryPuzzleMap()).getByRole('button', { name: 'Okay' }))
}

const PUZZLE_PIECES = 48

export function readUncoveredPieces() {
  return PUZZLE_PIECES - queryPuzzleMap().querySelectorAll('.puzzle-map__piece').length
}

// The terrain of the tile the cross stands on, or null while no cross shows.
export function readGrailTerrain() {
  const cross = within(queryPuzzleMap()).queryByRole('img', { name: 'The Grail is buried here' })
  const terrainClass = [...(cross?.parentElement.classList ?? [])].find((name) =>
    name.startsWith('terrain-tile--')
  )
  return terrainClass?.replace('terrain-tile--', '') ?? null
}

export async function clickBackInScenarioInfo(user) {
  await user.click(within(queryScenarioInfo()).getByRole('button', { name: 'Back' }))
}

const flagNames = (container) =>
  [...container.querySelectorAll('[role="img"][aria-label$="player flag"]')].map((flag) =>
    flag.getAttribute('aria-label')
  )

const SCENARIO_INFO_FIELDS = {
  'Scenario Name:': 'name',
  'Scenario Description:': 'description',
  'Victory Condition:': 'victory',
  'Loss Condition:': 'loss',
  'Map Diff:': 'mapDifficulty',
  'Rating:': 'rating'
}

// { name, mapSize: '36x36', mapSizeLetter: 'S', description, victory, loss, allies: ['Red player
// flag'], enemies, mapDifficulty, playerDifficulty, rating }
export function readScenarioInfo() {
  const info = queryScenarioInfo()
  const read = {}
  for (const term of within(info).getAllByRole('term')) {
    const definition = term.nextElementSibling
    const label = term.textContent.trim()
    if (label === 'Allies:' || label === 'Enemies:') {
      read[label === 'Allies:' ? 'allies' : 'enemies'] = flagNames(definition)
    } else if (SCENARIO_INFO_FIELDS[label]) {
      read[SCENARIO_INFO_FIELDS[label]] = definition.textContent.replace(/\s+/g, ' ').trim()
    }
  }
  read.playerDifficulty =
    info.querySelector('[role="img"][aria-current="true"]')?.getAttribute('aria-label') ?? null
  const mapSize = info.querySelector('[aria-label="Map size"]')
  read.mapSize = mapSize?.querySelector('.scenario-info__map-size-tiles')?.textContent ?? ''
  read.mapSizeLetter = mapSize?.querySelector('.scenario-info__map-size-letter')?.textContent ?? ''
  return read
}

// [{ flag: 'Red player flag', name: 'Player', town: 'Castle', hero: 'Lord Haart' }, ...]
export function readScenarioInfoPlayers() {
  const players = within(queryScenarioInfo()).getByRole('table', { name: 'Players' })
  const text = (row, selector) => row.querySelector(selector)?.textContent.trim() ?? ''
  return [...players.querySelectorAll('tbody tr')].map((row) => ({
    flag: flagNames(row)[0] ?? null,
    name: text(row, '.scenario-info__player-name'),
    town: text(row, '.scenario-info__town-name'),
    hero: text(row, '.scenario-info__hero-name')
  }))
}

export function queryHillFort() {
  return screen.queryByRole('dialog', { name: 'Hill Fort' })
}

function getHillFort() {
  return screen.getByRole('dialog', { name: 'Hill Fort' })
}

export function readHillFortTitle() {
  return within(getHillFort()).getByRole('heading').textContent
}

export function readHillFortHero() {
  return within(getHillFort())
    .getByRole('img', { name: /portrait$/ })
    .getAttribute('aria-label')
    .replace(/ portrait$/, '')
}

export function readHillFortArmy() {
  return readArmySlots(getHillFort(), 'Army')
}

function readCostBoxes(list) {
  return within(list)
    .getAllByRole('listitem')
    .map((box) => box.getAttribute('aria-label'))
    .filter(Boolean)
}

// Per army slot, what its upgrade costs as "<resource> <amount>" boxes, e.g. ['Gold 1000', 'Crystal 1'].
export function readHillFortCosts() {
  const costs = within(getHillFort()).getByRole('list', { name: 'Upgrade costs' })
  return [...costs.children].map((slot) => readCostBoxes(slot.querySelector('ul')))
}

export function readHillFortTotal() {
  return readCostBoxes(within(getHillFort()).getByRole('list', { name: 'Total cost' }))
}

export function readHillFortStatus() {
  return within(getHillFort()).getByRole('status').textContent
}

function getUpgradeButtons() {
  const buttons = within(getHillFort()).getByRole('list', { name: 'Upgrade buttons' })
  return within(buttons).getAllByRole('button')
}

// Per army slot, its button's name, e.g. ['Upgrade', 'Upgraded (disabled)', '(disabled)'].
export function readHillFortButtons() {
  return getUpgradeButtons().map((button) =>
    [button.getAttribute('aria-label'), button.disabled ? '(disabled)' : '']
      .filter(Boolean)
      .join(' ')
  )
}

export async function hoverUpgradeButton(user, slot) {
  await user.hover(getUpgradeButtons()[slot - 1])
}

export async function upgradeSlot(user, slot) {
  await user.click(getUpgradeButtons()[slot - 1])
}

export async function upgradeAll(user) {
  await user.click(within(getHillFort()).getByRole('button', { name: 'Upgrade All Creatures' }))
}

export async function closeHillFort(user) {
  await user.click(within(getHillFort()).getByRole('button', { name: 'OK' }))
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

export function queryAltar() {
  return screen.queryByRole('dialog', { name: 'Altar of Sacrifice' })
}

function getAltar() {
  return screen.getByRole('dialog', { name: 'Altar of Sacrifice' })
}

const HERO_SIDE = /'s Artifacts$/
const ALTAR_SIDE = 'Altar'

function getAltarArtifacts(side) {
  return within(within(getAltar()).getByRole('list', { name: side })).queryAllByRole('button')
}

const readAltarArtifacts = (side) =>
  getAltarArtifacts(side).map((button) => button.getAttribute('aria-label'))

// The hero's artifacts as "<artifact>, <experience> exp", the worn ones first.
export function readArtifactsBesideAltar() {
  return readAltarArtifacts(HERO_SIDE)
}

export function readArtifactsOnAltar() {
  return readAltarArtifacts(ALTAR_SIDE)
}

function getAltarArtifact(side, name) {
  return getAltarArtifacts(side).find((button) =>
    button.getAttribute('aria-label').startsWith(name)
  )
}

export async function putOnAltar(user, name) {
  await user.click(getAltarArtifact(HERO_SIDE, name))
}

export async function takeOffAltar(user, name) {
  await user.click(getAltarArtifact(ALTAR_SIDE, name))
}

export async function holdRightButtonOnArtifactBesideAltar(user, name) {
  await user.pointer({ keys: '[MouseRight>]', target: getAltarArtifact(HERO_SIDE, name) })
}

export async function pressArtifactBesideAltar(user, name) {
  await user.pointer({ keys: '[TouchA>]', target: getAltarArtifact(HERO_SIDE, name) })
}

export async function liftFinger(user) {
  await user.pointer({ keys: '[/TouchA]' })
}

const CREATURES_BESIDE_ALTAR = /'s Creatures$/

function getAltarStacks(side) {
  return within(within(getAltar()).getByRole('list', { name: side })).queryAllByRole('button')
}

const readAltarStacks = (side) =>
  getAltarStacks(side).map((button) => button.getAttribute('aria-label'))

// The hero's stacks as "<creatures> <count>".
export function readCreaturesBesideAltar() {
  return readAltarStacks(CREATURES_BESIDE_ALTAR)
}

// The stacks on the altar as "<creatures> <count>, <experience> exp".
export function readCreaturesOnAltar() {
  return readAltarStacks(ALTAR_SIDE)
}

function getStackAtAltar(name) {
  return [...getAltarStacks(CREATURES_BESIDE_ALTAR), ...getAltarStacks(ALTAR_SIDE)].find((button) =>
    button.getAttribute('aria-label').startsWith(name)
  )
}

export async function pickStackAtAltar(user, name) {
  await user.click(getStackAtAltar(name))
}

export async function putCreaturesOnAltar(user, name, count) {
  await pickStackAtAltar(user, name)
  fireEvent.input(within(getAltar()).getByRole('slider', { name: `Sacrifice ${name}` }), {
    target: { value: String(count) }
  })
}

export async function holdRightButtonOnStackAtAltar(user, name) {
  await user.pointer({ keys: '[MouseRight>]', target: getStackAtAltar(name) })
}

export async function pressStackAtAltar(user, name) {
  await user.pointer({ keys: '[TouchA>]', target: getStackAtAltar(name) })
}

export function queryAltarButton(name) {
  return within(getAltar()).queryByRole('button', { name })
}

export function readAltarTotal() {
  return within(getAltar()).getByLabelText('Total experience on the Altar').textContent
}

export function readExperienceToNextLevelAtAltar() {
  return within(getAltar()).getByLabelText('Experience needed to reach next level').textContent
}

export function getAltarButton(name) {
  return within(getAltar()).getByRole('button', { name })
}

export async function clickAltarButton(user, name) {
  await user.click(getAltarButton(name))
}
