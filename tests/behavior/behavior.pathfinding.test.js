// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  confirmMove,
  dispatchTileClick,
  expectHeroAt,
  expectPreviewOverLimitDashAt,
  expectPreviewOverLimitTargetAt,
  getPreviewOverLimitDashAt
} from './adventure-map.utils.js'
import { expectMovementPoints } from './adventure-panels.utils.js'
import { createMemoryEventLog, setupMovementBehaviorApp } from './app.utils.js'
import { aHero, aScenario } from './builders.js'
import { DIRT_ROAD, GRASS, ROUGH, SAND, SWAMP } from './terrain-codes.js'

const aPathfinder = (level) => aHero().withSecondarySkills([{ skill: 'PATHFINDING', level }])

const swampRow = (length) => new Array(length).fill(SWAMP)

const setupApp = (scenario, { eventLog } = {}) =>
  setupMovementBehaviorApp({ loadGameOptions: scenario.build(), eventLog })

const aPathfindingScenario = ({ level = 'BASIC', width = 2, height = 1, tiles }) =>
  aScenario().withSize(width, height).withTiles(tiles).withEntities(aPathfinder(level))

describe('Pathfinding behavior', () => {
  describe('a straight step', () => {
    test.each([
      ['Basic', 'BASIC', 1350],
      ['Advanced', 'ADVANCED', 1375],
      ['Expert', 'EXPERT', 1400]
    ])('given %s Pathfinding on swamp when the hero takes one straight step then it costs less', async (_, level, expectedMovementPoints) => {
      const { user } = await setupApp(aPathfindingScenario({ level, tiles: [SWAMP, GRASS] }))

      await confirmMove(user, 1, 0)

      expectHeroAt(1, 0)
      expectMovementPoints(expectedMovementPoints)
    })

    test.each([
      ['Basic', 'BASIC', 1375],
      ['Advanced', 'ADVANCED', 1400]
    ])('given %s Pathfinding on sand when the hero takes one straight step then it costs less', async (_, level, expectedMovementPoints) => {
      const { user } = await setupApp(aPathfindingScenario({ level, tiles: [SAND, GRASS] }))

      await confirmMove(user, 1, 0)

      expectMovementPoints(expectedMovementPoints)
    })

    test('given Basic Pathfinding on rough when the hero takes one straight step then it costs 100', async () => {
      const { user } = await setupApp(aPathfindingScenario({ tiles: [ROUGH, GRASS] }))

      await confirmMove(user, 1, 0)

      expectMovementPoints(1400)
    })

    test('given Expert Pathfinding on grass when the hero takes one straight step then it still costs 100', async () => {
      const { user } = await setupApp(
        aPathfindingScenario({ level: 'EXPERT', tiles: [GRASS, GRASS] })
      )

      await confirmMove(user, 1, 0)

      expectMovementPoints(1400)
    })
  })

  test('given Basic Pathfinding on swamp when the hero takes one diagonal step then it costs 212', async () => {
    const { user } = await setupApp(
      aPathfindingScenario({ width: 2, height: 2, tiles: [SWAMP, GRASS, GRASS, GRASS] })
    )

    await confirmMove(user, 1, 1)

    expectHeroAt(1, 1)
    expectMovementPoints(1288)
  })

  test('given Pathfinding and a road across a swamp when the hero moves along it then the step costs the road', async () => {
    const { user } = await setupApp(
      aPathfindingScenario({ level: 'EXPERT', tiles: [SWAMP, SWAMP] }).withRoads([
        DIRT_ROAD,
        DIRT_ROAD
      ])
    )

    await confirmMove(user, 1, 0)

    expectMovementPoints(1425)
  })

  test('given Basic Pathfinding and a long swamp route when the preview is shown then only the steps after the tenth are red', async () => {
    await setupApp(aPathfindingScenario({ width: 13, tiles: swampRow(13) }))

    dispatchTileClick(12, 0)

    expect(getPreviewOverLimitDashAt(10, 0)).toBeFalsy()
    expectPreviewOverLimitDashAt(11, 0)
    expectPreviewOverLimitTargetAt(12, 0)
  })

  test('given Basic Pathfinding when the hero has walked nine swamp tiles then the 150 points left are kept', async () => {
    const { user } = await setupApp(aPathfindingScenario({ width: 13, tiles: swampRow(13) }))

    await confirmMove(user, 9, 0)

    expectHeroAt(9, 0)
    expectMovementPoints(150)
  })

  test('given Advanced Pathfinding and a swamp patch that costs more to cross than to go around without the skill then the route crosses it', async () => {
    const { user } = await setupApp(
      aPathfindingScenario({
        level: 'ADVANCED',
        width: 4,
        height: 2,
        tiles: [GRASS, SWAMP, SWAMP, GRASS, GRASS, GRASS, GRASS, GRASS]
      })
    )

    await confirmMove(user, 3, 0)

    expectHeroAt(3, 0)
    expectMovementPoints(1150)
  })

  test('given a hero with Pathfinding when the page reloads then a step on swamp still costs less', async () => {
    const eventLog = createMemoryEventLog()
    const scenario = aPathfindingScenario({ width: 3, tiles: swampRow(3) })
    const { user: firstUser } = await setupApp(scenario, { eventLog })
    await confirmMove(firstUser, 1, 0)

    const { user } = await setupApp(scenario, { eventLog })
    await confirmMove(user, 2, 0)

    expectHeroAt(2, 0)
    expectMovementPoints(1200)
  })
})
