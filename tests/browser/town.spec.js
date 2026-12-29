import { aHero, aScenario, aTown } from '../behavior/builders.js'
import { expect, scrollToTheEnd, test } from './game.fixture.js'

const ENOUGH_FOR_A_TAVERN = { GOLD_PILE: 500, WOOD_PILE: 5 }

const sixMoreTowns = () =>
  [5, 11, 17, 23, 29, 35].map((x) => aTown().withId(`town-at-${x}`).ownedByPlayer().at(x, 25))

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

  test('with many towns the open town still shows its picture', async ({ page, startGame }) => {
    const { walkTo, press } = await startGame(
      aScenario()
        .withSize(40, 40)
        .withEntities(aHero().at(8, 12), aTown().ownedByPlayer().at(8, 10), ...sixMoreTowns())
    )

    await walkTo(8, 10)
    const town = page.getByRole('dialog', { name: 'Town' })
    await press(town.getByRole('group', { name: 'Town picture' }).getByRole('button').first())

    await expect(page.getByRole('dialog', { name: 'Hall' })).toBeVisible()
  })

  test('the player scrolls a long town list on the town screen to its last town', async ({
    page,
    startGame
  }) => {
    const { walkTo } = await startGame(
      aScenario()
        .withSize(40, 40)
        .withEntities(aHero().at(8, 12), aTown().ownedByPlayer().at(8, 10), ...sixMoreTowns())
    )
    await walkTo(8, 10)
    const towns = page.getByRole('dialog', { name: 'Town' }).getByRole('list', { name: 'Towns' })

    await scrollToTheEnd(page, towns)

    await expect(towns.getByRole('button').last()).toBeInViewport({ ratio: 0.9 })
  })
})
