import { ARMY_THAT_WINS, aHero, aScenario, aTown, aTreasureChest } from '../behavior/builders.js'
import { expect, test } from './game.fixture.js'

const aMapWiderThanTheScreen = (...entities) =>
  aScenario()
    .withSize(60, 40)
    .withEntities(aHero().at(5, 5).withArmy(ARMY_THAT_WINS), ...entities)

const SMALL_PHONE = { width: 667, height: 375 }

const aKingdomWithTwoHeroesAndATown = () =>
  aMapWiderThanTheScreen(aHero().withId('hero-2').at(9, 9), aTown().ownedByPlayer().at(15, 15))

const adventureButtonsNotFullyVisible = (page) =>
  page.locator('.game-shell button').evaluateAll((buttons) => {
    const INSIDE_THE_BORDER = 2
    const isShownAt = (button, x, y) => button.contains(document.elementFromPoint(x, y))
    return buttons
      .filter((button) => {
        const { left, right, top, bottom } = button.getBoundingClientRect()
        const corners = [left + INSIDE_THE_BORDER, right - INSIDE_THE_BORDER].flatMap((x) =>
          [top + INSIDE_THE_BORDER, bottom - INSIDE_THE_BORDER].map((y) => [x, y])
        )
        return !corners.every(([x, y]) => isShownAt(button, x, y))
      })
      .map((button) => button.getAttribute('aria-label') ?? button.textContent)
  })

const seeTheGold = (page, amount) =>
  expect(page.getByRole('list', { name: 'Resources' })).toContainText(`Gold ${amount}`)

test.describe('adventure map', () => {
  test('the hero walks to a tile the player clicks', async ({ startGame }) => {
    const { walkTo, heroTile } = await startGame(aMapWiderThanTheScreen())

    await walkTo(8, 7)

    expect(await heroTile('hero-1')).toBe('8,7')
  })

  test("a chest's dialog opens when the hero walks onto it, and its choice can be clicked", async ({
    page,
    startGame
  }) => {
    const { walkTo, press } = await startGame(
      aMapWiderThanTheScreen(aTreasureChest().withTier(2).at(7, 5))
    )
    await walkTo(7, 5)
    const chest = page.getByRole('dialog', { name: 'Chest' })

    await press(chest.getByRole('button', { name: '1500 gold' }))
    await press(chest.getByRole('button', { name: 'OK' }))

    await expect(chest).toBeHidden()
    await seeTheGold(page, 1500)
  })

  test('after a reload the hero stands where they stopped', async ({ page, startGame }) => {
    const { walkTo, heroTile } = await startGame(aMapWiderThanTheScreen())
    await walkTo(8, 7)

    await page.reload()

    await expect.poll(() => heroTile('hero-1')).toBe('8,7')
  })

  test('every button on the adventure map is fully visible', async ({ page, startGame }) => {
    await startGame(aKingdomWithTwoHeroesAndATown())

    expect(await adventureButtonsNotFullyVisible(page)).toEqual([])
  })

  test('every button on the adventure map is fully visible on a small phone', async ({
    page,
    startGame
  }) => {
    await page.setViewportSize(SMALL_PHONE)
    await startGame(aKingdomWithTwoHeroesAndATown())

    expect(await adventureButtonsNotFullyVisible(page)).toEqual([])
  })
})
