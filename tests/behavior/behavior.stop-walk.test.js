// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  clickTile,
  dispatchTileClick,
  expectHeroAt,
  expectPreviewTargetAt,
  expectResourcePresent
} from './adventure-map.utils.js'
import {
  clickEndTurn,
  expectMovementPoints,
  getMoveButton,
  getResourceBarItems
} from './adventure-panels.utils.js'
import { createMemoryEventLog, pressKey, setupMovementBehaviorApp, waitMs } from './app.utils.js'
import { aHero, aResource, aScenario } from './builders.js'

const STEP_MS = 100
const PARTWAY_THROUGH_SECOND_STEP = STEP_MS + STEP_MS / 2
const LONG_ENOUGH_TO_FINISH_ANY_WALK = 20 * STEP_MS
const ROUTE_END = { x: 5, y: 0 }
const TILE_AFTER_SECOND_STEP = { x: 2, y: 0 }
const TWO_GRASS_STEPS = 200
const GOLD_PILE_DEFINITIONS = { resources: { GOLD_PILE: { name: 'Gold', amount: 100 } } }

const aRowScenario = (...entities) =>
  aScenario()
    .withSize(10, 3)
    .withEntities(aHero().at(0, 0), ...entities)

async function setupApp(scenario = aRowScenario(), { eventLog } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    movementStepDelayMs: STEP_MS,
    eventLog
  })
}

async function startWalkTo(user, { x, y }) {
  await clickTile(user, x, y)
  await clickTile(user, x, y)
}

async function startWalkAndStopIt(user) {
  await startWalkTo(user, ROUTE_END)
  await waitMs(PARTWAY_THROUGH_SECOND_STEP)
  await clickTile(user, 8, 2)
  await waitMs(LONG_ENOUGH_TO_FINISH_ANY_WALK)
}

describe('stopping a walk behavior', () => {
  test('given the hero walks a 5-step route when the player clicks the map then the hero stops on the next tile', async () => {
    const { user } = await setupApp()

    await startWalkAndStopIt(user)

    expectHeroAt(TILE_AFTER_SECOND_STEP.x, TILE_AFTER_SECOND_STEP.y)
  })

  test('given the walk is stopped then only the steps taken are paid for', async () => {
    const { user } = await setupApp()

    await startWalkAndStopIt(user)

    expectMovementPoints(1500 - TWO_GRASS_STEPS)
  })

  test('given the walk is stopped then the rest of the route is still drawn and the Move button is enabled', async () => {
    const { user } = await setupApp()

    await startWalkAndStopIt(user)

    expectPreviewTargetAt(ROUTE_END.x, ROUTE_END.y)
    expect(getMoveButton().disabled).toBe(false)
  })

  test('given the walk is stopped when the player clicks Move then the hero walks on to the target', async () => {
    const { user } = await setupApp()
    await startWalkAndStopIt(user)

    await user.click(getMoveButton())
    await waitMs(LONG_ENOUGH_TO_FINISH_ANY_WALK)

    expectHeroAt(ROUTE_END.x, ROUTE_END.y)
  })

  test('given the hero walks a 5-step route when the player presses a key then the hero stops on the next tile', async () => {
    const { user } = await setupApp()
    await startWalkTo(user, ROUTE_END)
    await waitMs(PARTWAY_THROUGH_SECOND_STEP)

    await pressKey(user, 'a')
    await waitMs(LONG_ENOUGH_TO_FINISH_ANY_WALK)

    expectHeroAt(TILE_AFTER_SECOND_STEP.x, TILE_AFTER_SECOND_STEP.y)
  })

  test('given the walk is stopped by a click on a far tile then the route still ends at the first target', async () => {
    const { user } = await setupApp()

    await startWalkAndStopIt(user)
    await user.click(getMoveButton())
    await waitMs(LONG_ENOUGH_TO_FINISH_ANY_WALK)

    expectHeroAt(ROUTE_END.x, ROUTE_END.y)
  })

  test('given the hero walks to a resource pile when the walk is stopped short of it then the pile stays and the resources are unchanged', async () => {
    const { user } = await setupApp(
      aRowScenario(aResource().withId('resource-1').at(ROUTE_END.x, ROUTE_END.y))
        .withoutStartingResources()
        .withDefinitions(GOLD_PILE_DEFINITIONS)
    )
    const resourcesBefore = getResourceBarItems()

    await startWalkAndStopIt(user)

    expectResourcePresent('resource-1')
    expect(getResourceBarItems()).toEqual(resourcesBefore)
  })

  test('given the walk is stopped when the app reloads then the hero is where they stopped and the route is still there', async () => {
    const eventLog = createMemoryEventLog()
    const { user } = await setupApp(aRowScenario(), { eventLog })
    await startWalkAndStopIt(user)

    await setupApp(aRowScenario(), { eventLog })

    expectHeroAt(TILE_AFTER_SECOND_STEP.x, TILE_AFTER_SECOND_STEP.y)
    expectPreviewTargetAt(ROUTE_END.x, ROUTE_END.y)
  })

  test('given a blue hero the player can see walks when the player clicks the map then the blue hero walks its whole route', async () => {
    const { user } = await setupApp(
      aScenario()
        .withSize(20, 3)
        .withEntities(
          aHero().at(0, 0),
          aHero().withId('hero-2').ownedBy('blue').at(5, 2),
          aResource().withId('pile').at(12, 2)
        )
    )
    await clickEndTurn(user)
    await waitMs(PARTWAY_THROUGH_SECOND_STEP)

    dispatchTileClick(0, 2)
    await waitMs(LONG_ENOUGH_TO_FINISH_ANY_WALK)

    expectHeroAt(11, 2, 'hero-2')
  })
})
