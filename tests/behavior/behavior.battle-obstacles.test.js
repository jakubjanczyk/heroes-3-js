// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { createMemoryEventLog, readGameData, waitMs } from './app.utils.js'
import {
  clickBattleButton,
  clickBattleHex,
  isBattleHexReachable,
  queryBattleScreen,
  readBattleObstacles,
  readCombatMessages,
  recordStackHexes,
  reloadBattle,
  shootAt,
  startBattle,
  waitForBattleToEnd
} from './battle.utils.js'
import { aHero, aMonster, aScenario } from './builders.js'
import { GRASS, SNOW, WATER } from './terrain-codes.js'

const ONE_HEX = { width: 1, height: 1, blocked: [0] }
const GRASS_ROCK = { ...ONE_HEX, terrains: ['grass'] }
const SNOW_ROCK = { ...ONE_HEX, terrains: ['snow'] }
const BEACH_ROCK = { ...ONE_HEX, terrains: ['beach'] }

const hexIndex = (row, column) => (row - 1) * 17 + column
const fixedObstacle = (hexes) => ({
  terrains: ['grass'],
  fixed: true,
  blocked: hexes.map(([row, column]) => hexIndex(row, column))
})
const CLIFF_HEXES = [
  { row: 3, column: 7 },
  { row: 4, column: 7 },
  { row: 5, column: 7 },
  { row: 5, column: 8 },
  { row: 6, column: 8 },
  { row: 7, column: 8 }
]
const GRASS_CLIFF = fixedObstacle(CLIFF_HEXES.map(({ row, column }) => [row, column]))
const GRASS_RAVINE = fixedObstacle([
  [6, 3],
  [6, 4]
])
const CLIFF_HALF = CLIFF_HEXES.length / 2
const LARGE_ONLY = { GRASS_CLIFF, GRASS_RAVINE }

const stack = (creature, count) => ({ creature, count })
// Rows and columns count from 1 on the screen and from 0 in a scenario.
const rockAt = (row, column) => ({ type: 'GRASS_ROCK', hex: { row: row - 1, column: column - 1 } })

const aFight = ({
  army = [stack('SKELETON', 10)],
  monsterType = 'PIKEMAN',
  monsterCount = 10,
  obstacles,
  terrain = GRASS,
  monsterAt = [1, 0],
  width = 3,
  height = 1
}) => {
  const monster = aMonster()
    .withType(monsterType)
    .withCount(monsterCount)
    .withStacks(1)
    .at(...monsterAt)
  const scenario = aScenario()
    .withSize(width, height)
    .withEntities(
      aHero().withArmy(army),
      obstacles ? monster.withBattlefieldObstacles(obstacles) : monster
    )
    .withDefinitions({
      monsters: readGameData('monsters.json'),
      battleObstacles: { GRASS_ROCK, SNOW_ROCK }
    })
  return terrain === GRASS ? scenario : scenario.withTiles(new Array(width * height).fill(terrain))
}

// The hero's one stack starts on row 6, column 1.
const ROCK_BEFORE_THE_HERO = [rockAt(6, 2)]

const byPosition = (a, b) => a.row - b.row || a.column - b.column

const hasAll = (shown, hexes) =>
  hexes.every((hex) => shown.some(({ row, column }) => row === hex.row && column === hex.column))

const RAVINE_HEXES = [
  { row: 6, column: 3 },
  { row: 6, column: 4 }
]

async function battlefieldsOnTiles(battleObstacles, tileCount) {
  const battlefields = []
  for (let x = 1; x <= tileCount; x++) {
    const scenario = aFight({ width: tileCount + 1, monsterAt: [x, 0] })
    scenario.withDefinitions({ monsters: readGameData('monsters.json'), battleObstacles })
    await startBattle(scenario)
    battlefields.push(readBattleObstacles())
  }
  return battlefields
}

describe('battle obstacles behavior', () => {
  describe('where they stand', () => {
    test('given the monster says where its battlefield obstacles stand then those hexes show an obstacle', async () => {
      await startBattle(aFight({ obstacles: [rockAt(3, 6), rockAt(7, 8)] }))

      expect(readBattleObstacles().sort(byPosition)).toEqual([
        { row: 3, column: 6 },
        { row: 7, column: 8 }
      ])
    })

    test('given a battle on a tile when the same tile is fought on again then the obstacles stand where they stood', async () => {
      await startBattle(aFight({}))
      const first = readBattleObstacles()

      await startBattle(aFight({}))

      expect(readBattleObstacles()).toEqual(first)
    })

    test('given a battle on another tile then the obstacles stand elsewhere', async () => {
      await startBattle(aFight({}))
      const first = readBattleObstacles()

      await startBattle(aFight({ width: 6, monsterAt: [5, 0] }))

      expect(readBattleObstacles()).not.toEqual(first)
    })

    test('given one-hex obstacles then 5 to 12 hexes are blocked', async () => {
      await startBattle(aFight({}))

      expect(readBattleObstacles().length).toBeGreaterThanOrEqual(5)
      expect(readBattleObstacles().length).toBeLessThanOrEqual(12)
    })

    test('given a rolled battlefield then no obstacle stands in the first two or last two columns', async () => {
      await startBattle(aFight({}))

      const columns = readBattleObstacles().map(({ column }) => column)
      expect(Math.min(...columns)).toBeGreaterThanOrEqual(3)
      expect(Math.max(...columns)).toBeLessThanOrEqual(13)
    })

    test('given a battle on snow then it has the snow obstacles', async () => {
      const scenario = aFight({ terrain: SNOW })
      scenario.withDefinitions({
        monsters: readGameData('monsters.json'),
        battleObstacles: { SNOW_ROCK }
      })
      await startBattle(scenario)

      expect(readBattleObstacles().length).toBeGreaterThan(0)
    })

    test('given only snow obstacles when the battle is on grass then the battlefield is clear', async () => {
      const scenario = aFight({})
      scenario.withDefinitions({
        monsters: readGameData('monsters.json'),
        battleObstacles: { SNOW_ROCK }
      })
      await startBattle(scenario)

      expect(readBattleObstacles()).toEqual([])
    })

    test('given a battle with obstacles when the page reloads then they are still there', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aFight({ obstacles: [rockAt(3, 6), rockAt(7, 8)] })
      await startBattle(scenario, { eventLog })

      await reloadBattle(scenario, { eventLog })

      expect(readBattleObstacles().sort(byPosition)).toEqual([
        { row: 3, column: 6 },
        { row: 7, column: 8 }
      ])
    })
  })

  describe('next to water', () => {
    const aFightByTheWater = ({ water: [waterX, waterY], battleObstacles }) => {
      const size = { width: 4, height: 2 }
      const tiles = new Array(size.width * size.height).fill(GRASS)
      tiles[waterY * size.width + waterX] = WATER
      return aFight(size)
        .withTiles(tiles)
        .withDefinitions({ monsters: readGameData('monsters.json'), battleObstacles })
    }

    test("given a battle on a tile next to water then it has the beach's obstacles, not the terrain's", async () => {
      await startBattle(aFightByTheWater({ water: [2, 0], battleObstacles: { BEACH_ROCK } }))
      expect(readBattleObstacles().length).toBeGreaterThan(0)

      await startBattle(aFightByTheWater({ water: [2, 0], battleObstacles: { GRASS_ROCK } }))
      expect(readBattleObstacles()).toEqual([])
    })

    test("given a battle on a tile with water only diagonally next to it then it has the beach's obstacles", async () => {
      await startBattle(aFightByTheWater({ water: [2, 1], battleObstacles: { BEACH_ROCK } }))

      expect(readBattleObstacles().length).toBeGreaterThan(0)
    })

    test("given a battle two tiles from the water then it has the terrain's obstacles", async () => {
      await startBattle(aFightByTheWater({ water: [3, 0], battleObstacles: { GRASS_ROCK } }))

      expect(readBattleObstacles().length).toBeGreaterThan(0)
    })
  })

  describe('moving', () => {
    test('given an obstacle then a stack cannot move onto it', async () => {
      await startBattle(aFight({ obstacles: ROCK_BEFORE_THE_HERO }))

      expect(isBattleHexReachable(6, 2)).toBe(false)
    })

    test('given a rock in the way then a hex straight behind them is reached only by walking around', async () => {
      // Skeletons have speed 4: straight on, column 5 is 4 steps away; around the rock it is 5.
      await startBattle(aFight({ obstacles: ROCK_BEFORE_THE_HERO }))

      expect(isBattleHexReachable(6, 3)).toBe(true)
      expect(isBattleHexReachable(6, 5)).toBe(false)
    })

    test('given a rock in the way when the stack is sent behind it then it walks around it', async () => {
      const { user } = await startBattle(aFight({ obstacles: ROCK_BEFORE_THE_HERO }), {
        battleStepDelayMs: 5
      })
      const stopRecording = recordStackHexes('Skeletons')

      await clickBattleHex(user, 6, 3)
      await waitMs(60)

      const path = stopRecording()
      expect(path.at(-1)).toEqual({ row: 6, column: 3 })
      expect(path).not.toContainEqual({ row: 6, column: 2 })
    })

    test('given a flying stack then it flies over the obstacles but cannot land on one', async () => {
      // Angels fly with speed 12.
      await startBattle(aFight({ army: [stack('ANGEL', 1)], obstacles: ROCK_BEFORE_THE_HERO }))

      expect(isBattleHexReachable(6, 2)).toBe(false)
      expect(isBattleHexReachable(6, 13)).toBe(true)
    })
  })

  describe('shooting and Auto combat', () => {
    test('given an obstacle between a shooter and its target then the shot does full damage', async () => {
      const clear = await startBattle(aFight({ army: [stack('MARKSMAN', 5)], obstacles: [] }))
      await shootAt(clear.user, 6, 15)
      const withoutObstacles = readCombatMessages()

      const blocked = await startBattle(
        aFight({ army: [stack('MARKSMAN', 5)], obstacles: [rockAt(6, 7), rockAt(6, 8)] })
      )
      await shootAt(blocked.user, 6, 15)

      expect(readCombatMessages()).toEqual(withoutObstacles)
    })

    test('given obstacles between the armies when Auto combat plays the battle then it ends', async () => {
      const { user } = await startBattle(
        aFight({
          army: [stack('SWORDSMAN', 20)],
          obstacles: [rockAt(5, 8), rockAt(6, 8), rockAt(7, 8), rockAt(6, 9)]
        })
      )

      await clickBattleButton(user, 'Auto combat')
      await waitForBattleToEnd()

      expect(queryBattleScreen()).toBeNull()
    })
  })

  describe('large fixed obstacles', () => {
    const withLarge = (fight, battleObstacles = { GRASS_ROCK, ...LARGE_ONLY }) => {
      fight.withDefinitions({ monsters: readGameData('monsters.json'), battleObstacles })
      return fight
    }

    test('given the monster names a large obstacle then its fixed hexes show an obstacle', async () => {
      await startBattle(withLarge(aFight({ obstacles: [{ type: 'GRASS_CLIFF' }] })))

      expect(readBattleObstacles().sort(byPosition)).toEqual(CLIFF_HEXES)
    })

    test('given a large obstacle then a stack cannot move onto its hexes', async () => {
      await startBattle(withLarge(aFight({ obstacles: [{ type: 'GRASS_RAVINE' }] })))

      expect(isBattleHexReachable(6, 3)).toBe(false)
      expect(isBattleHexReachable(6, 2)).toBe(true)
    })

    test('given a terrain with large obstacles then some battles have one, some none and none has two', async () => {
      const battlefields = await battlefieldsOnTiles(LARGE_ONLY, 12)

      const withCliff = battlefields.filter((shown) => hasAll(shown, CLIFF_HEXES))
      const withRavine = battlefields.filter((shown) => hasAll(shown, RAVINE_HEXES))
      const clear = battlefields.filter((shown) => shown.length === 0)
      expect(withCliff.length + withRavine.length).toBeGreaterThan(0)
      expect(clear.length).toBeGreaterThan(0)
      expect(withCliff.length + withRavine.length + clear.length).toBe(battlefields.length)
    })

    test('given a terrain with no large obstacles then no battle has one', async () => {
      const battlefields = await battlefieldsOnTiles(
        { GRASS_ROCK, SNOW_CLIFF: { ...GRASS_CLIFF, terrains: ['snow'] } },
        6
      )

      expect(battlefields.some((shown) => hasAll(shown, CLIFF_HEXES))).toBe(false)
    })

    test('given a large obstacle then the usual ones stand apart from it and block 5 to 12 hexes less half of its', async () => {
      const battlefields = await battlefieldsOnTiles({ GRASS_ROCK, GRASS_CLIFF }, 12)
      const withCliff = battlefields.filter((shown) => hasAll(shown, CLIFF_HEXES))

      expect(withCliff.length).toBeGreaterThan(0)
      for (const shown of withCliff) {
        const rocks = shown.length - CLIFF_HEXES.length
        expect(rocks).toBeGreaterThanOrEqual(5 - CLIFF_HALF)
        expect(rocks).toBeLessThanOrEqual(12 - CLIFF_HALF)
        expect(new Set(shown.map(({ row, column }) => `${row},${column}`)).size).toBe(shown.length)
      }
    })

    test('given a large obstacle when the page reloads then it is still there', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = withLarge(aFight({ obstacles: [{ type: 'GRASS_CLIFF' }] }))
      await startBattle(scenario, { eventLog })

      await reloadBattle(scenario, { eventLog })

      expect(readBattleObstacles().sort(byPosition)).toEqual(CLIFF_HEXES)
    })
  })
})
