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
})
