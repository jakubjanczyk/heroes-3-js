// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  confirmMove,
  dispatchTileClick,
  expectHeroAt,
  expectPreviewOverLimitTargetAt,
  getPreviewOverLimitDashAt
} from './adventure-map.utils.js'
import { answerMessage, expectMovementPoints } from './adventure-panels.utils.js'
import { createMemoryEventLog, setupMovementBehaviorApp } from './app.utils.js'
import { aCreatureDefinition, aHero, aScenario } from './builders.js'
import { clickCreatureWindowButton } from './creature-window.utils.js'
import {
  clickHeroInHeroList,
  clickHeroScreenArmySlot,
  closeHeroScreen
} from './hero-screen.utils.js'
import { GRASS, SNOW } from './terrain-codes.js'

const HERO_NAME = 'Sir Christian'
const FULL_DAY = 1560
const NATIVE_STEP = 100
const NATIVE_DIAGONAL_STEP = 141
const SNOW_STEP = 150

const CREATURES = {
  GREMLIN: aCreatureDefinition().withName('Gremlin').withFaction('SNOWY').build(),
  GARGOYLE: aCreatureDefinition().withName('Gargoyle').withFaction('SNOWY').build(),
  PIKEMAN: aCreatureDefinition().withName('Pikeman').withFaction('GRASSY').build(),
  PEASANT: aCreatureDefinition().withName('Peasant').withFaction('NEUTRAL').build()
}

const FACTIONS = {
  SNOWY: { nativeTerrain: 'snow' },
  GRASSY: { nativeTerrain: 'grass' },
  NEUTRAL: {}
}

const stack = (creature, count = 5) => ({ creature, count })
const SNOW_ARMY = [stack('GREMLIN'), stack('GARGOYLE')]

const snowRow = (length) => new Array(length).fill(SNOW)

const aNativeTerrainScenario = ({ army = SNOW_ARMY, width = 2, height = 1, tiles, skills }) => {
  const hero = aHero().withName(HERO_NAME).withArmy(army)
  if (skills) {
    hero.withSecondarySkills(skills)
  }
  return aScenario()
    .withSize(width, height)
    .withTiles(tiles)
    .withEntities(hero)
    .withDefinitions({ monsters: CREATURES, factions: FACTIONS })
}

const setupApp = (scenario, { eventLog } = {}) =>
  setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { interactionModalTransitionMs: 0 },
    eventLog
  })

describe('native terrain behavior', () => {
  test('given an army all native to snow when the hero takes a straight step on snow then it costs 100', async () => {
    const { user } = await setupApp(aNativeTerrainScenario({ tiles: [SNOW, SNOW] }))

    await confirmMove(user, 1, 0)

    expectHeroAt(1, 0)
    expectMovementPoints(FULL_DAY - NATIVE_STEP, FULL_DAY)
  })

  test('given an army all native to snow when the hero takes a diagonal step on snow then it costs 141', async () => {
    const { user } = await setupApp(
      aNativeTerrainScenario({ width: 2, height: 2, tiles: snowRow(4) })
    )

    await confirmMove(user, 1, 1)

    expectHeroAt(1, 1)
    expectMovementPoints(FULL_DAY - NATIVE_DIAGONAL_STEP, FULL_DAY)
  })

  test.each([
    ['a neutral', 'PEASANT'],
    ['another faction’s', 'PIKEMAN']
  ])('given a snow army with %s stack when the hero steps on snow then it costs 150', async (_, creature) => {
    const { user } = await setupApp(
      aNativeTerrainScenario({ army: [...SNOW_ARMY, stack(creature)], tiles: [SNOW, SNOW] })
    )

    await confirmMove(user, 1, 0)

    expectMovementPoints(FULL_DAY - SNOW_STEP, FULL_DAY)
  })

  test('given an army native to grass when the hero steps on snow then it costs 150', async () => {
    const { user } = await setupApp(
      aNativeTerrainScenario({ army: [stack('PIKEMAN')], tiles: [SNOW, SNOW] })
    )

    await confirmMove(user, 1, 0)

    expectMovementPoints(FULL_DAY - SNOW_STEP, FULL_DAY)
  })

  test('given an army native to snow when the hero steps from snow onto grass then the snow left counts and it costs 100', async () => {
    const { user } = await setupApp(aNativeTerrainScenario({ tiles: [SNOW, GRASS] }))

    await confirmMove(user, 1, 0)

    expectMovementPoints(FULL_DAY - NATIVE_STEP, FULL_DAY)
  })

  test('given an army native to snow and Basic Pathfinding when the hero steps on snow then it costs 100', async () => {
    const { user } = await setupApp(
      aNativeTerrainScenario({
        tiles: [SNOW, SNOW],
        skills: [{ skill: 'PATHFINDING', level: 'BASIC' }]
      })
    )

    await confirmMove(user, 1, 0)

    expectMovementPoints(FULL_DAY - NATIVE_STEP, FULL_DAY)
  })

  test('given an army native to snow and a long snow route when the preview is shown then fifteen steps fit today', async () => {
    await setupApp(aNativeTerrainScenario({ width: 17, tiles: snowRow(17) }))

    dispatchTileClick(16, 0)

    expect(getPreviewOverLimitDashAt(15, 0)).toBeFalsy()
    expectPreviewOverLimitTargetAt(16, 0)
  })

  test('given a snow army with a neutral stack when the stack is dismissed then a step on snow costs 100', async () => {
    const { user } = await setupApp(
      aNativeTerrainScenario({ army: [...SNOW_ARMY, stack('PEASANT')], tiles: [SNOW, SNOW] })
    )
    await clickHeroInHeroList(user, HERO_NAME)
    await clickHeroScreenArmySlot(user, 3)
    await clickHeroScreenArmySlot(user, 3)
    await clickCreatureWindowButton(user, 'Dismiss')
    await answerMessage(user, 'Yes')
    await closeHeroScreen(user)

    await confirmMove(user, 1, 0)

    expectMovementPoints(FULL_DAY - NATIVE_STEP, FULL_DAY)
  })

  test('given an army native to snow when the page reloads then a step on snow still costs 100', async () => {
    const eventLog = createMemoryEventLog()
    const scenario = aNativeTerrainScenario({ width: 3, tiles: snowRow(3) })
    const { user } = await setupApp(scenario, { eventLog })
    await confirmMove(user, 1, 0)

    const { user: userAfterReload } = await setupApp(scenario, { eventLog })
    await confirmMove(userAfterReload, 2, 0)

    expectMovementPoints(FULL_DAY - 2 * NATIVE_STEP, FULL_DAY)
  })
})
