// The battle screen in behavior tests: the hexes and the stacks on them, moving and attacking,
// the combat bar, the results window and the retreat and surrender dialogs.

import { screen, within } from '@testing-library/dom'
import { expect } from 'vitest'

import { attackMonsterAt } from './adventure-map.utils.js'
import { readMoraleAndLuck } from './adventure-panels.utils.js'
import { setupMovementBehaviorApp, waitMs } from './app.utils.js'
import { loadAppStyles } from './app-styles.js'
import { clickSpell, readSpellBookSpellPoints } from './spell-book.utils.js'

// Every damage roll comes out at the bottom of its range.
export const LOWEST_ROLLS = () => 0

function battleAppConfig({ random, battleStepDelayMs, appConfig }) {
  return {
    random,
    fadeOutMsByKind: { MONSTER: 0 },
    ...(battleStepDelayMs === undefined ? {} : { battleStepDelayMs }),
    ...appConfig
  }
}

const isEnemy = ({ kind, owner }) =>
  kind === 'MONSTER' ||
  kind === 'GARRISON' ||
  (kind === 'HERO' && owner !== undefined && owner !== 'red')

// Starts the app on `scenario` and attacks its monster, garrison or enemy hero, so the battle screen is open. Damage
// rolls are the lowest unless `random` says otherwise, and a beaten monster leaves the map at once.
// `beforeAttack` plays the map first, with the app.
export async function startBattle(
  scenario,
  {
    random = LOWEST_ROLLS,
    battleStepDelayMs,
    appConfig = {},
    eventLog,
    envWindow,
    withStyles,
    beforeAttack
  } = {}
) {
  const loadGameOptions = scenario.build()
  const app = await setupMovementBehaviorApp({
    loadGameOptions,
    eventLog,
    envWindow,
    appConfig: battleAppConfig({ random, battleStepDelayMs, appConfig })
  })
  if (withStyles) {
    await loadAppStyles()
  }

  await beforeAttack?.(app)
  const { tile } = loadGameOptions.entities.find(isEnemy)
  await attackMonsterAt(tile.x, tile.y)
  return app
}

// For tests that read the battle screen's layout or cursors, which need the app's styles.
export const startBattleWithStyles = (scenario, options) =>
  startBattle(scenario, { ...options, withStyles: true })

// Opens the app again on the same saved session, as a page reload does.
export async function reloadBattle(
  scenario,
  { random = LOWEST_ROLLS, eventLog, appConfig = {} } = {}
) {
  const app = await setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    eventLog,
    appConfig: battleAppConfig({ random, appConfig })
  })
  return app
}

export function queryBattleScreen() {
  return screen.queryByRole('dialog', { name: 'Battle' })
}

export function getBattleScreen() {
  const battleScreen = queryBattleScreen()
  expect(battleScreen).toBeTruthy()
  return battleScreen
}

export function getBattlefield() {
  return within(getBattleScreen()).getByRole('grid', { name: 'Battlefield' })
}

// Every creature stack on the battlefield as "<name> <count>" with its hex, rows and columns
// counted from 1 as players would: row 1 at the top, column 1 on the attacker's side.
// Columns 0 and 16 are the edge columns past each side, where only back halves stand.
// A dead stack reads "Dead <name>" with no count; a living stack may stand on it. The back half
// of a double-wide creature reads "<name> (back half)".
export function readBattleStacks() {
  return within(getBattlefield())
    .queryAllByRole('img')
    .filter(
      (image) =>
        image.closest('[role="gridcell"]') &&
        !image.closest(BATTLE_EFFECT) &&
        !image.closest(BATTLE_WALL) &&
        !image.closest(BATTLE_MOAT) &&
        !image.closest(BATTLE_GAP) &&
        !image.closest(BATTLE_TOWER)
    )
    .map((creature) => ({
      stack: describeBattleStack(creature),
      ...readHexPosition(creature.closest('[role="gridcell"]'))
    }))
}

function describeBattleStack(creature) {
  return `${creature.getAttribute('aria-label')} ${creature.parentElement.textContent.trim()}`.trim()
}

function readHexPosition(hex) {
  return {
    row: Number(hex.closest('[role="row"]').getAttribute('aria-rowindex')),
    column: Number(hex.getAttribute('aria-colindex')) - 1
  }
}

export function getBattleHex(row, column) {
  const rowElement = within(getBattlefield())
    .getAllByRole('row')
    .find((element) => element.getAttribute('aria-rowindex') === String(row))
  return within(rowElement)
    .getAllByRole('gridcell')
    .find((hex) => hex.getAttribute('aria-colindex') === String(column + 1))
}

export const isBattleStackTurnedToStone = (row, column) =>
  Boolean(getBattleHex(row, column).querySelector('.battle-stack--petrified'))

const BATTLE_EFFECT = '.battle-effect'
const BATTLE_WALL = '.battlefield__wall'
const BATTLE_MOAT = '.battlefield__moat'
const BATTLE_GAP = '.battlefield__gap'
const BATTLE_OBSTACLE = '.battlefield__obstacle'
const BATTLE_CATAPULT = '.battle-catapult'
const BATTLE_TOWER = '.battlefield__tower'
const WALL_HIT = '.battle-wall-hit'

// The hex the attacker's catapult stands on, its front half's; null when it has none.
export function readBattleCatapult() {
  const catapult = getBattlefield().querySelector(BATTLE_CATAPULT)
  return catapult ? readHexPosition(catapult.closest('[role="gridcell"]')) : null
}

// "Catapult", or "Destroyed Catapult" once it is a wreck; null when the battle has none.
export function readBattleCatapultPicture() {
  const catapult = getBattlefield().querySelector(BATTLE_CATAPULT)
  return catapult ? catapult.closest('[role="img"]').getAttribute('aria-label') : null
}

// The siege's arrow towers, by name, where they stand: "Keep", "Upper Tower", "Lower Tower".
export function readBattleTowers() {
  return [...getBattlefield().querySelectorAll(BATTLE_TOWER)].map((tower) => ({
    tower: tower.getAttribute('aria-label'),
    ...readHexPosition(tower.closest('[role="gridcell"]'))
  }))
}

// A tower's picture by its name as it reads: "Keep", "Damaged Upper Tower", "Destroyed Lower Tower".
export function getBattleTower(name) {
  return within(getBattlefield()).getByRole('img', { name })
}

// The tower whose turn the player plays: "Keep", "Upper Tower", "Lower Tower", or null.
export function readActiveTower() {
  const active = getBattlefield().querySelector(`${BATTLE_TOWER}[aria-current="true"]`)
  return active ? active.getAttribute('aria-label') : null
}

export async function clickBattleTower(user, name) {
  await user.click(getBattleTower(name))
  await waitMs()
}

export async function hoverBattleTower(user, name) {
  await user.hover(getBattleTower(name))
}

// The arrows in flight, by the tower they come from: "Keep arrow".
export const readTowerArrows = () =>
  within(getBattlefield())
    .queryAllByRole('img', { name: / arrow$/ })
    .map((arrow) => arrow.getAttribute('aria-label'))

export const countCatapultStones = () =>
  within(getBattlefield()).queryAllByRole('img', { name: 'Catapult stone' }).length

// Where a catapult stone landed and what it did: "Stone hit: damaged", "Stone hit: destroyed" or
// "Stone hit: no damage".
export function readWallHits() {
  return [...getBattlefield().querySelectorAll(WALL_HIT)].map((hit) => ({
    hit: hit.getAttribute('aria-label'),
    ...readHexPosition(hit.closest('[role="gridcell"]'))
  }))
}

// The walls of a siege, hex by hex: "Wall", "Damaged wall" or "Destroyed wall", and the
// drawbridge as "Drawbridge, shut", "Drawbridge, open", "Damaged drawbridge, shut" or
// "Destroyed drawbridge".
export function readBattleWalls() {
  return [...getBattlefield().querySelectorAll(BATTLE_WALL)].map((wall) => ({
    wall: wall.getAttribute('aria-label'),
    ...readHexPosition(wall.closest('[role="gridcell"]'))
  }))
}

export function readBattleObstacles() {
  return [...getBattlefield().querySelectorAll(BATTLE_OBSTACLE)].map((obstacle) =>
    readHexPosition(obstacle.closest('[role="gridcell"]'))
  )
}

export function readBattleMoat() {
  return [...getBattlefield().querySelectorAll(BATTLE_MOAT)].map((moat) =>
    readHexPosition(moat.closest('[role="gridcell"]'))
  )
}

export function readBattleGap() {
  return [...getBattlefield().querySelectorAll(BATTLE_GAP)].map((gap) =>
    readHexPosition(gap.closest('[role="gridcell"]'))
  )
}

// The pictures shown over a stack as its morale or luck takes effect: "Good morale", "Bad morale"
// or "Good luck", with the hex of the stack it is over.
export function readBattleEffects() {
  return [...getBattlefield().querySelectorAll(BATTLE_EFFECT)].map((effect) => ({
    effect: effect.getAttribute('aria-label'),
    ...readHexPosition(effect.closest('[role="gridcell"]'))
  }))
}

// The bolts a chain spell draws from one stack to the next, named after the spell.
export function readSpellBolts() {
  return within(getBattlefield())
    .queryAllByRole('img', { name: /bolt$/ })
    .map((bolt) => bolt.getAttribute('aria-label'))
}

export function readActiveStack() {
  const active = within(getBattlefield()).getAllByRole('img', { current: true })
  expect(active).toHaveLength(1)
  const [creature] = active
  return {
    stack: describeBattleStack(creature),
    ...readHexPosition(creature.closest('[role="gridcell"]'))
  }
}

export function readReachableHexes() {
  return within(getBattlefield())
    .getAllByRole('gridcell')
    .filter((hex) => hex.getAttribute('aria-disabled') !== 'true')
    .map(readHexPosition)
}

export function isBattleHexReachable(row, column) {
  return getBattleHex(row, column).getAttribute('aria-disabled') !== 'true'
}

export async function clickBattleHex(user, row, column) {
  await user.click(getBattleHex(row, column))
}

export async function moveActiveStackTo(user, row, column) {
  await clickBattleHex(user, row, column)
  await waitMs()
}

export async function shootAt(user, row, column) {
  await clickBattleHex(user, row, column)
  await waitMs()
}

export async function rightClickBattleHex(user, row, column) {
  await user.pointer({ keys: '[MouseRight]', target: getBattleHex(row, column) })
}

export async function holdRightButtonOnBattleHex(user, row, column) {
  await user.pointer({ keys: '[MouseRight>]', target: getBattleHex(row, column) })
}

// A finger held still on the hex long enough to open the creature window.
export async function longPressBattleHex(user, row, column, longPressMs = 500) {
  await user.pointer({ keys: '[TouchA>]', target: getBattleHex(row, column) })
  await waitMs(longPressMs + 10)
}

export async function hoverBattleHex(user, row, column) {
  await user.hover(getBattleHex(row, column))
}

// The hexes drawn lit up as under the mouse, with the bright outline of the app's stylesheet;
// needs `loadAppStyles()`.
const HIGHLIGHT_OUTLINE = "stroke='rgba(255,236,120,0.95)'"

export function readHighlightedBattleHexes() {
  return within(getBattlefield())
    .getAllByRole('gridcell')
    .filter((hex) => window.getComputedStyle(hex).backgroundImage.includes(HIGHLIGHT_OUTLINE))
    .map(readHexPosition)
}

// The stacks drawn glowing as the spell being aimed would hit them, with the glow of the app's
// stylesheet; needs `loadAppStyles()`.
const SPELL_TARGET_GLOW = 'rgba(255, 140, 40, 0.9)'

export function readStacksGlowingForSpell() {
  return readBattleStacks().filter(({ row, column }) =>
    [...getBattleHex(row, column).querySelectorAll('.battle-stack__creature')].some((creature) =>
      window.getComputedStyle(creature).boxShadow.includes(SPELL_TARGET_GLOW)
    )
  )
}

export function getBattleStatusBarText() {
  return within(getBattleScreen()).getByRole('status', { name: 'Battle status bar' }).textContent
}

// jsdom lays nothing out, so the hex gets a size to point within.
const HEX_SIZE = { width: 40, height: 46 }
const POINTER_OFFSET_BY_SIDE = {
  right: { x: 15, y: 0 },
  left: { x: -15, y: 0 },
  'top-right': { x: 8, y: -14 },
  'top-left': { x: -8, y: -14 },
  'bottom-right': { x: 8, y: 14 },
  'bottom-left': { x: -8, y: 14 }
}

function pointerOnHexSide(row, column, side) {
  const hex = getBattleHex(row, column)
  hex.getBoundingClientRect = () => ({
    left: 0,
    top: 0,
    right: HEX_SIZE.width,
    bottom: HEX_SIZE.height,
    x: 0,
    y: 0,
    ...HEX_SIZE
  })
  const offset = POINTER_OFFSET_BY_SIDE[side]
  return {
    target: hex,
    coords: {
      clientX: HEX_SIZE.width / 2 + offset.x,
      clientY: HEX_SIZE.height / 2 + offset.y
    }
  }
}

export async function pointAtBattleHexSide(user, row, column, side) {
  await user.pointer(pointerOnHexSide(row, column, side))
}

export async function attackBattleHexFrom(user, row, column, side) {
  const pointer = pointerOnHexSide(row, column, side)
  await user.pointer([pointer, { ...pointer, keys: '[MouseLeft]' }])
  await waitMs()
}

export async function tapBattleHexSide(user, row, column, side) {
  await user.pointer({ ...pointerOnHexSide(row, column, side), keys: '[TouchA]' })
  await waitMs()
}

export function readCombatMessages() {
  return within(within(getBattleScreen()).getByRole('log', { name: 'Combat messages' }))
    .queryAllByRole('paragraph')
    .map((line) => line.textContent)
}

// Records the hexes the stack moves through, in order, until the returned function is called.
export function recordStackHexes(stackName) {
  const battlefield = getBattlefield()
  const hexes = []
  const note = () => {
    const creature = within(battlefield).queryByRole('img', { name: stackName })
    if (!creature) {
      return
    }

    const position = readHexPosition(creature.closest('[role="gridcell"]'))
    const last = hexes.at(-1)
    if (last?.row !== position.row || last?.column !== position.column) {
      hexes.push(position)
    }
  }
  const observer = new window.MutationObserver(note)
  observer.observe(battlefield, { childList: true, subtree: true })
  return () => {
    observer.disconnect()
    return hexes
  }
}

export function getBattleButton(name) {
  return within(getBattleScreen()).getByRole('button', { name })
}

export async function clickBattleButton(user, name) {
  await user.click(getBattleButton(name))
  await waitMs()
}

export function queryBattleResults() {
  return screen.queryByRole('dialog', { name: 'Battle results' })
}

export function getBattleResults() {
  const results = queryBattleResults()
  expect(results).toBeTruthy()
  return results
}

export async function waitForBattleResults() {
  for (let attempt = 0; attempt < 200 && !queryBattleResults(); attempt += 1) {
    await waitMs()
  }
}

// A side of the results window as it reads, e.g. ['Sir Christian', 'Victorious'].
export function readBattleResultsSide(side) {
  const group = within(getBattleResults()).getByRole('group', { name: side })
  return [...group.children].map((line) => line.textContent.trim())
}

export function readBattleResultsMessage() {
  const message = within(getBattleResults()).getByRole('group', { name: 'Battle outcome' })
  return within(message)
    .getAllByRole('paragraph')
    .map((line) => line.textContent.trim())
}

// The creatures a side lost, e.g. ['Skeletons 2'], or ['None'].
export function readBattleCasualties(side) {
  const group = within(getBattleResults()).getByRole('group', { name: `${side} casualties` })
  const creatures = within(group).queryAllByRole('listitem')
  if (creatures.length === 0) {
    return [within(group).getByRole('paragraph').textContent.trim()]
  }

  return creatures.map(
    (slot) =>
      `${within(slot).getByRole('img').getAttribute('aria-label')} ${slot.lastElementChild.textContent.trim()}`
  )
}

export async function closeBattleResults(user) {
  await user.click(within(getBattleResults()).getByRole('button', { name: 'OK' }))
}

const COMPUTER_TURN_MS = 2000

export async function closeResultsAndWait(user) {
  await closeBattleResults(user)
  await waitMs(COMPUTER_TURN_MS)
}

// Waits for the battle to be over and closes the results window, back to the adventure map.
export async function waitForBattleToEnd() {
  await waitForBattleResults()
  within(getBattleResults()).getByRole('button', { name: 'OK' }).click()
}

export function querySurrenderDialog() {
  return screen.queryByRole('dialog', { name: 'Surrender' })
}

export function readBattleQuestion(dialog) {
  return within(dialog).getByRole('paragraph').textContent
}

export function queryTacticsPhaseMessage() {
  return screen.queryByRole('dialog', { name: 'Tactics Phase' })
}

// The message that opens a tactics phase, closed with OK; nothing when the battle has none.
export async function closeTacticsPhaseMessage(user) {
  const message = queryTacticsPhaseMessage()
  if (message) {
    await user.click(within(message).getByRole('button', { name: 'OK' }))
  }
}

// Clicks Surrender and answers the enemy hero's offer.
export async function surrender(user, { confirm = true } = {}) {
  await clickBattleButton(user, 'Surrender')
  await user.click(
    within(querySurrenderDialog()).getByRole('button', { name: confirm ? 'OK' : 'Cancel' })
  )
}

export function queryRetreatDialog() {
  return screen.queryByRole('dialog', { name: 'Retreat' })
}

export async function retreat(user, { confirm = true } = {}) {
  await clickBattleButton(user, 'Retreat')
  await user.click(
    within(queryRetreatDialog()).getByRole('button', { name: confirm ? 'OK' : 'Cancel' })
  )
}

// Auto combat plays the battle out; the hero wins with an army that beats the monster, such as
// `ARMY_THAT_WINS` against monsters of the game's data.
export async function winBattle(user) {
  await user.click(getBattleButton('Auto combat'))
  await waitForBattleToEnd()
}

export async function pickSpell(user, name) {
  await clickBattleButton(user, 'Cast spell')
  await clickSpell(user, name)
  await waitMs()
}

export async function castSpellAt(user, name, { row, column }) {
  await pickSpell(user, name)
  await clickBattleHex(user, row, column)
}

// The stack defends and the enemy plays its turn.
// A monster stack keeps out of reach and waits: the hero's stack defends until it has come and
// attacked, or the rounds run out.
export async function defendUntilAttacked(user, attackerName, { rounds = 4 } = {}) {
  const attacked = () =>
    readCombatMessages().some(
      (message) => message.startsWith(`The ${attackerName}`) && message.includes(' damage')
    )
  for (let round = 0; round < rounds && !attacked(); round += 1) {
    await playOnToNextRound(user)
  }
}

export async function playOnToNextRound(user) {
  await clickBattleButton(user, 'Defend')
  await waitMs(1000)
}

// The book is shut for the rest of the round the hero cast in.
export async function readBattleSpellPoints(user) {
  await clickBattleButton(user, 'Cast spell')
  return readSpellBookSpellPoints()
}

const COUNT_COLOURS = {
  'rgb(90, 42, 168)': 'purple',
  'rgb(31, 122, 46)': 'green',
  'rgb(161, 35, 35)': 'red'
}

// The colour of the box with the stack's count; needs `loadAppStyles()`.
export function readStackCountColour(row, column) {
  const count = getBattleHex(row, column).querySelector('.battle-stack__count')
  const colour = window.getComputedStyle(count).backgroundColor
  return COUNT_COLOURS[colour] ?? colour
}

export function readStackCountColours() {
  return readBattleStacks().map(({ stack, row, column }) => ({
    stack,
    colour: readStackCountColour(row, column)
  }))
}

export function getBattleHero(name) {
  return within(screen.getByRole('dialog', { name: 'Battle' })).getByRole('img', { name })
}

export async function clickBattleHero(user, name) {
  await user.click(getBattleHero(name))
}

export async function holdRightButtonOnBattleHero(user, name) {
  await user.pointer({ keys: '[MouseRight>]', target: getBattleHero(name) })
}

export function queryBattleHeroWindow(name) {
  return screen.queryByRole('tooltip', { name: `${name} info` })
}

function getBattleHeroWindow(name) {
  const heroWindow = queryBattleHeroWindow(name)
  expect(heroWindow).toBeTruthy()
  return heroWindow
}

// Each primary skill as "<label> <value>", e.g. "Att: 2".
export function readBattleHeroSkills(name) {
  const skills = within(getBattleHeroWindow(name)).getByRole('list', { name: 'Primary skills' })
  return within(skills)
    .getAllByRole('listitem')
    .map((item) => [...item.children].map(({ textContent }) => textContent).join(' '))
}

export function readBattleHeroMoraleAndLuck(name) {
  return readMoraleAndLuck(getBattleHeroWindow(name))
}

export function readBattleHeroSpellPoints(name) {
  const box = within(getBattleHeroWindow(name)).getByRole('group', { name: 'Spell Points' })
  return [...box.children].map(({ textContent }) => textContent).join(' ')
}

export const readBattleStackNames = () =>
  readBattleStacks()
    .map(({ stack }) => stack)
    .sort()

// Which of the named heroes stand on the battle screen, the attacker first.
export const readBattleHeroes = (...names) =>
  within(getBattleScreen())
    .queryAllByRole('img', { name: new RegExp(`^(${names.join('|')})$`) })
    .map((figure) => figure.getAttribute('aria-label'))
