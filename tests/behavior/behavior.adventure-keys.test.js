// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  clickTile,
  confirmMove,
  expectHeroAt,
  getMapViewCentreTile,
  panCamera,
  queryHoleOn
} from './adventure-map.utils.js'
import {
  clickBackInScenarioInfo,
  clickEndTurn,
  closePuzzleMap,
  END_TURN_REMINDER,
  expectCalendarDate,
  getSleepHeroButton,
  getTownInTownList,
  openSystemOptions,
  queryAdventureOptions,
  queryPuzzleMap,
  queryScenarioInfo,
  querySystemOptions,
  readMessage,
  readSelectedHeroInHeroList,
  readSelectedTownInTownList,
  readSleepingHeroesInHeroList
} from './adventure-panels.utils.js'
import { castSpellFromMap } from './adventure-spells.utils.js'
import { holdKey, pressKey, readGameData, setupMovementBehaviorApp, waitMs } from './app.utils.js'
import { aHero, aResource, aScenario, aSpellDefinition, aTown } from './builders.js'
import { createMemorySavedGames, queryLoadScreen, querySaveScreen } from './saved-games.utils.js'
import { querySpellBook } from './spell-book.utils.js'
import { getTownScreen, queryTownScreen } from './town-screen.utils.js'

const RESTART_QUESTION = 'Are you sure you want to restart? (Your current game will be lost)'
const STEP_MS = 100
const DURING_A_WALK = STEP_MS + STEP_MS / 2
const LONG_ENOUGH_TO_FINISH_ANY_WALK = 20 * STEP_MS
const ROUTE_END = { x: 5, y: 0 }
const GAME_DEFINITIONS = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  resources: readGameData('resources.json'),
  spells: readGameData('spells.json'),
  towns: readGameData('towns.json')
}

const CHRISTIAN = () => aHero().withId('hero-1').withName('Sir Christian').at(0, 0)
const VALESKA = () => aHero().withId('hero-2').withName('Valeska').at(0, 2)

const aMapWith = (...entities) =>
  aScenario()
    .withSize(20, 3)
    .withEntities(...entities)
    .withDefinitions(GAME_DEFINITIONS)

const HERO_TILE = { x: 24, y: 14 }
const WHITEMOON_TILE = { x: 30, y: 20 }
const KIRKWALL_TILE = { x: 36, y: 24 }
const WHITEMOON = () =>
  aTown().withId('town-1').named('Whitemoon').ownedByPlayer().at(WHITEMOON_TILE.x, WHITEMOON_TILE.y)
const KIRKWALL = () =>
  aTown().withId('town-2').named('Kirkwall').ownedByPlayer().at(KIRKWALL_TILE.x, KIRKWALL_TILE.y)

const aLargeMapWith = (...towns) =>
  aScenario()
    .withSize(60, 40)
    .withEntities(CHRISTIAN().at(HERO_TILE.x, HERO_TILE.y), ...towns)
    .withDefinitions(GAME_DEFINITIONS)

const scrollMapAway = () => panCamera('ArrowRight', 3)

const DIMENSION_DOOR = aSpellDefinition()
  .withName('Dimension Door')
  .withKind('adventure')
  .withDimensionDoor({
    castsPerDay: [1, 1, 1, 1],
    movementPoints: [300, 300, 300, 300],
    range: { x: 9, y: 8 }
  })
  .build()

const aMapWithASpellcaster = () =>
  aMapWith(
    CHRISTIAN()
      .withPrimarySkills({ knowledge: 10 })
      .withSpellBook(true)
      .withSpells(['DIMENSION_DOOR'])
  ).withDefinitions({ ...GAME_DEFINITIONS, spells: { DIMENSION_DOOR } })

async function walkToRouteEnd(user) {
  await confirmMove(user, ROUTE_END.x, ROUTE_END.y)
  await waitMs(LONG_ENOUGH_TO_FINISH_ANY_WALK)
}

async function setupApp(scenario = aMapWith(CHRISTIAN())) {
  return setupMovementBehaviorApp({
    viewportSize: { width: 1000, height: 700 },
    loadGameOptions: scenario.build(),
    movementStepDelayMs: STEP_MS,
    savedGames: createMemorySavedGames()
  })
}

describe('adventure map keys behavior', () => {
  test('given the only hero sleeps when the player presses E then the next day starts', async () => {
    const { user } = await setupApp()
    await user.click(getSleepHeroButton())

    await pressKey(user, 'e')

    expectCalendarDate({ month: 1, week: 1, day: 2 })
  })

  test('given a hero can still move when the player presses E then it asks whether to end the turn', async () => {
    const { user } = await setupApp()

    await pressKey(user, 'e')

    expect(readMessage()).toBe(END_TURN_REMINDER)
  })

  test('given two heroes when the player presses H then the next hero is selected', async () => {
    const { user } = await setupApp(aMapWith(CHRISTIAN(), VALESKA()))

    await pressKey(user, 'h')

    expect(readSelectedHeroInHeroList()).toEqual(['Valeska'])
  })

  test('given a planned route when the player presses M then the hero walks to its end', async () => {
    const { user } = await setupApp()
    await clickTile(user, ROUTE_END.x, ROUTE_END.y)

    await pressKey(user, 'm')
    await waitMs(LONG_ENOUGH_TO_FINISH_ANY_WALK)

    expectHeroAt(ROUTE_END.x, ROUTE_END.y)
  })

  test('given no planned route when the player presses M then the hero stays', async () => {
    const { user } = await setupApp()

    await pressKey(user, 'm')
    await waitMs(LONG_ENOUGH_TO_FINISH_ANY_WALK)

    expectHeroAt(0, 0)
  })

  test('given a planned route when the player holds M down then the hero walks to its end', async () => {
    const { user } = await setupApp()
    await clickTile(user, ROUTE_END.x, ROUTE_END.y)

    await holdKey('m')
    await waitMs(LONG_ENOUGH_TO_FINISH_ANY_WALK)

    expectHeroAt(ROUTE_END.x, ROUTE_END.y)
  })

  test('given a hero with a spell book when the player presses C then the spell book opens', async () => {
    const { user } = await setupApp(aMapWith(CHRISTIAN().withSpellBook(true)))

    await pressKey(user, 'c')

    expect(querySpellBook()).toBeTruthy()
  })

  test('given the map when the player presses A then Adventure options open', async () => {
    const { user } = await setupApp()

    await pressKey(user, 'a')

    expect(queryAdventureOptions()).toBeTruthy()
  })

  test('given the map when the player presses O then System options open', async () => {
    const { user } = await setupApp()

    await pressKey(user, 'o')

    expect(querySystemOptions()).toBeTruthy()
  })

  test('given a window is open over the map when the player presses E then the day stays the same', async () => {
    const { user } = await setupApp()
    await user.click(getSleepHeroButton())
    await openSystemOptions(user)

    await pressKey(user, 'e')

    expectCalendarDate({ month: 1, week: 1, day: 1 })
  })

  test('given a blue hero walks in its own turn when the player presses E then the game does not ask to end the turn', async () => {
    const { user } = await setupApp(
      aMapWith(
        CHRISTIAN(),
        aHero().withId('hero-2').ownedBy('blue').at(5, 2),
        aResource().withId('pile').at(12, 2)
      )
    )
    await clickEndTurn(user)
    await waitMs(DURING_A_WALK)

    await pressKey(user, 'e')

    expect(readMessage()).not.toBe(END_TURN_REMINDER)
  })

  test('given an awake hero is selected when the player presses Z then they fall asleep', async () => {
    const { user } = await setupApp()
    await pressKey(user, 'z')

    expect(readSleepingHeroesInHeroList()).toEqual(['Sir Christian'])
  })

  test('given a sleeping hero is selected when the player presses Z then they stay asleep', async () => {
    const { user } = await setupApp()
    await user.click(getSleepHeroButton())

    await pressKey(user, 'z')

    expect(readSleepingHeroesInHeroList()).toEqual(['Sir Christian'])
  })

  test('given a sleeping hero is selected when the player presses W then they wake up', async () => {
    const { user } = await setupApp()
    await user.click(getSleepHeroButton())

    await pressKey(user, 'w')

    expect(readSleepingHeroesInHeroList()).toEqual([])
  })

  test('given an awake hero is selected when the player presses W then they stay awake', async () => {
    const { user } = await setupApp()

    await pressKey(user, 'w')

    expect(readSleepingHeroesInHeroList()).toEqual([])
  })

  test('given a hero is selected when the player presses T then the first town is selected and the map centres on it', async () => {
    const { user } = await setupApp(aLargeMapWith(WHITEMOON(), KIRKWALL()))

    await pressKey(user, 't')

    expect(readSelectedTownInTownList()).toEqual(['Whitemoon'])
    expect(getMapViewCentreTile()).toEqual(WHITEMOON_TILE)
  })

  test('given the first of two towns is selected when the player presses T then the second is selected', async () => {
    const { user } = await setupApp(aLargeMapWith(WHITEMOON(), KIRKWALL()))
    await user.click(getTownInTownList('Whitemoon'))

    await pressKey(user, 't')

    expect(readSelectedTownInTownList()).toEqual(['Kirkwall'])
  })

  test('given the last town is selected when the player presses T then the first is selected', async () => {
    const { user } = await setupApp(aLargeMapWith(WHITEMOON(), KIRKWALL()))
    await user.click(getTownInTownList('Kirkwall'))

    await pressKey(user, 't')

    expect(readSelectedTownInTownList()).toEqual(['Whitemoon'])
  })

  test('given the only town is selected and the map was scrolled away when the player presses T then the map centres on the town and its screen stays closed', async () => {
    const { user } = await setupApp(aLargeMapWith(WHITEMOON()))
    await user.click(getTownInTownList('Whitemoon'))
    scrollMapAway()

    await pressKey(user, 't')

    expect(getMapViewCentreTile()).toEqual(WHITEMOON_TILE)
    expect(queryTownScreen()).toBeNull()
  })

  test('given the player has no town when they press T then the hero stays selected', async () => {
    const { user } = await setupApp(aLargeMapWith())

    await pressKey(user, 't')

    expect(readSelectedHeroInHeroList()).toEqual(['Sir Christian'])
  })

  test('given a hero is selected and the map was scrolled away when the player presses Enter then the map centres on the hero', async () => {
    const { user } = await setupApp(aLargeMapWith(WHITEMOON()))
    scrollMapAway()

    await pressKey(user, '{Enter}')

    expect(getMapViewCentreTile()).toEqual(HERO_TILE)
  })

  test('given a town is selected and the map was scrolled away when the player presses Enter then the map centres on the town', async () => {
    const { user } = await setupApp(aLargeMapWith(WHITEMOON()))
    await user.click(getTownInTownList('Whitemoon'))
    scrollMapAway()

    await pressKey(user, '{Enter}')

    expect(getMapViewCentreTile()).toEqual(WHITEMOON_TILE)
  })

  test('given a window that Enter closes is open and the map was scrolled away when the player presses Enter then the window closes and the map stays where it was', async () => {
    const { user } = await setupApp(aLargeMapWith(WHITEMOON()))
    await user.click(getTownInTownList('Whitemoon'))
    scrollMapAway()
    const scrolledAway = getMapViewCentreTile()
    await user.click(getTownInTownList('Whitemoon'))
    getTownScreen()

    await pressKey(user, '{Enter}')

    expect(queryTownScreen()).toBeNull()
    expect(getMapViewCentreTile()).toEqual(scrolledAway)
  })

  describe('Adventure Options by key', () => {
    test('given the map when the player presses I then Scenario Information opens', async () => {
      const { user } = await setupApp()

      await pressKey(user, 'i')

      expect(queryScenarioInfo()).toBeTruthy()
    })

    test('given Scenario Information opened with I when the player closes it then they are back on the map and can send their hero', async () => {
      const { user } = await setupApp()
      await pressKey(user, 'i')

      await clickBackInScenarioInfo(user)

      expect(queryScenarioInfo()).toBeNull()
      expect(queryAdventureOptions()).toBeNull()
      await walkToRouteEnd(user)
      expectHeroAt(ROUTE_END.x, ROUTE_END.y)
    })

    test('given the map when the player presses P then the puzzle map opens', async () => {
      const { user } = await setupApp()

      await pressKey(user, 'p')

      expect(queryPuzzleMap()).toBeTruthy()
    })

    test('given the puzzle map opened with P when the player closes it then they are back on the map and can send their hero', async () => {
      const { user } = await setupApp()
      await pressKey(user, 'p')

      await closePuzzleMap(user)

      expect(queryPuzzleMap()).toBeNull()
      expect(queryAdventureOptions()).toBeNull()
      await walkToRouteEnd(user)
      expectHeroAt(ROUTE_END.x, ROUTE_END.y)
    })

    test.each([
      { window: 'Scenario Information', key: 'i', queryWindow: queryScenarioInfo },
      { window: 'the puzzle map', key: 'p', queryWindow: queryPuzzleMap }
    ])("given $window opened by its key when the player presses an arrow key then the map behind it doesn't scroll", async ({
      key,
      queryWindow
    }) => {
      const { user } = await setupApp(aLargeMapWith())
      const centreBefore = getMapViewCentreTile()
      await pressKey(user, key)
      expect(queryWindow()).toBeTruthy()

      scrollMapAway()

      expect(getMapViewCentreTile()).toEqual(centreBefore)
    })

    test('given a hero is selected when the player presses D then they dig', async () => {
      const { user } = await setupApp()

      await pressKey(user, 'd')

      expect(queryHoleOn(0, 0)).toBeTruthy()
    })

    test('given a town is selected when the player presses D then nobody digs', async () => {
      const { user } = await setupApp(aLargeMapWith(WHITEMOON()))
      await user.click(getTownInTownList('Whitemoon'))

      await pressKey(user, 'd')

      expect(queryHoleOn(HERO_TILE.x, HERO_TILE.y)).toBeNull()
    })

    test('given a spell waits for its tile when the player presses D then nobody digs', async () => {
      const { user } = await setupApp(aMapWithASpellcaster())
      await castSpellFromMap(user, 'Dimension Door')

      await pressKey(user, 'd')

      expect(queryHoleOn(0, 0)).toBeNull()
    })

    test('given another window is open when the player presses P then the puzzle map stays closed', async () => {
      const { user } = await setupApp()
      await openSystemOptions(user)

      await pressKey(user, 'p')

      expect(queryPuzzleMap()).toBeNull()
    })
  })

  describe('Saving, loading and restarting by key', () => {
    test('given the map when the player presses S then the save screen opens', async () => {
      const { user } = await setupApp()

      await pressKey(user, 's')

      expect(querySaveScreen()).toBeTruthy()
    })

    test('given the map when the player presses L then the load screen opens', async () => {
      const { user } = await setupApp()

      await pressKey(user, 'l')

      expect(queryLoadScreen()).toBeTruthy()
    })

    test('given the map when the player presses R then it asks whether to restart', async () => {
      const { user } = await setupApp()

      await pressKey(user, 'r')

      expect(readMessage()).toBe(RESTART_QUESTION)
    })

    test('given System options are open when the player presses S then they close and the save screen opens', async () => {
      const { user } = await setupApp()
      await openSystemOptions(user)

      await pressKey(user, 's')

      expect(querySystemOptions()).toBeNull()
      expect(querySaveScreen()).toBeTruthy()
    })

    test('given System options are open when the player presses L then they close and the load screen opens', async () => {
      const { user } = await setupApp()
      await openSystemOptions(user)

      await pressKey(user, 'l')

      expect(querySystemOptions()).toBeNull()
      expect(queryLoadScreen()).toBeTruthy()
    })

    test('given System options are open when the player presses R then they close and it asks whether to restart', async () => {
      const { user } = await setupApp()
      await openSystemOptions(user)

      await pressKey(user, 'r')

      expect(querySystemOptions()).toBeNull()
      expect(readMessage()).toBe(RESTART_QUESTION)
    })
  })
})
