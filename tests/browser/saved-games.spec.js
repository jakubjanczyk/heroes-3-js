import { aHero, aScenario } from '../behavior/builders.js'
import { expect, test } from './game.fixture.js'

const systemOptionsOpener = (page, press) => async (name) => {
  await press(page.getByRole('button', { name: 'System options' }))
  await press(page.getByRole('dialog', { name: 'System options' }).getByRole('button', { name }))
}

test('a deleted save is still gone after a reload', async ({ page, startGame }) => {
  const { press } = await startGame(aScenario().withSize(60, 40).withEntities(aHero().at(5, 5)))
  const message = page.locator('dialog[open]')
  const saveScreen = page.getByRole('dialog', { name: 'Save the Current Game' })
  const loadScreen = page.getByRole('dialog', { name: 'Load a Saved Game' })
  const savedGames = loadScreen.getByRole('list', { name: 'Saved games' }).getByRole('button')

  const openFromSystemOptions = systemOptionsOpener(page, press)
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

test('a game saved to a file can be loaded from it after the page is reloaded and the game played on', async ({
  page,
  startGame
}, testInfo) => {
  const { press, walkTo, heroTile } = await startGame(
    aScenario().withSize(60, 40).withEntities(aHero().at(5, 5))
  )
  const saveScreen = page.getByRole('dialog', { name: 'Save the Current Game' })
  const loadScreen = page.getByRole('dialog', { name: 'Load a Saved Game' })
  const openFromSystemOptions = systemOptionsOpener(page, press)
  await openFromSystemOptions('Save Game')
  await press(saveScreen.getByText('File', { exact: true }))
  await saveScreen.getByRole('textbox', { name: 'Name' }).fill('Castle')
  const downloading = page.waitForEvent('download')
  await press(saveScreen.getByRole('button', { name: 'Save' }))
  const download = await downloading
  const savedFile = testInfo.outputPath(download.suggestedFilename())
  await download.saveAs(savedFile)
  await walkTo(7, 5)
  await page.reload()
  await expect.poll(() => heroTile('hero-1')).toBe('7,5')

  await openFromSystemOptions('Load Game')
  await press(loadScreen.getByText('File', { exact: true }))
  const choosing = page.waitForEvent('filechooser')
  await press(loadScreen.getByRole('button', { name: 'Choose File' }))
  await (await choosing).setFiles(savedFile)
  await expect(loadScreen.getByRole('status')).toHaveText('Castle')
  await press(loadScreen.getByRole('button', { name: 'Load' }))
  await Promise.all([
    page.waitForEvent('load'),
    press(page.locator('dialog[open]').getByRole('button', { name: 'Yes' }))
  ])

  await expect.poll(() => heroTile('hero-1')).toBe('5,5')
})
