import { aHero, aMonster, aScenario } from '../behavior/builders.js'
import { expect, test } from './game.fixture.js'

const FAST_ENOUGH_TO_ATTACK_AT_ONCE = [{ creature: 'ARCHANGEL', count: 10 }]

const aFightWith = (monster) =>
  aScenario()
    .withSize(30, 30)
    .withEntities(
      aHero().at(5, 5).withArmy(FAST_ENOUGH_TO_ATTACK_AT_ONCE),
      monster.at(7, 5).withDisposition('SAVAGE')
    )

const UPRIGHT_PHONE = { width: 390, height: 844 }
const SMALLEST_WIDTH_FOR_A_FINGER = 24
const WIDTH_OF_A_SHORT_SENTENCE = 200

const aFightWithATactician = () =>
  aScenario()
    .withSize(30, 30)
    .withEntities(
      aHero()
        .at(5, 5)
        .withSecondarySkills([{ skill: 'TACTICS', level: 'BASIC' }])
        .withArmy(FAST_ENOUGH_TO_ATTACK_AT_ONCE),
      aMonster().withType('SKELETON').withCount(40).withStacks(1).at(7, 5).withDisposition('SAVAGE')
    )

test.describe('battle', () => {
  test('the player attacks a monster by clicking it', async ({ startGame }) => {
    const { startBattle, clickStack, battle } = await startGame(
      aFightWith(aMonster().withType('SKELETON').withCount(40).withStacks(1))
    )
    await startBattle('monster-1')

    await clickStack('Skeletons')

    await expect(
      battle()
        .getByText(/The Archangels do \d+ damage/)
        .first()
    ).toBeVisible()
  })

  test('Auto combat plays the battle to its results window, which can be closed', async ({
    page,
    startGame
  }) => {
    const { startBattle, battle, press } = await startGame(
      aFightWith(aMonster().withType('SKELETON').withCount(20).withStacks(1))
    )
    await startBattle('monster-1')

    await press(battle().getByRole('button', { name: 'Auto combat' }))
    const results = page.getByRole('dialog', { name: 'Battle results' })
    await expect(results).toBeVisible({ timeout: 20_000 })
    await press(results.getByRole('button', { name: 'OK' }))

    await expect(battle()).toBeHidden()
  })

  test('the results window opens at who won', async ({ page, startGame }) => {
    const { startBattle, battle, press } = await startGame(
      aFightWith(aMonster().withType('SKELETON').withCount(20).withStacks(1))
    )
    await startBattle('monster-1')

    await press(battle().getByRole('button', { name: 'Auto combat' }))

    const attacker = page
      .getByRole('dialog', { name: 'Battle results' })
      .getByRole('group', { name: 'Attacker', exact: true })
    await expect(attacker).toBeVisible({ timeout: 20_000 })
    await expect(attacker).toBeInViewport({ ratio: 0.9 })
  })

  test.describe('on an upright phone', () => {
    test('the player ends the Tactics Phase with its button', async ({ page, startGame }) => {
      await page.setViewportSize(UPRIGHT_PHONE)
      const { startBattle, battle, dialog, press } = await startGame(aFightWithATactician())
      await startBattle('monster-1')
      await press(dialog().getByRole('button', { name: 'OK' }))
      const endTacticsPhase = battle().getByRole('button', { name: 'End Tactics Phase' })

      expect((await endTacticsPhase.boundingBox()).width).toBeGreaterThan(
        SMALLEST_WIDTH_FOR_A_FINGER
      )
      await press(endTacticsPhase)

      await expect(endTacticsPhase).toBeHidden()
    })

    test('the battle messages can be read', async ({ page, startGame }) => {
      await page.setViewportSize(UPRIGHT_PHONE)
      const { startBattle, clickStack, battle } = await startGame(
        aFightWith(aMonster().withType('SKELETON').withCount(40).withStacks(1))
      )
      await startBattle('monster-1')

      await clickStack('Skeletons')

      const message = battle()
        .getByRole('log')
        .getByText(/The Archangels do \d+ damage/)
      await expect(message).toBeInViewport({ ratio: 0.9 })
      await expect
        .poll(async () => (await message.boundingBox())?.width)
        .toBeGreaterThan(WIDTH_OF_A_SHORT_SENTENCE)
    })
  })
})
