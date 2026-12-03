// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  expectStatusBarText,
  getEndTurnButton,
  getKingdomOverviewButton,
  getNextHeroButton,
  getQuestLogButton,
  getSleepHeroButton,
  getSystemOptionsButton,
  getWakeHeroButton,
  queryHelpPopup,
  querySystemOptions,
  readHelpPopupText,
  readHelpPopupTitle
} from './adventure-panels.utils.js'
import { readGameData, setupMovementBehaviorApp, waitMs } from './app.utils.js'
import { aHero, aScenario } from './builders.js'

const LONG_PRESS_MS = 500

const gameDefinitions = {
  hero: readGameData('hero.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json')
}

const aOneHeroScenario = () =>
  aScenario().withSize(10, 3).withEntities(aHero().at(0, 0)).withDefinitions(gameDefinitions)

async function setupApp() {
  return setupMovementBehaviorApp({
    loadGameOptions: aOneHeroScenario().build(),
    appConfig: { longPressMs: LONG_PRESS_MS }
  })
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

describe('adventure map button help behavior', () => {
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

      await user.hover(getKingdomOverviewButton())

      expectStatusBarText('')
    })

    test('empties when the mouse leaves the button', async () => {
      const { user } = await setupApp()
      await user.hover(getEndTurnButton())

      await user.unhover(getEndTurnButton())

      expectStatusBarText('')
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
