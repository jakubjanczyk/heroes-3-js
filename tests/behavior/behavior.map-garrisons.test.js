// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  confirmTileClickByDispatch,
  expectHeroAt,
  expectNoPreview,
  getGarrisonEntity,
  getMapCursor,
  hoverTile,
  readOwnerFlags
} from './adventure-map.utils.js'
import {
  createMemoryEventLog,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import { loadAppStyles } from './app-styles.js'
import {
  closeBattleResults,
  getBattleButton,
  LOWEST_ROLLS,
  moveActiveStackTo,
  queryBattleScreen,
  readBattleResultsSide,
  readBattleStacks,
  retreat,
  waitForBattleResults,
  winBattle
} from './battle.utils.js'
import { ARMY_THAT_WINS, aGarrison, aHero, aScenario } from './builders.js'
import { clickHeroInHeroList } from './hero-screen.utils.js'

const stack = (creature, count) => ({ creature, count })

const definitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  monsters: readGameData('monsters.json'),
  garrisons: {
    GARRISON: {
      name: 'Garrison',
      footprint: [
        { x: -1, y: 0 },
        { x: 1, y: 0 }
      ]
    }
  }
}

const ENTRANCE = { x: 1, y: 2 }
const BELOW = { x: 1, y: 3 }
const BEYOND = { x: 1, y: 0 }
const HERO_START = { x: 1, y: 4 }

const PIKEMEN_AND_ARCHERS = [stack('PIKEMAN', 10), null, stack('ARCHER', 4)]

const SWORDSMEN = [stack('SWORDSMAN', 20)]
const ONE_ANGEL = [stack('ANGEL', 1)]

// The garrison spans the whole width of the map, so the only way past it is through it.
const aPassScenario = ({
  creatures = PIKEMEN_AND_ARCHERS,
  army = ARMY_THAT_WINS,
  owner = null
} = {}) =>
  aScenario()
    .withSize(3, 5)
    .withEntities(
      aHero().withName('Sir Christian').withArmy(army).at(HERO_START.x, HERO_START.y),
      aHero().withId('hero-2').withName('Valeska').withArmy(ARMY_THAT_WINS).at(0, 4),
      aGarrison().withCreatures(creatures).ownedBy(owner).at(ENTRANCE.x, ENTRANCE.y)
    )
    .withDefinitions(definitions)

async function setupApp(scenario = aPassScenario(), { eventLog } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    eventLog,
    appConfig: { random: LOWEST_ROLLS, interactionModalTransitionMs: 0 }
  })
}

async function walkTo({ x, y }) {
  confirmTileClickByDispatch(x, y)
  await waitMs()
}

async function captureGarrison(user) {
  await walkTo(ENTRANCE)
  await winBattle(user)
  await waitMs()
}

const readBattleStackNames = () =>
  readBattleStacks()
    .map(({ stack }) => stack)
    .sort()

// The Angel (speed 12) moves first, to where the Swordsmen (speed 5) walk up and attack it; its
// strike back kills 2 of them.
async function retreatAfterSwordsmenLoseTwo(user) {
  await walkTo(ENTRANCE)
  await moveActiveStackTo(user, 6, 9)
  await retreat(user)
  await closeBattleResults(user)
}

describe('map garrisons behavior', () => {
  describe('the way through', () => {
    test('a hero has no route past a garrison with creatures', async () => {
      await setupApp()

      await walkTo(BEYOND)

      expectNoPreview()
      expectHeroAt(HERO_START.x, HERO_START.y)
    })

    test('an empty garrison can be walked through from above as well as from below', async () => {
      await setupApp(aPassScenario({ creatures: [] }))

      await walkTo(BEYOND)
      expectHeroAt(BEYOND.x, BEYOND.y)
      await walkTo(BELOW)

      expectHeroAt(BELOW.x, BELOW.y)
    })
  })

  describe('an empty garrison', () => {
    test.each([
      ['a neutral', null],
      ["blue's", 'blue']
    ])("%s garrison flies the player's flag once their hero has walked through it", async (_whose, owner) => {
      await setupApp(aPassScenario({ creatures: [], owner }))

      await walkTo(BEYOND)

      expect(readOwnerFlags(getGarrisonEntity())).toEqual(['Red player flag'])
    })
  })

  describe('a garrison with an owner', () => {
    test("flies its owner's flag from the start", async () => {
      await setupApp(aPassScenario({ owner: 'blue' }))

      expect(readOwnerFlags(getGarrisonEntity())).toEqual(['Blue player flag'])
    })

    test('lets a hero of its owner walk through without a fight', async () => {
      await setupApp(aPassScenario({ owner: 'red' }))

      await walkTo(BEYOND)

      expect(queryBattleScreen()).toBeNull()
      expectHeroAt(BEYOND.x, BEYOND.y)
    })

    test('shows its owner the visiting cursor, not the swords', async () => {
      const { user } = await setupApp(aPassScenario({ owner: 'red' }))
      await loadAppStyles()

      await hoverTile(user, ENTRANCE.x, ENTRANCE.y)

      expect(getMapCursor()).toBe('visit')
    })

    test('has to be fought by a hero of another player', async () => {
      await setupApp(aPassScenario({ owner: 'blue' }))

      await walkTo(ENTRANCE)

      expect(queryBattleScreen()).toBeTruthy()
      expectHeroAt(BELOW.x, BELOW.y)
    })
  })

  describe('the battle', () => {
    test('the cursor over a garrison with creatures is the swords', async () => {
      const { user } = await setupApp()
      await loadAppStyles()

      await hoverTile(user, ENTRANCE.x, ENTRANCE.y)

      expect(getMapCursor()).toBe('attack')
    })

    test('walking into a garrison starts a battle against its creatures, with the hero on the tile beside it', async () => {
      await setupApp()

      await walkTo(ENTRANCE)

      expect(queryBattleScreen()).toBeTruthy()
      expect(readBattleStackNames()).toEqual(['Angels 10', 'Archers 4', 'Pikemen 10'])
      expectHeroAt(BELOW.x, BELOW.y)
    })

    test('Surrender is disabled, saying there is no hero to surrender to', async () => {
      await setupApp()

      await walkTo(ENTRANCE)

      const surrender = getBattleButton('Surrender')
      expect(surrender.disabled).toBe(true)
      expect(surrender.title).toBe('There is no hero to surrender to')
    })

    test('the results window names the garrison by its strongest creature', async () => {
      const { user } = await setupApp()
      await walkTo(ENTRANCE)

      await user.click(getBattleButton('Auto combat'))
      await waitForBattleResults()

      expect(readBattleResultsSide('Defender')).toEqual(['Archers', 'Defeated'])
    })
  })

  describe('winning', () => {
    test("the garrison flies the player's flag", async () => {
      const { user } = await setupApp()

      await captureGarrison(user)

      expect(readOwnerFlags(getGarrisonEntity())).toEqual(['Red player flag'])
    })

    test('the hero stays beside the garrison', async () => {
      const { user } = await setupApp()

      await captureGarrison(user)

      expect(queryBattleScreen()).toBeNull()
      expectHeroAt(BELOW.x, BELOW.y)
    })

    test("another of the player's heroes then walks through it", async () => {
      const { user } = await setupApp()
      await captureGarrison(user)
      await clickHeroInHeroList(user, 'Valeska')

      await walkTo(BEYOND)

      expectHeroAt(BEYOND.x, BEYOND.y, 'hero-2')
    })
  })

  describe('retreating', () => {
    test('the garrison gets no flag', async () => {
      const { user } = await setupApp(aPassScenario({ creatures: SWORDSMEN, army: ONE_ANGEL }))

      await retreatAfterSwordsmenLoseTwo(user)

      expect(queryBattleScreen()).toBeNull()
      expect(readOwnerFlags(getGarrisonEntity())).toEqual([])
    })

    test('the next hero to attack fights only the creatures that survived', async () => {
      const { user } = await setupApp(aPassScenario({ creatures: SWORDSMEN, army: ONE_ANGEL }))
      await retreatAfterSwordsmenLoseTwo(user)

      await walkTo(ENTRANCE)

      expect(readBattleStackNames()).toEqual(['Angels 10', 'Swordsmen 18'])
    })
  })

  describe('after a reload', () => {
    test('a garrison the player won is still theirs, and empty', async () => {
      const eventLog = createMemoryEventLog()
      const { user } = await setupApp(aPassScenario(), { eventLog })
      await captureGarrison(user)

      await setupApp(aPassScenario(), { eventLog })

      expect(readOwnerFlags(getGarrisonEntity())).toEqual(['Red player flag'])
      await walkTo(BEYOND)
      expectHeroAt(BEYOND.x, BEYOND.y)
    })

    test('a garrison the hero retreated from has the same creatures left', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = () => aPassScenario({ creatures: SWORDSMEN, army: ONE_ANGEL })
      const { user } = await setupApp(scenario(), { eventLog })
      await retreatAfterSwordsmenLoseTwo(user)

      await setupApp(scenario(), { eventLog })
      await walkTo(ENTRANCE)

      expect(readBattleStackNames()).toEqual(['Angels 10', 'Swordsmen 18'])
    })
  })
})
