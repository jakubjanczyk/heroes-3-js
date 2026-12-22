// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  clickTile,
  confirmMove,
  expectHeroAt,
  expectNoPreview,
  getMapCursor,
  hoverTile
} from './adventure-map.utils.js'
import { clickEndTurn } from './adventure-panels.utils.js'
import { readGameData, setupMovementBehaviorApp, waitMs } from './app.utils.js'
import { loadAppStyles } from './app-styles.js'
import { queryBattleScreen } from './battle.utils.js'
import { aBonusObject, aHero, aScenario } from './builders.js'
import { meetHeroAt, queryHeroExchange } from './hero-exchange.utils.js'

const COMPUTER_TURN_MS = 2000

const WEAK_ARMY = [{ creature: 'SKELETON', count: 1 }]
const STRONG_ARMY = [{ creature: 'SKELETON', count: 50 }]

const definitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  bonusObjects: {
    SHELTER: {
      name: 'Shelter',
      visits: 'always',
      sanctuary: true,
      messages: { gives: 'You feel safe here.' }
    }
  }
}

const aShelter = () => aBonusObject().withId('shelter').withType('SHELTER')
const aRedHero = () => aHero().withId('hero-1').withName('Orrin')
const aBlueHero = () => aHero().withId('hero-2').withName('Valeska').ownedBy('blue')

async function setupApp(...entities) {
  const app = await setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(12)
      .withEntities(...entities)
      .withDefinitions(definitions)
      .build()
  })
  await loadAppStyles()
  return app
}

async function endTurn(user) {
  await clickEndTurn(user)
  await waitMs(COMPUTER_TURN_MS)
}

describe('sanctuary behavior', () => {
  describe('computer heroes', () => {
    const setupStrongerBlueHero = () =>
      setupApp(
        aShelter().at(6, 0),
        aRedHero().withArmy(WEAK_ARMY).at(6, 0),
        aBlueHero().withArmy(STRONG_ARMY).at(3, 0)
      )

    test("a stronger blue hero doesn't attack a red hero in a Sanctuary", async () => {
      const { user } = await setupStrongerBlueHero()

      await endTurn(user)

      expect(queryBattleScreen()).toBeNull()
      expectHeroAt(6, 0, 'hero-1')
    })

    test('the blue hero attacks once the red hero has stepped out', async () => {
      const { user } = await setupStrongerBlueHero()
      await endTurn(user)

      await confirmMove(user, 5, 0)
      await endTurn(user)

      expect(queryBattleScreen()).not.toBeNull()
    })
  })

  describe("the player's heroes", () => {
    const setupBlueHeroInShelter = () =>
      setupApp(
        aShelter().at(4, 0),
        aRedHero().withArmy(STRONG_ARMY).at(0, 0),
        aBlueHero().withArmy(WEAK_ARMY).at(4, 0)
      )

    test('clicking a blue hero in a Sanctuary plans no route', async () => {
      const { user } = await setupBlueHeroInShelter()

      await clickTile(user, 4, 0)

      expectNoPreview()
    })

    test('the cursor over a blue hero in a Sanctuary is the arrow', async () => {
      const { user } = await setupBlueHeroInShelter()

      await hoverTile(user, 4, 0)

      expect(getMapCursor()).toBe('arrow')
    })

    test("walking to the player's own hero in a Sanctuary opens the exchange screen", async () => {
      const { user } = await setupApp(
        aShelter().at(4, 0),
        aRedHero().withArmy(STRONG_ARMY).at(0, 0),
        aHero().withId('hero-2').withName('Valeska').withArmy(WEAK_ARMY).at(4, 0)
      )

      await meetHeroAt(user, 4, 0)

      expect(queryHeroExchange()).not.toBeNull()
    })
  })
})
