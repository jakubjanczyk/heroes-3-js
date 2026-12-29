import { aGarrison, aHero, aScenario } from '../behavior/builders.js'
import { expect, test } from './game.fixture.js'

const UPRIGHT_PHONE = { width: 390, height: 844 }

test.describe('garrison', () => {
  test('all seven slots of both armies are on the screen of an upright phone', async ({
    page,
    startGame
  }) => {
    await page.setViewportSize(UPRIGHT_PHONE)
    const { walkTo, dialog } = await startGame(
      aScenario()
        .withSize(30, 30)
        .withEntities(aHero().at(5, 5), aGarrison().ownedBy('red').at(7, 5))
    )

    await walkTo(7, 5)

    const slots = dialog().getByRole('listitem')
    await expect(slots).toHaveCount(14)
    for (const slot of await slots.all()) await expect(slot).toBeInViewport({ ratio: 1 })
  })
})
