import { aHero, aScenario, aTown } from '../behavior/builders.js'
import { expect, test } from './game.fixture.js'

const ENOUGH_FOR_A_TAVERN = { GOLD_PILE: 500, WOOD_PILE: 5 }

test.describe('town', () => {
  test('the player opens a town, builds a building and leaves', async ({ page, startGame }) => {
    const { walkTo, press } = await startGame(
      aScenario()
        .withSize(30, 30)
        .withStartingResources(ENOUGH_FOR_A_TAVERN)
        .withEntities(aHero().at(8, 12), aTown().ownedByPlayer().at(8, 10))
    )
    await walkTo(8, 10)
    const town = page.getByRole('dialog', { name: 'Town' })
    const hall = page.getByRole('dialog', { name: 'Hall' })

    await press(town.getByRole('button', { name: 'Village Hall' }).first())
    await press(hall.getByRole('button', { name: 'Tavern' }))
    await press(page.getByRole('dialog', { name: 'Tavern' }).getByRole('button', { name: 'Build' }))

    await expect(town.getByRole('button', { name: 'Tavern' })).toBeVisible()
    await press(town.getByRole('button', { name: 'Leave town' }))
    await expect(town).toBeHidden()
  })
})
