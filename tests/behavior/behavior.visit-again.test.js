// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { clickTile, confirmTileClickByDispatch, expectHeroAt } from './adventure-map.utils.js'
import { expectMovementPoints, getNextHeroButton } from './adventure-panels.utils.js'
import { holdKey, pressKey, readGameData, setupMovementBehaviorApp, waitMs } from './app.utils.js'
import { queryBattleScreen } from './battle.utils.js'
import {
  ARMY_THAT_WINS,
  aGarrison,
  aHero,
  aMonolith,
  aMonster,
  aScenario,
  aTown
} from './builders.js'
import { closeGarrisonWindow, queryGarrisonWindow } from './garrison-window.utils.js'
import { leaveTown, queryTownScreen } from './town-screen.utils.js'

const SPACE = ' '
const STEP_MS = 100
const DURING_THE_FIRST_STEP = STEP_MS / 2
const LONG_ENOUGH_TO_FINISH_ANY_WALK = 20 * STEP_MS

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  monsters: readGameData('monsters.json'),
  towns: readGameData('towns.json'),
  buildings: readGameData('buildings.json'),
  garrisons: { GARRISON: { name: 'Garrison', footprint: [] } },
  monoliths: { TWO_WAY: { name: 'Two Way', set: 'GREEN', isEntrance: true, isExit: true } }
}

const MONOLITH = { x: 2, y: 5 }
const NEXT_TO_THE_MONOLITH = { x: 2, y: 6 }
const A_FULL_DAY_FROM_THE_MONOLITH = { x: 22, y: 5 }
const OTHER_MONOLITH = { x: 25, y: 12 }
const FIRST_TILE_OF_THE_WALK = { x: 26, y: 12 }
const ROUTE_END = { x: 30, y: 12 }
const VISITED_TILE = { x: 10, y: 10 }
const BELOW_THE_VISITED_TILE = { x: 10, y: 11 }

const at = (entity, { x, y }) => entity.at(x, y)

const theHero = () => aHero().withName('Christian').withArmy(ARMY_THAT_WINS)
const twoWay = (id, tile) => at(aMonolith().withId(id).withType('TWO_WAY'), tile)
const aTwoWayPair = () => [twoWay('gate-1', MONOLITH), twoWay('gate-2', OTHER_MONOLITH)]

async function setupApp(entities, options = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(50, 24)
      .withEntities(...entities)
      .withDefinitions(gameDefinitions)
      .build(),
    ...options
  })
}

async function walkTo({ x, y }) {
  confirmTileClickByDispatch(x, y)
  await waitMs()
}

const expectChristianAt = ({ x, y }) => expectHeroAt(x, y, 'hero-1')

describe('visiting again with Space behavior', () => {
  test('Space on a Two Way monolith takes a hero with no movement points left back to the other one', async () => {
    const { user } = await setupApp([at(theHero(), A_FULL_DAY_FROM_THE_MONOLITH), ...aTwoWayPair()])
    await walkTo(MONOLITH)
    expectChristianAt(OTHER_MONOLITH)
    expectMovementPoints(0, 2000)

    await pressKey(user, SPACE)

    expectChristianAt(MONOLITH)
  })

  test('holding Space down takes the hero through once', async () => {
    await setupApp([at(theHero(), NEXT_TO_THE_MONOLITH), ...aTwoWayPair()])
    await walkTo(MONOLITH)

    await holdKey(SPACE)

    expectChristianAt(MONOLITH)
  })

  test("in the player's town, the town screen opens", async () => {
    const { user } = await setupApp([
      at(theHero(), BELOW_THE_VISITED_TILE),
      at(aTown().ownedByPlayer(), VISITED_TILE)
    ])
    await walkTo(VISITED_TILE)
    await leaveTown(user)
    expect(queryTownScreen()).toBeNull()

    await pressKey(user, SPACE)

    expect(queryTownScreen()).toBeTruthy()
  })

  test("on the player's garrison, its window opens and there is no battle", async () => {
    const { user } = await setupApp([
      at(theHero(), BELOW_THE_VISITED_TILE),
      at(
        aGarrison()
          .ownedBy('red')
          .withCreatures([{ creature: 'PIKEMAN', count: 10 }]),
        VISITED_TILE
      )
    ])
    await walkTo(VISITED_TILE)
    await closeGarrisonWindow(user)
    expect(queryGarrisonWindow()).toBeNull()

    await pressKey(user, SPACE)

    expect(queryGarrisonWindow()).toBeTruthy()
    expect(queryBattleScreen()).toBeNull()
  })

  test("a monster next to the hero doesn't attack", async () => {
    const { user } = await setupApp([
      at(theHero(), NEXT_TO_THE_MONOLITH),
      ...aTwoWayPair(),
      at(aMonster(), FIRST_TILE_OF_THE_WALK)
    ])
    await walkTo(MONOLITH)

    await pressKey(user, SPACE)

    expect(queryBattleScreen()).toBeNull()
    expectChristianAt(MONOLITH)
  })

  test("while a window is open over the map, Space doesn't visit", async () => {
    const { user } = await setupApp([at(theHero(), NEXT_TO_THE_MONOLITH), ...aTwoWayPair()])
    await walkTo(MONOLITH)
    await pressKey(user, 'o')

    await pressKey(user, SPACE)

    expectChristianAt(OTHER_MONOLITH)
  })

  test('while the hero walks, Space only stops the walk', async () => {
    const { user } = await setupApp([at(theHero(), OTHER_MONOLITH), ...aTwoWayPair()], {
      movementStepDelayMs: STEP_MS
    })
    await clickTile(user, ROUTE_END.x, ROUTE_END.y)
    await clickTile(user, ROUTE_END.x, ROUTE_END.y)
    await waitMs(STEP_MS + DURING_THE_FIRST_STEP)

    await pressKey(user, SPACE)
    await waitMs(LONG_ENOUGH_TO_FINISH_ANY_WALK)

    expectChristianAt(FIRST_TILE_OF_THE_WALK)
  })

  test('after a click on Next Hero, Space visits what the newly selected hero stands on', async () => {
    const { user } = await setupApp([
      at(theHero(), VISITED_TILE),
      at(aHero().withId('hero-2').withName('Valeska'), MONOLITH),
      ...aTwoWayPair()
    ])
    await user.click(getNextHeroButton())

    await pressKey(user, SPACE)

    expectHeroAt(OTHER_MONOLITH.x, OTHER_MONOLITH.y, 'hero-2')
  })
})
