// @vitest-environment jsdom
import { screen, within } from '@testing-library/dom'
import { describe, expect, test } from 'vitest'

import { queryInfoPopup } from './adventure-map.utils.js'
import {
  expectStatusBarText,
  getDateInResourceBar,
  getEndTurnButton,
  getHeroInHeroList,
  getNextHeroButton,
  getQuestLogButton,
  getResourceInResourceBar,
  getSleepHeroButton,
  getSystemOptionsButton,
  getTownInTownList,
  getWakeHeroButton,
  queryHelpPopup,
  querySystemOptions,
  readArmySlots,
  readHelpPopupText,
  readHelpPopupTitle,
  readOnlyPopupLine,
  readSelectedHeroInHeroList
} from './adventure-panels.utils.js'
import { readGameData, setupMovementBehaviorApp, waitMs } from './app.utils.js'
import { aHero, aScenario, aTown } from './builders.js'

const LONG_PRESS_MS = 500

const gameDefinitions = {
  hero: readGameData('hero.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  towns: readGameData('towns.json')
}

const CHRISTIAN = () =>
  aHero()
    .withId('hero-1')
    .withName('Sir Christian')
    .withArmy([{ creature: 'PIKEMAN', count: 12 }])
const VALESKA = () =>
  aHero()
    .withId('hero-2')
    .withName('Valeska')
    .withArmy([null, { creature: 'ARCHER', count: 7 }])
const WHITEMOON = () =>
  aTown()
    .withId('town-1')
    .named('Whitemoon')
    .ownedByPlayer()
    .withGarrison([null, null, { creature: 'SWORDSMAN', count: 5 }])

const aOneHeroScenario = () =>
  aScenario().withSize(10, 3).withEntities(aHero().at(0, 0)).withDefinitions(gameDefinitions)

const aKingdomScenario = () =>
  aScenario()
    .withSize(10, 4)
    .withEntities(CHRISTIAN().at(0, 0), VALESKA().at(2, 0), WHITEMOON().at(6, 2))
    .withDefinitions(gameDefinitions)

async function setupApp(scenario = aOneHeroScenario()) {
  return setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { longPressMs: LONG_PRESS_MS }
  })
}

function readPopupHeading() {
  return within(queryInfoPopup()).getByRole('heading').textContent
}

async function holdRightButtonOn(user, button) {
  await user.pointer({ keys: '[MouseRight>]', target: button })
}

async function releaseRightButton(user) {
  await user.pointer({ keys: '[/MouseRight]' })
}

async function longPress(user, button) {
  await user.pointer({ keys: '[TouchA>]', target: button })
  await waitMs(LONG_PRESS_MS + 10)
}

async function liftFinger(user) {
  await user.pointer({ keys: '[/TouchA]' })
}

describe('adventure panel help behavior', () => {
  describe('status bar', () => {
    test('names End Turn while the mouse is over it', async () => {
      const { user } = await setupApp()

      await user.hover(getEndTurnButton())

      expectStatusBarText('End Turn')
    })

    test('names Next Hero while the mouse is over it', async () => {
      const { user } = await setupApp()

      await user.hover(getNextHeroButton())

      expectStatusBarText('Next Hero')
    })

    test('names the Sleep hero button "Sleep/Wake Hero"', async () => {
      const { user } = await setupApp()

      await user.hover(getSleepHeroButton())

      expectStatusBarText('Sleep/Wake Hero')
    })

    test('names the Wake hero button "Sleep/Wake Hero" too', async () => {
      const { user } = await setupApp()
      await user.click(getSleepHeroButton())

      await user.hover(getWakeHeroButton())

      expectStatusBarText('Sleep/Wake Hero')
    })

    test('shows nothing while the mouse is over a greyed-out button', async () => {
      const { user } = await setupApp()

      await user.hover(screen.getByRole('button', { name: 'Underground' }))

      expectStatusBarText('')
    })

    test('empties when the mouse leaves the button', async () => {
      const { user } = await setupApp()
      await user.hover(getEndTurnButton())

      await user.unhover(getEndTurnButton())

      expectStatusBarText('')
    })

    test('names a hero in the hero list while the mouse is over it', async () => {
      const { user } = await setupApp(aKingdomScenario())

      await user.hover(getHeroInHeroList('Valeska'))

      expectStatusBarText('Valeska')
    })

    test('names a town in the town list while the mouse is over it', async () => {
      const { user } = await setupApp(aKingdomScenario())

      await user.hover(getTownInTownList('Whitemoon'))

      expectStatusBarText('Whitemoon')
    })

    test('names a resource in the resource bar while the mouse is over it', async () => {
      const { user } = await setupApp()

      await user.hover(getResourceInResourceBar('Gold'))

      expectStatusBarText('Gold')
    })

    test('shows "Date" while the mouse is over the date', async () => {
      const { user } = await setupApp()

      await user.hover(getDateInResourceBar())

      expectStatusBarText('Date')
    })

    test('empties when the mouse leaves the hero list', async () => {
      const { user } = await setupApp(aKingdomScenario())
      await user.hover(getHeroInHeroList('Valeska'))

      await user.unhover(getHeroInHeroList('Valeska'))

      expectStatusBarText('')
    })
  })

  describe('right-click on the lists', () => {
    test("shows the hero's box while the right button is held on the hero in the hero list", async () => {
      const { user } = await setupApp(aKingdomScenario())

      await holdRightButtonOn(user, getHeroInHeroList('Valeska'))

      expect(readPopupHeading()).toBe('Valeska')
    })

    test("shows another hero's own army in the box when the list has two heroes", async () => {
      const { user } = await setupApp(aKingdomScenario())

      await holdRightButtonOn(user, getHeroInHeroList('Valeska'))

      expect(readArmySlots(queryInfoPopup())).toEqual(['', 'Archers 7', '', '', '', '', ''])
    })

    test("shows the town's box while the right button is held on the town in the town list", async () => {
      const { user } = await setupApp(aKingdomScenario())

      await holdRightButtonOn(user, getTownInTownList('Whitemoon'))

      expect(readPopupHeading()).toBe('Whitemoon')
    })

    test("shows the town's garrison in the town's box", async () => {
      const { user } = await setupApp(aKingdomScenario())

      await holdRightButtonOn(user, getTownInTownList('Whitemoon'))

      expect(readArmySlots(queryInfoPopup(), 'Garrison')).toEqual([
        '',
        '',
        'Swordsmen 5',
        '',
        '',
        '',
        ''
      ])
    })

    test('closes the box when the right button is released', async () => {
      const { user } = await setupApp(aKingdomScenario())
      await holdRightButtonOn(user, getHeroInHeroList('Valeska'))

      await releaseRightButton(user)

      expect(queryInfoPopup()).toBeNull()
    })

    test("doesn't select the hero when the right button is held on another hero in the list", async () => {
      const { user } = await setupApp(aKingdomScenario())
      await holdRightButtonOn(user, getHeroInHeroList('Valeska'))

      await releaseRightButton(user)

      expect(readSelectedHeroInHeroList()).toEqual(['Sir Christian'])
    })

    test("shows the hero's box while a finger is held on the hero in the list", async () => {
      const { user } = await setupApp(aKingdomScenario())

      await longPress(user, getHeroInHeroList('Valeska'))

      expect(readPopupHeading()).toBe('Valeska')
    })

    test("doesn't select the hero when the finger of a long press lifts", async () => {
      const { user } = await setupApp(aKingdomScenario())
      await longPress(user, getHeroInHeroList('Valeska'))

      await liftFinger(user)

      expect(readSelectedHeroInHeroList()).toEqual(['Sir Christian'])
    })
  })

  describe('right-click on the resource bar and the date', () => {
    test('says "Amount of gold in your treasury" while the right button is held on gold', async () => {
      const { user } = await setupApp()

      await holdRightButtonOn(user, getResourceInResourceBar('Gold'))

      expect(readOnlyPopupLine()).toBe('Amount of gold in your treasury')
    })

    test('says "Your total available wood" while the right button is held on wood', async () => {
      const { user } = await setupApp()

      await holdRightButtonOn(user, getResourceInResourceBar('Wood'))

      expect(readOnlyPopupLine()).toBe('Your total available wood')
    })

    test('shows "Date" as the popup title while the right button is held on the date', async () => {
      const { user } = await setupApp()

      await holdRightButtonOn(user, getDateInResourceBar())

      expect(readHelpPopupTitle('Date')).toBe('Date')
    })

    test('says "Current Month, Week, and Day" under the date\'s title', async () => {
      const { user } = await setupApp()

      await holdRightButtonOn(user, getDateInResourceBar())

      expect(readHelpPopupText('Date')).toBe('Current Month, Week, and Day')
    })

    test('closes the resource popup when the right button is released', async () => {
      const { user } = await setupApp()
      await holdRightButtonOn(user, getResourceInResourceBar('Gold'))

      await releaseRightButton(user)

      expect(queryInfoPopup()).toBeNull()
    })
  })

  describe('right-click help', () => {
    test('shows End Turn as the popup title while the right button is held on it', async () => {
      const { user } = await setupApp()

      await holdRightButtonOn(user, getEndTurnButton())

      expect(readHelpPopupTitle('End Turn')).toBe('End Turn')
    })

    test('says what End Turn does under the title', async () => {
      const { user } = await setupApp()

      await holdRightButtonOn(user, getEndTurnButton())

      expect(readHelpPopupText('End Turn')).toBe('Ends the current turn')
    })

    test('closes the popup when the right button is released', async () => {
      const { user } = await setupApp()
      await holdRightButtonOn(user, getEndTurnButton())

      await releaseRightButton(user)

      expect(queryHelpPopup('End Turn')).toBeNull()
    })

    test('explains a greyed-out button too', async () => {
      const { user } = await setupApp()

      await holdRightButtonOn(user, getQuestLogButton())

      expect(readHelpPopupText('Quest Log')).toBe('Displays a list of all current quests')
    })

    test("doesn't open the browser's context menu on a button", async () => {
      await setupApp()

      const contextMenuAllowed = getEndTurnButton().dispatchEvent(
        new window.MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 })
      )

      expect(contextMenuAllowed).toBe(false)
    })

    test('explains a button while a finger is held on it', async () => {
      const { user } = await setupApp()

      await longPress(user, getSystemOptionsButton())

      expect(readHelpPopupText('System Options')).toBe(
        'Allows you to view and change the current game options'
      )
    })

    test('closes the popup when the finger lifts', async () => {
      const { user } = await setupApp()
      await longPress(user, getSystemOptionsButton())

      await liftFinger(user)

      expect(queryHelpPopup('System Options')).toBeNull()
    })

    test("doesn't press the button when the finger of a long press lifts", async () => {
      const { user } = await setupApp()
      await longPress(user, getSystemOptionsButton())

      await liftFinger(user)

      expect(querySystemOptions()).toBeNull()
    })
  })
})
