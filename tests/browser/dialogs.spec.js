import { aBonusObject, aHero, aScenario } from '../behavior/builders.js'
import { expect, test } from './game.fixture.js'

const SHORT_MESSAGE = 'Beware of the dragon.'
const MESSAGE_TALLER_THAN_THE_SCREEN = Array(400).fill(SHORT_MESSAGE).join(' ')

const aSignSaying = (message) =>
  aScenario()
    .withSize(30, 30)
    .withEntities(aHero().at(5, 5), aBonusObject().withType('SIGN').withMessage(message).at(7, 5))

const partsWithAScrollbar = (dialog) =>
  dialog.evaluate((element) =>
    [element, ...element.querySelectorAll('*')]
      .filter((part) => ['auto', 'scroll'].includes(getComputedStyle(part).overflowY))
      .filter(
        (part) => part.scrollHeight > part.clientHeight || part.scrollWidth > part.clientWidth
      )
      .map((part) => part.className)
  )

async function scrollIn(page, dialog, distance) {
  const { x, y, width, height } = await dialog.boundingBox()
  await page.mouse.move(x + width / 2, y + height / 2)
  await page.mouse.wheel(0, distance)
}

const TO_THE_TOP = -100_000
const TO_THE_BOTTOM = 100_000

test.describe('message dialogs', () => {
  test('a message that fits the screen shows no scrollbar', async ({ page, startGame }) => {
    const { walkTo } = await startGame(aSignSaying(SHORT_MESSAGE))

    await walkTo(7, 5)

    const message = page.getByRole('dialog', { name: SHORT_MESSAGE })
    await expect(message).toBeVisible()
    expect(await partsWithAScrollbar(message)).toEqual([])
  })

  test('Enter closes a message after a click beside it', async ({ page, startGame }) => {
    const { walkTo, dialog } = await startGame(aSignSaying(SHORT_MESSAGE))
    await walkTo(7, 5)
    await expect(dialog()).toBeVisible()
    await page.mouse.click(5, 5)

    await page.keyboard.press('Enter')

    await expect(dialog()).toBeHidden()
  })

  test('a message taller than the screen opens at its first line', async ({ page, startGame }) => {
    const { walkTo, dialog } = await startGame(aSignSaying(MESSAGE_TALLER_THAN_THE_SCREEN))

    await walkTo(7, 5)

    await expect(dialog()).toBeVisible()
    expect(await dialog().evaluate((element) => element.scrollTop)).toBe(0)
  })

  test('a message taller than the screen scrolls to its OK button', async ({ page, startGame }) => {
    const { walkTo, dialog, press } = await startGame(aSignSaying(MESSAGE_TALLER_THAN_THE_SCREEN))
    await walkTo(7, 5)
    const okButton = dialog().getByRole('button', { name: 'OK' })
    await scrollIn(page, dialog(), TO_THE_TOP)
    await expect(okButton).not.toBeInViewport()

    await scrollIn(page, dialog(), TO_THE_BOTTOM)

    await expect(okButton).toBeInViewport({ ratio: 1 })
    await press(okButton)
    await expect(dialog()).toBeHidden()
  })
})
