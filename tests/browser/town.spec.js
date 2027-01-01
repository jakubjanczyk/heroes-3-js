import { sites } from '../../app/heroes/presentation/castle-sites.js'
import { aHero, aScenario, aTown } from '../behavior/builders.js'
import { expect, scrollToTheEnd, test } from './game.fixture.js'

const ENOUGH_FOR_A_TAVERN = { GOLD_PILE: 500, WOOD_PILE: 5 }

const UPRIGHT_PHONE = { width: 390, height: 844 }

const sixMoreTowns = () =>
  [5, 11, 17, 23, 29, 35].map((x) => aTown().withId(`town-at-${x}`).ownedByPlayer().at(x, 25))

async function expectPictureAbove(card, name) {
  const picture = card.locator('.town-hall__picture')
  await expect(picture).toBeVisible()
  const { y, height } = await picture.boundingBox()
  const label = await card.getByText(name, { exact: true }).boundingBox()
  expect(y + height).toBeLessThanOrEqual(label.y)
}

async function expectBuildingsAtTownSites(dialog) {
  const cards = dialog.locator('.town-hall__picture:has([data-castle-art])')
  await expect(cards.first()).toBeVisible()
  const misplaced = await cards.evaluateAll(
    (frames, sites) =>
      frames.flatMap((frame) => {
        const building = frame.querySelector('[data-castle-art]')
        const id = building.dataset.castleArt
        const backdrop = frame.querySelector('.castle-backdrop')
        if (!backdrop) return [id]
        const tiles = Array.from(backdrop.querySelectorAll('[data-castle-tile]'), (tile) =>
          tile.getBoundingClientRect()
        )
        const valley = backdrop.getBoundingClientRect()
        const [center, ground, width, height] = sites[id]
        const picture = frame.getBoundingClientRect()
        const art = building.getBoundingClientRect()
        const zoom = valley.width / 1000
        const x = valley.left + Math.round(center - width / 2) * zoom
        const y = valley.top + (ground - height) * zoom
        const coversFrame = [picture.left + 1, picture.right - 1].every((x) =>
          [picture.top + 1, picture.bottom - 1].every((y) =>
            tiles.some((t) => t.left <= x && x <= t.right && t.top <= y && y <= t.bottom)
          )
        )
        const aligned =
          Math.abs(art.left - x) < 1 &&
          Math.abs(art.top - y) < 1 &&
          Math.abs(art.width - width * zoom) < 1
        const town = document.querySelector(`.castle-scene [data-castle-art="${id}"]`)
        const matchesRidge =
          !town || getComputedStyle(town).clipPath === getComputedStyle(building).clipPath
        return coversFrame && aligned && matchesRidge ? [] : [id]
      }),
    sites
  )
  expect(misplaced).toEqual([])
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

async function visitFortifiedTown(startGame, type, dwellings = []) {
  const { walkTo, press } = await startGame(
    aScenario()
      .withSize(30, 30)
      .withEntities(
        aHero().at(8, 12),
        aTown()
          .withType(type)
          .ownedByPlayer()
          .withBuildings(['FORT', ...dwellings])
          .at(8, 10)
      )
  )
  await walkTo(8, 10)
  return press
}

async function openFort(page, startGame, dwellings) {
  const press = await visitFortifiedTown(startGame, 'CASTLE', dwellings)
  await press(page.getByRole('button', { name: 'Fort', exact: true }).last())
  return { fort: page.getByRole('dialog', { name: 'Fort' }), press }
}

const hasGradients = (locator, pseudo) =>
  locator.evaluate(
    (element, part) =>
      getComputedStyle(element, part).backgroundImage.startsWith('linear-gradient('),
    pseudo
  )

async function expectFortArtwork(fort) {
  const pikemen = fort.getByRole('article', { name: 'Pikemen' })
  await expect.poll(() => hasGradients(pikemen.locator('[data-castle-art=GUARDHOUSE]'))).toBe(true)
  await expect
    .poll(() => hasGradients(pikemen.locator('[data-castle-tile]').first(), '::before'))
    .toBe(true)
  await expect
    .poll(() => hasGradients(pikemen.locator('.creature-art__sprite'), '::before'))
    .toBe(true)
}

test.describe('town', () => {
  test('the map stays rendered behind town and returns on one press on each visit', async ({
    page,
    startGame
  }) => {
    const press = await visitFortifiedTown(startGame, 'CASTLE')
    const leave = page.getByRole('button', { name: 'Leave town' })
    const endTurn = page.locator('#end-turn-button')
    for (let visit = 0; visit < 2; visit += 1) {
      if (visit) await page.keyboard.press('Space')
      await expect(leave).toBeVisible()
      expect(await page.locator('.world').evaluate((world) => world.checkVisibility())).toBe(true)
      await expect(endTurn).toBeVisible()
      await endTurn.evaluate((button) => button.focus())
      await expect(endTurn).not.toBeFocused()
      await press(leave)
      await expect(leave).toBeHidden()
      await endTurn.focus()
      await expect(endTurn).toBeFocused()
      await endTurn.evaluate((button) => button.blur())
    }
  })

  test('leaving Rampart restores the map and reuses the picture until a minute away', async ({
    page,
    startGame
  }) => {
    await page.clock.install()
    const press = await visitFortifiedTown(startGame, 'RAMPART')
    const town = page.getByRole('dialog', { name: 'Town', exact: true })
    const picture = town.getByRole('group', { name: 'Town picture' })
    const leave = town.getByRole('button', { name: 'Leave town' })
    const original = await picture.elementHandle()
    await press(leave)
    await expect(town).toBeHidden()
    expect(await original.evaluate((node) => node.isConnected)).toBe(true)

    await page.keyboard.press('Space')
    await expect(picture).toBeVisible()
    expect(await picture.evaluate((node, previous) => node === previous, original)).toBe(true)
    await page.clock.fastForward(61_000)
    await expect(picture).toBeVisible()

    await page.keyboard.press('Escape')
    await page.clock.fastForward(61_000)
    expect(await original.evaluate((node) => node.isConnected)).toBe(false)
    await page.locator('#town-list button').first().dblclick()
    await expect(picture.getByRole('button', { name: 'Fort', exact: true })).toBeVisible()
  })

  for (const type of ['CASTLE', 'RAMPART']) {
    test(`only the owned ${type} landscape loads before entering town`, async ({
      page,
      startGame
    }) => {
      const landscapes = []
      page.on('request', (request) => {
        const match = request.url().match(/\/(castle|rampart)\.gradients\.gz$/)
        if (match) landscapes.push(match[1])
      })
      await startGame(
        aScenario()
          .withSize(30, 30)
          .withEntities(aHero().at(8, 12), aTown().withType(type).ownedByPlayer().at(8, 10))
      )

      await expect.poll(() => landscapes).toEqual([type.toLowerCase()])
    })

    test(`${type} uses the shared Hall and Fort shortcuts`, async ({ page, startGame }) => {
      await visitFortifiedTown(startGame, type)

      for (const action of ['hall', 'fort']) {
        const shortcut = page.locator(`.town-panel__${action}`)
        await expect(shortcut).toBeVisible()
        await expect(shortcut.locator('[data-castle-art]')).toHaveCount(0)
        await expect
          .poll(() =>
            shortcut.evaluate((button) =>
              getComputedStyle(button, '::before').backgroundImage.startsWith('linear-gradient(')
            )
          )
          .toBe(true)
      }
    })
  }

  test('Rampart shows only built sites and opens the Fort from the Highlands', async ({
    page,
    startGame
  }) => {
    const press = await visitFortifiedTown(startGame, 'RAMPART')
    const scene = page.getByRole('group', { name: 'Town picture' })
    await expect.poll(() => hasGradients(scene.locator('[data-rampart-art="LAND"]'))).toBe(true)
    await expect(scene.getByRole('button', { name: 'Centaur Stables' })).toHaveCount(0)
    const fort = scene.getByRole('button', { name: 'Fort', exact: true })
    await expect.poll(() => hasGradients(fort)).toBe(true)
    await press(fort)
    await expect(page.getByRole('dialog', { name: 'Fort' })).toBeVisible()
  })

  test('the Rampart Hall shows the Centaur Stables drawing above its name', async ({
    page,
    startGame
  }) => {
    const press = await visitFortifiedTown(startGame, 'RAMPART')
    await press(page.locator('.town-panel__hall'))

    const hall = page.getByRole('dialog', { name: 'Hall' })
    const stables = hall.getByRole('button', { name: 'Centaur Stables' })
    await expectPictureAbove(stables, 'Centaur Stables')
    await expect
      .poll(() => hasGradients(stables.locator('[data-rampart-art="UPG_CENTAUR_STABLES"]')))
      .toBe(true)
  })

  test('the Rampart Fort shows all seven dwellings and creatures', async ({ page, startGame }) => {
    const press = await visitFortifiedTown(startGame, 'RAMPART')
    await press(page.locator('.town-panel__fort'))

    const fort = page.getByRole('dialog', { name: 'Fort' })
    await expect(
      fort
        .getByRole('article')
        .locator('.town-hall__picture [data-rampart-art]:not([data-rampart-art="LAND"]):visible')
    ).toHaveCount(7)
    const figures = fort.locator('.fort-card__creature .creature-art__sprite')
    await expect(figures).toHaveCount(7)
    await expect
      .poll(() =>
        figures.evaluateAll(
          (nodes) =>
            nodes.filter((node) =>
              getComputedStyle(node, '::before').backgroundImage.startsWith('linear-gradient(')
            ).length
        )
      )
      .toBe(7)
  })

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
    await expectBuildingsAtTownSites(hall)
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

    const pictures = fort.locator('.fort-card__dwelling-picture [data-castle-art]:first-child')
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
        .filter(
          (element) =>
            getComputedStyle(element.closest('.fort-card__dwelling-picture')).filter !== 'none'
        )
        .map((element) => element.dataset.castleArt)
    )
    expect(filtered).toEqual([])
    await expectBuildingsAtTownSites(fort)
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
    await expectBuildingsAtTownSites(fort)
    await expectCreaturesOnMeadow(fort)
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

  test('every town in the town list can be pressed on an upright phone', async ({
    page,
    startGame
  }) => {
    await page.setViewportSize(UPRIGHT_PHONE)
    const { walkTo, press } = await startGame(
      aScenario()
        .withSize(30, 30)
        .withEntities(
          aHero().at(8, 12),
          aTown().named('Whitemoon').ownedByPlayer().at(8, 10),
          aTown().withId('town-2').named('Elfwind').ownedByPlayer().at(20, 20)
        )
    )
    await walkTo(8, 10)
    const town = page.getByRole('dialog', { name: 'Town' })
    const elfwind = town.getByRole('button', { name: 'Elfwind' })

    await press(elfwind)

    await expect(elfwind).toBeInViewport({ ratio: 0.9 })
    await expect(town.getByRole('heading', { name: 'Elfwind' })).toBeVisible()
  })

  test("the marketplace slider's arrows can be pressed on an upright phone", async ({
    page,
    startGame
  }) => {
    await page.setViewportSize(UPRIGHT_PHONE)
    const { walkTo, press } = await startGame(
      aScenario()
        .withSize(30, 30)
        .withStartingResources({ WOOD_PILE: 20 })
        .withEntities(
          aHero().at(8, 12),
          aTown().ownedByPlayer().withBuildings(['MARKETPLACE']).at(8, 10)
        )
    )
    await walkTo(8, 10)
    await page
      .getByRole('dialog', { name: 'Town' })
      .getByRole('button', { name: 'Marketplace' })
      .dispatchEvent('click')
    const marketplace = page.getByRole('dialog', { name: 'Marketplace' })
    const resourceIn = (group, name) =>
      marketplace.getByRole('group', { name: group }).getByRole('button', { name })
    await press(resourceIn('Kingdom Resources', 'Wood'))
    await press(resourceIn('Available for Trade', 'Gold'))

    await press(marketplace.getByRole('button', { name: 'More' }))

    await expect(marketplace.getByLabel('To give')).toHaveText('1')
  })
})
