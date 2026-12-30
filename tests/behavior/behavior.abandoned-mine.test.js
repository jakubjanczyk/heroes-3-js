// @vitest-environment jsdom
import { within } from '@testing-library/dom'
import { describe, expect, test } from 'vitest'
import {
  confirmTileClickByDispatch,
  expectHeroAt,
  getHeroEntity,
  getMineEntity,
  getTerrainTile,
  holdRightButtonOn,
  readInfoPopupLines,
  readOwnerFlags
} from './adventure-map.utils.js'
import {
  answerMessage,
  closeInteractionModal,
  endTurns,
  expectInteractionModalClosed,
  expectResourceTotal,
  readCapturedMine,
  readMessage
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import { loadAppStyles } from './app-styles.js'
import {
  clickBattleHex,
  closeBattleResults,
  getBattleScreen,
  LOWEST_ROLLS,
  queryBattleScreen,
  readBattleObstacles,
  readBattleStacks,
  retreat,
  winBattle
} from './battle.utils.js'
import { ARMY_THAT_WINS, aHero, aMine, aScenario } from './builders.js'
import { GRASS, SUBTERRANEAN, WATER } from './terrain-codes.js'

const ENTER_QUESTION =
  'You come upon an abandoned mine.  The mine appears to be infested with Troglodytes.  Do you wish to enter?'
const RESTORED = 'You beat the Troglodytes and are able to restore the mine to production.'

const HIGHEST_ROLLS = () => 0.999

const gameDefinitions = {
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  mines: {
    ABANDONED_MINE: {
      name: 'Abandoned Mine',
      battleTerrain: 'subterranean',
      guards: { creature: 'TROGLODYTE', min: 10, max: 12 },
      incomes: [
        { resource: 'ORE_PILE', amount: 2 },
        { resource: 'GEMS_PILE', amount: 1 },
        { resource: 'GOLD_PILE', amount: 1000 }
      ]
    }
  },
  battleObstacles: {
    CAVE_ROCK: { width: 1, height: 1, blocked: [0], terrains: ['subterranean'] }
  }
}

const anAbandonedMine = () => aMine().withType('ABANDONED_MINE').at(2, 1)

const aHeroWhoWins = () => aHero().at(2, 2).withArmy(ARMY_THAT_WINS)

const aHeroWithMarksmen = () =>
  aHero()
    .at(2, 2)
    .withArmy([{ creature: 'MARKSMAN', count: 10 }])

const aSecondHero = () => aHero().withId('hero-2').at(3, 2)

const SUBTERRANEAN_TILE = { x: 4, y: 0 }
const TILES = new Array(15).fill(GRASS)
TILES[SUBTERRANEAN_TILE.x] = SUBTERRANEAN
const WATER_NEXT_TO_THE_MINE = TILES.with(13, WATER)

async function setupMine({
  hero = aHeroWhoWins(),
  otherHeroes = [],
  mine = anAbandonedMine(),
  tiles = TILES,
  random = LOWEST_ROLLS,
  eventLog
} = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(5, 3)
      .withTiles(tiles)
      .withEntities(hero, ...otherHeroes, mine)
      .withDefinitions(gameDefinitions)
      .build(),
    appConfig: { random },
    eventLog
  })
}

async function walkTo(x, y) {
  confirmTileClickByDispatch(x, y)
  await flushMicrotasks()
}

const enterMine = () => walkTo(2, 1)
const leaveMine = () => walkTo(2, 2)

async function fightGuards(user) {
  await enterMine()
  await answerMessage(user, 'Yes')
  await flushMicrotasks()
}

async function beatGuards(user) {
  await fightGuards(user)
  await winBattle(user)
  await flushMicrotasks()
}

async function takeMine(user) {
  await beatGuards(user)
  await closeInteractionModal(user)
}

const SURVIVING_TROGLODYTES = 'Troglodytes 6'

async function killSomeGuardsAndRetreat(user) {
  await fightGuards(user)
  await clickBattleHex(user, 6, 15)
  await waitMs()
  await retreat(user)
  await closeBattleResults(user)
  await flushMicrotasks()
}

const readGuardStack = () => readBattleStacks().find(({ column }) => column === 15)?.stack

const backgroundOf = (element) => window.getComputedStyle(element).backgroundColor

describe('abandoned mine', () => {
  describe('entering', () => {
    test('asks whether to enter the mine infested with Troglodytes', async () => {
      await setupMine()

      await enterMine()

      expect(readMessage()).toBe(ENTER_QUESTION)
    })

    test('No leaves the mine unflagged, with no battle', async () => {
      const { user } = await setupMine()
      await enterMine()

      await answerMessage(user, 'No')
      await flushMicrotasks()

      expect(queryBattleScreen()).toBeNull()
      expect(readOwnerFlags(getMineEntity())).toEqual([])
      expectHeroAt(2, 1)
    })

    test('Yes starts a battle against its Troglodytes', async () => {
      const { user } = await setupMine()

      await fightGuards(user)

      expect(readGuardStack()).toBe('Troglodytes 10')
    })

    test('the battle is on subterranean ground, though the mine stands on grass', async () => {
      await loadAppStyles()
      const { user } = await setupMine()

      await fightGuards(user)

      const ground = within(getBattleScreen()).getByLabelText('Battlefield ground')
      expect(backgroundOf(ground)).toBe(
        backgroundOf(getTerrainTile(SUBTERRANEAN_TILE.x, SUBTERRANEAN_TILE.y))
      )
    })

    test('the battlefield has subterranean obstacles, though the mine stands on grass', async () => {
      const { user } = await setupMine()

      await fightGuards(user)

      expect(readBattleObstacles().length).toBeGreaterThan(0)
    })

    test('the battle in a mine next to water has subterranean obstacles', async () => {
      const { user } = await setupMine({ tiles: WATER_NEXT_TO_THE_MINE })

      await fightGuards(user)

      expect(readBattleObstacles().length).toBeGreaterThan(0)
    })
  })

  describe('winning', () => {
    test('says the mine is restored to production', async () => {
      const { user } = await setupMine()

      await beatGuards(user)

      expect(readMessage()).toBe(RESTORED)
    })

    test('flags the mine for the player', async () => {
      const { user } = await setupMine()

      await takeMine(user)

      expect(readOwnerFlags(getMineEntity())).toEqual(['Red player flag'])
    })

    test('shows in the info box what the mine gives a day', async () => {
      const { user } = await setupMine()

      await takeMine(user)

      expect(readCapturedMine()).toEqual({ name: 'Abandoned Mine', income: 'Ore 2 per day' })
    })

    test('pays the income from the next day', async () => {
      const { user } = await setupMine()
      await takeMine(user)
      expectResourceTotal('Ore', 0)

      await endTurns(user, 1)

      expectResourceTotal('Ore', 2)
    })

    test('entering it again asks nothing', async () => {
      const { user } = await setupMine()
      await takeMine(user)
      await leaveMine()

      await enterMine()

      expectHeroAt(2, 1)
      expectInteractionModalClosed()
    })
  })

  describe('losing', () => {
    test('retreating leaves the mine unflagged', async () => {
      const { user } = await setupMine({ hero: aHeroWithMarksmen() })

      await killSomeGuardsAndRetreat(user)

      expect(getHeroEntity()).toBeNull()
      expect(readOwnerFlags(getMineEntity())).toEqual([])
    })

    test('another hero fights only the Troglodytes that survived', async () => {
      const { user } = await setupMine({ hero: aHeroWithMarksmen(), otherHeroes: [aSecondHero()] })
      await killSomeGuardsAndRetreat(user)

      await fightGuards(user)

      expect(readGuardStack()).toBe(SURVIVING_TROGLODYTES)
    })

    test('the Troglodytes that survived do not grow or come back in a new week', async () => {
      const { user } = await setupMine({ hero: aHeroWithMarksmen(), otherHeroes: [aSecondHero()] })
      await killSomeGuardsAndRetreat(user)

      await endTurns(user, 7)
      await fightGuards(user)

      expect(readGuardStack()).toBe(SURVIVING_TROGLODYTES)
    })
  })

  describe('what the draw gives', () => {
    test.each([
      {
        rolls: 'lowest',
        random: LOWEST_ROLLS,
        gives: 'fewest guards and the first resource',
        guards: 'Troglodytes 10',
        income: 'Ore 2 per day'
      },
      {
        rolls: 'highest',
        random: HIGHEST_ROLLS,
        gives: 'most guards and the last resource',
        guards: 'Troglodytes 12',
        income: 'Gold 1000 per day'
      }
    ])('the $rolls roll gives the $gives', async ({ random, guards, income }) => {
      const { user } = await setupMine({ random })

      await fightGuards(user)
      const guardStack = readGuardStack()
      await winBattle(user)
      await closeInteractionModal(user)

      expect(guardStack).toBe(guards)
      expect(readCapturedMine().income).toBe(income)
    })

    test('a scenario naming one resource always gets that one', async () => {
      const { user } = await setupMine({ mine: anAbandonedMine().withResources(['GEMS_PILE']) })

      await takeMine(user)

      expect(readCapturedMine().income).toBe('Gems 1 per day')
    })
  })

  describe('after a reload', () => {
    test('the mine has the same guards and gives the same resource', async () => {
      const eventLog = createMemoryEventLog()
      await setupMine({ eventLog, random: LOWEST_ROLLS })

      const { user } = await setupMine({ eventLog, random: HIGHEST_ROLLS })
      await fightGuards(user)
      const guardStack = readGuardStack()
      await winBattle(user)
      await closeInteractionModal(user)

      expect(guardStack).toBe('Troglodytes 10')
      expect(readCapturedMine().income).toBe('Ore 2 per day')
    })

    test("a taken mine is still the player's and still pays", async () => {
      const eventLog = createMemoryEventLog()
      const { user } = await setupMine({ eventLog })
      await takeMine(user)

      const reloaded = await setupMine({ eventLog })
      await endTurns(reloaded.user, 1)

      expect(readOwnerFlags(getMineEntity())).toEqual(['Red player flag'])
      expectResourceTotal('Ore', 2)
    })
  })

  test('a mine blue has taken is flagged without a fight', async () => {
    await setupMine({ mine: anAbandonedMine().ownedBy('blue') })

    await enterMine()

    expectInteractionModalClosed()
    expect(queryBattleScreen()).toBeNull()
    expect(readOwnerFlags(getMineEntity())).toEqual(['Red player flag'])
  })

  describe('popup', () => {
    test('says only "Abandoned Mine" before it is taken', async () => {
      const { user } = await setupMine()

      await holdRightButtonOn(user, 1, 1)

      expect(readInfoPopupLines()).toEqual(['Abandoned Mine'])
    })

    test('names the owner and the resource once taken', async () => {
      const { user } = await setupMine()
      await takeMine(user)

      await holdRightButtonOn(user, 1, 1)

      expect(readInfoPopupLines()).toEqual(['Abandoned Mine', '(Red)', '(Ore)'])
    })
  })
})
