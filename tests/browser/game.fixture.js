import { test as base, expect } from '@playwright/test'

import { createPlayer, openGame, watchForPageErrors } from '../../scripts/play-app.mjs'

function asScenarioFile({
  width,
  height,
  tiles,
  definitions: _realDataIsLoaded,
  entities,
  ...settings
}) {
  return { meta: { id: 'browser-test' }, terrain: { width, height, tiles }, entities, ...settings }
}

function rollTheSameEveryTime() {
  let seed = 1
  Math.random = () => {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0
    return seed / 2 ** 32
  }
}

export const test = base.extend({
  startGame: async ({ page, hasTouch }, use) => {
    const pageErrors = []
    watchForPageErrors(page, (error) => pageErrors.push(error))
    await page.addInitScript(rollTheSameEveryTime)

    await use(async (scenario) => {
      const scenarioFile = asScenarioFile(scenario.build())
      await openGame(page, '/', scenarioFile)
      const press = (locator) => (hasTouch ? locator.tap() : locator.click())
      return { ...createPlayer(page, { isTouch: hasTouch, scenario: scenarioFile }), press }
    })

    expect(pageErrors).toEqual([])
  }
})

export async function scrollToTheEnd(page, list) {
  await list.hover()
  await page.mouse.wheel(0, 2000)
}

export { expect }
