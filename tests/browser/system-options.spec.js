import { aHero, aScenario } from '../behavior/builders.js'
import { expect, test } from './game.fixture.js'

const VOLUMES = ['Off', '1', '2', '3', '4', '5', '6', '7', '8', '9']

async function openSystemOptions(page, startGame) {
  const { press } = await startGame(aScenario().withSize(60, 40).withEntities(aHero().at(5, 5)))
  await press(page.getByRole('button', { name: 'System options' }))
  return page.getByRole('dialog', { name: 'System options' })
}

test('System options fits the screen', async ({ page, startGame }) => {
  const systemOptions = await openSystemOptions(page, startGame)

  await expect(systemOptions.getByRole('heading')).toBeInViewport({ ratio: 1 })
  await expect(systemOptions.getByRole('button', { name: 'Return to game' })).toBeInViewport({
    ratio: 1
  })
})

test('each step of the volume bar can be clicked', async ({ page, hasTouch, startGame }) => {
  const systemOptions = await openSystemOptions(page, startGame)
  const volume = systemOptions.getByRole('slider', { name: 'Music Volume' })
  const bar = await volume.boundingBox()
  const pressStep = async (step) => {
    const x = bar.x + ((step + 0.5) * bar.width) / VOLUMES.length
    const y = bar.y + bar.height / 2
    await (hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y))
    return volume.getAttribute('aria-valuetext')
  }

  const pressed = []
  for (const step of VOLUMES.keys()) {
    pressed.push(await pressStep(step))
  }

  expect(pressed).toEqual(VOLUMES)
})
