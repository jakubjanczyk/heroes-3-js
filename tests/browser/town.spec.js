import { aHero, aScenario, aTown } from '../behavior/builders.js'
import { expect, test } from './game.fixture.js'

const ENOUGH_FOR_A_TAVERN = { GOLD_PILE: 500, WOOD_PILE: 5 }

async function expectPictureAbove(card, name) {
  const picture = card.locator('.town-hall__picture')
  await expect(picture).toBeVisible()
  const { y, height } = await picture.boundingBox()
  const label = await card.getByText(name, { exact: true }).boundingBox()
  expect(y + height).toBeLessThanOrEqual(label.y)
}

async function expectCreaturesOnMeadow(fort) {
  const cards = fort.getByRole('article')
  await expect(cards).toHaveCount(7)
  const misplaced = () =>
    cards.evaluateAll((articles) =>
      articles.flatMap((card) => {
        const frame = card.querySelector('.fort-card__creature')
        const meadow = getComputedStyle(frame, '::before')
        const [x, y = x] = meadow.scale.split(' ').map(Number)
        const box = frame.getBoundingClientRect()
        const width = Number.parseFloat(meadow.width) * x
        const height = Number.parseFloat(meadow.height) * y
        const sprite = frame.querySelector('.creature-art__sprite')
        const fillsFrame =
          meadow.backgroundImage !== 'none' &&
          Math.abs(box.width - width) < 0.5 &&
          Math.abs(box.height - height) < 0.5
        const feet = sprite?.getBoundingClientRect().bottom
        return fillsFrame && feet < box.top + height ? [] : [card.getAttribute('aria-label')]
      })
    )
  await expect.poll(misplaced).toEqual([])
}

async function openFort(page, startGame, dwellings) {
  const { walkTo, press } = await startGame(
    aScenario()
      .withSize(30, 30)
      .withEntities(
        aHero().at(8, 12),
        aTown()
          .ownedByPlayer()
          .withBuildings(['FORT', ...dwellings])
          .at(8, 10)
      )
  )
  await walkTo(8, 10)
  await press(page.getByRole('button', { name: 'Fort', exact: true }).last())
  return { fort: page.getByRole('dialog', { name: 'Fort' }), press }
}

async function expectFortArtwork(fort) {
  const pikemen = fort.getByRole('article', { name: 'Pikemen' })
  const hasGradients = (locator, pseudo) =>
    locator.evaluate(
      (element, part) =>
        getComputedStyle(element, part).backgroundImage.startsWith('linear-gradient('),
      pseudo
    )
  await expect.poll(() => hasGradients(pikemen.locator('[data-castle-art]'))).toBe(true)
  await expect
    .poll(() => hasGradients(pikemen.locator('.creature-art__sprite'), '::before'))
    .toBe(true)
}

test.describe('town', () => {
  test('the Fort shows the Guardhouse and Pikemen without CSS Paint support', async ({
    page,
    startGame
  }) => {
    await page.addInitScript(() => Object.defineProperty(CSS, 'paintWorklet', { value: undefined }))

    const { fort } = await openFort(page, startGame, ['GUARDHOUSE'])

    await expectFortArtwork(fort)
  })

  test('the Fort keeps its full artwork after an interrupted download', async ({
    page,
    startGame
  }) => {
    await page.route('**/castle.gradients.gz', (route) => route.abort(), { times: 1 })
    await page.route('**/units.gradients.gz', (route) => route.abort(), { times: 1 })

    const { fort } = await openFort(page, startGame, ['GUARDHOUSE'])

    await expectFortArtwork(fort)
  })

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
    const tavern = hall.getByRole('button', { name: 'Tavern' })
    await expectPictureAbove(tavern, 'Tavern')
    await press(tavern)
    await press(page.getByRole('dialog', { name: 'Tavern' }).getByRole('button', { name: 'Build' }))

    await expect(town.getByRole('button', { name: 'Tavern' })).toBeVisible()
    await press(town.getByRole('button', { name: 'Leave town' }))
    await expect(town).toBeHidden()
  })

  test('the Fort shows all seven dwellings in full colour when only the Guardhouse stands', async ({
    page,
    startGame
  }) => {
    const { fort } = await openFort(page, startGame, ['GUARDHOUSE'])

    const pictures = fort.locator('.fort-card__dwelling-picture > [data-castle-art]')
    const drawings = await pictures.evaluateAll((elements) =>
      elements
        .filter((element) => {
          const { width, height } = element.getBoundingClientRect()
          return (
            width > 0 &&
            height > 0 &&
            getComputedStyle(element).backgroundImage.startsWith('linear-gradient(')
          )
        })
        .map((element) => element.dataset.castleArt)
    )
    expect(drawings).toEqual([
      'GUARDHOUSE',
      'ARCHERS_TOWER',
      'GRIFFIN_TOWER',
      'BARRACKS',
      'MONASTERY',
      'TRAINING_GROUNDS',
      'PORTAL_OF_GLORY'
    ])
    const filtered = await pictures.evaluateAll((elements) =>
      elements
        .filter((element) => getComputedStyle(element.parentElement).filter !== 'none')
        .map((element) => element.dataset.castleArt)
    )
    expect(filtered).toEqual([])
  })

  test('the Fort keeps creatures on the meadow and dwelling names below the artwork', async ({
    page,
    startGame
  }) => {
    const { fort, press } = await openFort(page, startGame, ['GUARDHOUSE'])
    const pikemen = fort.getByRole('article', { name: 'Pikemen' })

    await expectPictureAbove(pikemen, 'Guardhouse')
    await expectCreaturesOnMeadow(fort)
    await press(pikemen)
    await expect(page.getByRole('dialog', { name: 'Recruit Pikemen' })).toBeVisible()
  })

  test('the Fort keeps upgraded creatures on the meadow', async ({ page, startGame }) => {
    const dwellings = [
      'GUARDHOUSE',
      'ARCHERS_TOWER',
      'GRIFFIN_TOWER',
      'BARRACKS',
      'MONASTERY',
      'TRAINING_GROUNDS',
      'PORTAL_OF_GLORY'
    ]
    const { fort } = await openFort(
      page,
      startGame,
      dwellings.flatMap((id) => [id, `UPG_${id}`])
    )

    await expect(fort.getByRole('article', { name: 'Archangels' })).toBeVisible()
    await expectCreaturesOnMeadow(fort)
  })
})
