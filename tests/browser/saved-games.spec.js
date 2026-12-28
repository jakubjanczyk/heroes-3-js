import { aHero, aScenario } from '../behavior/builders.js'
import { expect, test } from './game.fixture.js'

test('a deleted save is still gone after a reload', async ({ page, startGame }) => {
  const { press } = await startGame(aScenario().withSize(60, 40).withEntities(aHero().at(5, 5)))
  const message = page.locator('dialog[open]')
  const saveScreen = page.getByRole('dialog', { name: 'Save the Current Game' })
  const loadScreen = page.getByRole('dialog', { name: 'Load a Saved Game' })
  const savedGames = loadScreen.getByRole('list', { name: 'Saved games' }).getByRole('button')

  const openFromSystemOptions = async (name) => {
    await press(page.getByRole('button', { name: 'System options' }))
    await press(page.getByRole('dialog', { name: 'System options' }).getByRole('button', { name }))
  }
  const saveAs = async (name) => {
    await openFromSystemOptions('Save Game')
    await saveScreen.getByRole('textbox', { name: 'Name' }).fill(name)
    await press(saveScreen.getByRole('button', { name: 'Save' }))
    await press(message.getByRole('button', { name: 'OK' }))
  }
  await saveAs('Castle')
  await saveAs('Tower')
  await openFromSystemOptions('Load Game')
  await press(savedGames.filter({ hasText: 'Castle' }))
  await press(loadScreen.getByRole('button', { name: 'Delete' }))
  await press(message.getByRole('button', { name: 'Yes' }))
  await expect(savedGames).toHaveCount(1)

  await page.reload()
  await openFromSystemOptions('Load Game')

  await expect(savedGames).toHaveText([/^Tower/])
})
