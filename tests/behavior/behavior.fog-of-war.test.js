// @vitest-environment jsdom
import { screen } from '@testing-library/dom'
import { describe, expect, test } from 'vitest'

import {
  confirmMove,
  dispatchTileClick,
  expectHeroAt,
  expectMonsterAt,
  expectNoPreview,
  getFogOver,
  getMapCursor,
  holdRightButtonOn,
  hoverTile,
  isTileExplored,
  readMinimapTileColour,
  readPreviewPathTiles
} from './adventure-map.utils.js'
import {
  answerMessage,
  clickEndTurn,
  closeInteractionModal,
  closeLevelUpPopup,
  expectStatusBarText,
  takeFromTreasureChest
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import { loadAppStyles } from './app-styles.js'
import {
  aBonusObject,
  aHero,
  aMine,
  aMonster,
  aScenario,
  aTown,
  aTownDefinition,
  aTreasureChest,
  WALKER
} from './builders.js'
import { aSeersHutDefinition } from './quest-objects.utils.js'
import { GRASS, ROCK } from './terrain-codes.js'
import { buildInTown, enterTownAt, leaveTown } from './town-screen.utils.js'

const gameDefinitions = {
  hero: readGameData('hero.json'),
  monsters: readGameData('monsters.json'),
  towns: readGameData('towns.json'),
  buildings: readGameData('buildings.json'),
  mines: readGameData('mines.json')
}

async function setupApp(scenario, options = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: scenario.withDefinitions(gameDefinitions).build(),
    ...options
  })
}

const aFoggyScenario = () => aScenario().withFogOfWar(true)

const castle = readGameData('towns.json').CASTLE

const ALL_SEEING_EYE = {
  name: 'All-Seeing Eye',
  cost: { GOLD_PILE: 1000 },
  revealsMap: true
}

const aCastleWithSightBuildings = () => ({
  CASTLE: {
    ...castle,
    buildings: {
      ...castle.buildings,
      LOOKOUT_TOWER: { name: 'Lookout Tower', cost: { GOLD_PILE: 1000 }, sightRadius: 20 },
      ALL_SEEING_EYE
    },
    hall: [...castle.hall, [['LOOKOUT_TOWER'], ['ALL_SEEING_EYE']]]
  }
})

const TOWN_TILE = { x: 24, y: 0 }
const SEEN_FROM_THE_LOOKOUT_TOWER = [4, 44]
const JUST_BEYOND_IT = [3, 45]

const exploredOnTheTownsRow = (xs) => xs.map((x) => isTileExplored(x, TOWN_TILE.y))

const LOOKOUT_MAP = { width: 50, height: 10 }
const FAR_CORNER = { x: 0, y: 9 }

const unexploredTilesOf = ({ width, height }) =>
  Array.from({ length: width * height }, (_, index) => ({
    x: index % width,
    y: Math.floor(index / width)
  })).filter(({ x, y }) => !isTileExplored(x, y))

const aLookoutScenario = (town) =>
  aFoggyScenario()
    .withSize(LOOKOUT_MAP.width, LOOKOUT_MAP.height)
    .withEntities(aHero().at(TOWN_TILE.x, 2), town.at(TOWN_TILE.x, TOWN_TILE.y))
    .withDefinitions({ ...gameDefinitions, towns: aCastleWithSightBuildings() })
    .withStartingResources({ GOLD_PILE: 5000 })

const scouting = (level) => [{ skill: 'SCOUTING', level }]

const heroClasses = readGameData('hero-classes.json')

const scoutingDefinitions = {
  ...gameDefinitions,
  heroClasses: {
    ...heroClasses,
    SCOUT: { ...heroClasses.KNIGHT, name: 'Scout', secondarySkillWeights: { SCOUTING: 1 } }
  },
  secondarySkills: readGameData('secondary-skills.json'),
  resources: readGameData('resources.json'),
  bonusObjects: { ...readGameData('bonus-objects.json'), HUT: aSeersHutDefinition() }
}

const aScoutingScenario = (...entities) =>
  aFoggyScenario()
    .withSize(20)
    .withEntities(...entities)
    .withDefinitions(scoutingDefinitions)

const aScout = (skills = []) => aHero().withHeroClass('SCOUT').withSecondarySkills(skills)

const setupScoutingApp = (scenario) =>
  setupMovementBehaviorApp({ loadGameOptions: scenario.build() })

const CHEST = { x: 1, y: 0 }

// The hero takes the chest's 1000 experience from where they stand and reaches level 2, where a
// Scout is offered only Scouting.
async function levelUpAtTheChest(user) {
  await takeFromTreasureChest(user, CHEST, 'experience')
  await closeLevelUpPopup(user)
}

// The hut's entrance is at (2, 1), right above the hero.
const aWitchHutScenario = () =>
  aFoggyScenario()
    .withSize(20, 3)
    .withEntities(
      aScout().at(2, 2),
      aBonusObject().withType('WITCH_HUT').withSkill('SCOUTING').at(2, 1)
    )
    .withDefinitions(scoutingDefinitions)

async function learnScoutingAtTheWitchHut(user) {
  await confirmMove(user, 2, 1)
  await closeInteractionModal(user)
}

const aSeersHutScenario = () =>
  aFoggyScenario()
    .withSize(20, 3)
    .withEntities(
      aScout().at(2, 2),
      aBonusObject()
        .withType('HUT')
        .withQuest({ level: 1 })
        .withReward({ secondarySkills: [{ skill: 'SCOUTING', level: 'BASIC' }] })
        .at(2, 1)
    )
    .withDefinitions(scoutingDefinitions)

async function learnScoutingFromTheSeer(user) {
  await confirmMove(user, 2, 1)
  await closeInteractionModal(user)
  await answerMessage(user, 'Yes')
}

const BLACK = 'rgb(0, 0, 0)'

const exploredOnTheRow = (x) => isTileExplored(x, 0)

async function buildInTheTown(user, building) {
  await enterTownAt(TOWN_TILE.x, TOWN_TILE.y)
  await buildInTown(user, building)
  await leaveTown(user)
}

const buildALookoutTowerInTheTown = (user) => buildInTheTown(user, 'Lookout Tower')
const buildAnAllSeeingEyeInTheTown = (user) => buildInTheTown(user, 'All-Seeing Eye')

const COMPUTER_TURN_MS = 2000
const COVERING_TOWN = { x: 20, y: 2 }
const COVERED_ON_ITS_ROW = [14, 26]
const JUST_BEYOND_THE_COVER = [13, 27]
const LOOKOUT_TOWN = { x: 35, y: 2 }
const FARTHEST_COVERED_TILE_SEEN_FROM_IT = { x: 19, y: 2 }
const TOO_STRONG = [{ creature: WALKER, count: 1000 }]

const aCoveringTown = ({ x, y } = COVERING_TOWN) =>
  aTown().withId('covering-town').withBuildings(['SHROUD']).withGarrison(TOO_STRONG).at(x, y)

const aCoveredScenario = ({ hero = { x: 5, y: 2 }, town, others = [] }) =>
  aFoggyScenario()
    .withSize(60, 5)
    .withEntities(
      aHero().at(hero.x, hero.y),
      aBonusObject()
        .withType('WATCHTOWER')
        .at(hero.x, hero.y - 1),
      town,
      ...others
    )
    .withDefinitions({
      ...gameDefinitions,
      towns: {
        CASTLE: aTownDefinition()
          .withBuildings({
            SHROUD: { name: 'Shroud', cost: { GOLD_PILE: 1000 }, coversRadius: 6 },
            LOOKOUT_TOWER: { name: 'Lookout Tower', cost: { GOLD_PILE: 1000 }, sightRadius: 16 },
            ALL_SEEING_EYE
          })
          .build()
      },
      bonusObjects: {
        WATCHTOWER: {
          name: 'Watchtower',
          visits: 'always',
          reveals: { radius: 35 },
          messages: { gives: 'You see distant lands.' }
        }
      }
    })

async function setupCoveredApp({ hero = { x: 5, y: 2 }, ...rest }) {
  const session = {
    eventLog: createMemoryEventLog(),
    loadGameOptions: aCoveredScenario({ hero, ...rest }).build()
  }
  const { user } = await setupMovementBehaviorApp(session)
  await confirmMove(user, hero.x, hero.y - 1)
  await closeInteractionModal(user)
  return { user, reload: () => setupMovementBehaviorApp(session) }
}

async function endTurn(user) {
  await clickEndTurn(user)
  await waitMs(COMPUTER_TURN_MS)
}

const exploredOnTheCoveringTownsRow = (xs) => xs.map((x) => isTileExplored(x, COVERING_TOWN.y))

describe('fog of war behavior', () => {
  test('given a new game when the map renders then tiles beyond the hero sight are covered in black', async () => {
    await loadAppStyles()
    await setupApp(aFoggyScenario().withSize(20))

    const fog = getFogOver(19, 0)
    expect(fog).toBeTruthy()
    expect(window.getComputedStyle(fog).backgroundColor).toBe('rgb(0, 0, 0)')
  })

  // A tile is in sight when its distance from the hero, rounded to a whole number, is at most 5.
  test.each([
    { x: 6, y: 1, distance: '5', explored: true },
    { x: 6, y: 3, distance: '5.39', explored: true },
    { x: 5, y: 4, distance: '5', explored: true },
    { x: 7, y: 1, distance: '6', explored: false },
    { x: 6, y: 4, distance: '5.83', explored: false },
    { x: 5, y: 5, distance: '5.66', explored: false }
  ])('given a new game when the map renders then the tile ($x, $y) at distance $distance from the hero is explored: $explored', async ({
    x,
    y,
    explored
  }) => {
    await setupApp(aFoggyScenario().withSize(13, 13).withEntities(aHero().at(1, 1)))

    expect(isTileExplored(x, y)).toBe(explored)
  })

  test('given the player owns a town when the map renders then the tiles within 5 of its entrance are explored', async () => {
    await setupApp(
      aFoggyScenario()
        .withSize(30)
        .withEntities(aHero().at(0, 0), aTown().ownedByPlayer().at(20, 0))
    )

    expect([14, 15, 25, 26].map((x) => isTileExplored(x, 0))).toEqual([false, true, true, false])
  })

  test('given a neutral town when the map renders then the tiles around it stay unexplored', async () => {
    await setupApp(aFoggyScenario().withSize(30).withEntities(aHero().at(0, 0), aTown().at(20, 0)))

    expect([15, 20, 25].map((x) => isTileExplored(x, 0))).toEqual([false, false, false])
  })

  test("given another player's hero and town when the map renders then the tiles around them stay unexplored", async () => {
    await setupApp(
      aFoggyScenario()
        .withSize(40)
        .withEntities(
          aHero().at(0, 0),
          aHero().withId('hero-2').ownedBy('blue').at(20, 0),
          aTown().ownedBy('blue').at(32, 0)
        )
    )

    expect([18, 20, 22, 30, 32, 34].map((x) => isTileExplored(x, 0))).toEqual(
      new Array(6).fill(false)
    )
  })

  test('given the player owns a mine when the map renders then the tiles within 3 of its entrance are explored', async () => {
    await setupApp(
      aFoggyScenario()
        .withSize(30)
        .withEntities(aHero().at(0, 0), aMine().ownedByPlayer().at(20, 0))
    )

    expect([16, 17, 23, 24].map((x) => isTileExplored(x, 0))).toEqual([false, true, true, false])
  })

  test('given the hero walks when it is partway then the tiles around each tile it stepped on are explored', async () => {
    const { user } = await setupApp(aFoggyScenario().withSize(20), { movementStepDelayMs: 100 })

    await confirmMove(user, 3, 0)
    await waitMs(120)

    expect([6, 7].map((x) => isTileExplored(x, 0))).toEqual([true, false])
  })

  test('given the hero walked away when it stops then the tiles it saw before stay explored', async () => {
    const { user } = await setupApp(aFoggyScenario().withSize(20))
    await confirmMove(user, 5, 0)

    await confirmMove(user, 10, 0)

    expectHeroAt(10, 0)
    expect(isTileExplored(0, 0)).toBe(true)
  })

  test('given a monster on an unexplored tile when the map renders then the fog covers it', async () => {
    await setupApp(
      aFoggyScenario().withSize(20).withEntities(aHero().at(0, 0), aMonster().at(10, 0))
    )

    expect(isTileExplored(10, 0)).toBe(false)
  })

  test('given a monster on an unexplored tile when the hero comes within sight then the monster shows', async () => {
    const { user } = await setupApp(
      aFoggyScenario().withSize(20).withEntities(aHero().at(0, 0), aMonster().at(10, 0))
    )

    await confirmMove(user, 5, 0)

    expect(isTileExplored(10, 0)).toBe(true)
    expectMonsterAt(10, 0)
  })

  test('given an unexplored tile when the player clicks it then no route is shown', async () => {
    await setupApp(aFoggyScenario().withSize(20))

    dispatchTileClick(10, 0)

    expectNoPreview()
  })

  // The heroes at (0, 4) and (11, 4) each see 5 tiles around them, which leaves column 5 explored
  // only on rows 2 to 6, where rock fills rows 2 to 5. The shortest way to (8, 1) would cross
  // column 5 at row 1, which neither hero sees, so the route goes down through (5, 6) instead.
  test('given the shortest route crosses unexplored tiles when the player clicks its target then the route goes around them', async () => {
    const width = 14
    const tiles = new Array(width * 9).fill(GRASS)
    for (const y of [2, 3, 4, 5]) {
      tiles[y * width + 5] = ROCK
    }
    await setupApp(
      aFoggyScenario()
        .withSize(width, 9)
        .withTiles(tiles)
        .withEntities(aHero().at(0, 4), aHero().withId('hero-2').at(11, 4))
    )

    dispatchTileClick(8, 1)

    const route = readPreviewPathTiles()
    expect(route).toContainEqual({ x: 5, y: 6 })
    expect(route.filter((tile) => !isTileExplored(tile.x, tile.y))).toEqual([])
  })

  test('given an unexplored tile when the mouse is over it then the cursor is the arrow', async () => {
    await loadAppStyles()
    const { user } = await setupApp(aFoggyScenario().withSize(20))

    await hoverTile(user, 10, 0)

    expect(getMapCursor()).toBe('arrow')
  })

  test('given the mouse was over an explored tile when it moves over an unexplored one then the status bar is empty', async () => {
    const { user } = await setupApp(aFoggyScenario().withSize(20))
    await hoverTile(user, 3, 0)

    await hoverTile(user, 10, 0)

    expectStatusBarText('')
  })

  test('given an unexplored tile when the player right-clicks it then the popup shows Uncharted Territory', async () => {
    const { user } = await setupApp(
      aFoggyScenario().withSize(20).withEntities(aHero().at(0, 0), aMonster().at(10, 0))
    )

    await holdRightButtonOn(user, 10, 0)

    expect(screen.getByRole('tooltip').textContent).toBe('Uncharted Territory')
  })

  test('given the hero explored tiles when the game reloads then they stay explored', async () => {
    const session = {
      eventLog: createMemoryEventLog(),
      loadGameOptions: aFoggyScenario().withSize(20).withDefinitions(gameDefinitions).build()
    }
    const { user } = await setupMovementBehaviorApp(session)
    await confirmMove(user, 5, 0)
    await confirmMove(user, 10, 0)

    await setupMovementBehaviorApp(session)

    expect([0, 15, 16].map((x) => isTileExplored(x, 0))).toEqual([true, true, false])
  })

  test('given the scenario turns fog of war off when the map renders then every tile is explored', async () => {
    await setupApp(aScenario().withFogOfWar(false).withSize(20))

    expect(isTileExplored(19, 0)).toBe(true)
  })

  describe('the Lookout Tower', () => {
    test('a town the player starts with that has a Lookout Tower sees 20 tiles around it', async () => {
      await setupMovementBehaviorApp({
        loadGameOptions: aLookoutScenario(
          aTown().ownedByPlayer().withBuildings(['LOOKOUT_TOWER'])
        ).build()
      })

      expect(exploredOnTheTownsRow(SEEN_FROM_THE_LOOKOUT_TOWER)).toEqual([true, true])
      expect(exploredOnTheTownsRow(JUST_BEYOND_IT)).toEqual([false, false])
    })

    test('building a Lookout Tower reveals the tiles 20 around the town', async () => {
      const { user } = await setupMovementBehaviorApp({
        loadGameOptions: aLookoutScenario(aTown().ownedByPlayer()).build()
      })

      await buildALookoutTowerInTheTown(user)

      expect(exploredOnTheTownsRow(SEEN_FROM_THE_LOOKOUT_TOWER)).toEqual([true, true])
      expect(exploredOnTheTownsRow(JUST_BEYOND_IT)).toEqual([false, false])
    })

    test('capturing a town with a Lookout Tower reveals the tiles 20 around it', async () => {
      const { user } = await setupMovementBehaviorApp({
        loadGameOptions: aLookoutScenario(aTown().withBuildings(['LOOKOUT_TOWER'])).build()
      })

      await enterTownAt(TOWN_TILE.x, TOWN_TILE.y)
      await leaveTown(user)

      expect(exploredOnTheTownsRow(SEEN_FROM_THE_LOOKOUT_TOWER)).toEqual([true, true])
    })

    test('the tiles the Lookout Tower revealed stay explored after a reload', async () => {
      const session = {
        eventLog: createMemoryEventLog(),
        loadGameOptions: aLookoutScenario(aTown().ownedByPlayer()).build()
      }
      const { user } = await setupMovementBehaviorApp(session)
      await buildALookoutTowerInTheTown(user)

      await setupMovementBehaviorApp(session)

      expect(exploredOnTheTownsRow(SEEN_FROM_THE_LOOKOUT_TOWER)).toEqual([true, true])
    })
  })

  describe('a building that reveals the map', () => {
    test('building it explores every tile', async () => {
      const { user } = await setupMovementBehaviorApp({
        loadGameOptions: aLookoutScenario(aTown().ownedByPlayer()).build()
      })
      expect(isTileExplored(FAR_CORNER.x, FAR_CORNER.y)).toBe(false)

      await buildAnAllSeeingEyeInTheTown(user)

      expect(unexploredTilesOf(LOOKOUT_MAP)).toEqual([])
    })

    test('building it shows the whole map on the minimap', async () => {
      const { user } = await setupMovementBehaviorApp({
        loadGameOptions: aLookoutScenario(aTown().ownedByPlayer()).build()
      })
      await loadAppStyles()
      expect(readMinimapTileColour(FAR_CORNER.x, FAR_CORNER.y)).toBe(BLACK)

      await buildAnAllSeeingEyeInTheTown(user)

      expect(readMinimapTileColour(FAR_CORNER.x, FAR_CORNER.y)).not.toBe(BLACK)
    })

    test('capturing a town that has it explores every tile', async () => {
      const { user } = await setupMovementBehaviorApp({
        loadGameOptions: aLookoutScenario(aTown().withBuildings(['ALL_SEEING_EYE'])).build()
      })

      await enterTownAt(TOWN_TILE.x, TOWN_TILE.y)
      await leaveTown(user)

      expect(unexploredTilesOf(LOOKOUT_MAP)).toEqual([])
    })

    test('a town the player starts with that has it explores every tile', async () => {
      await setupMovementBehaviorApp({
        loadGameOptions: aLookoutScenario(
          aTown().ownedByPlayer().withBuildings(['ALL_SEEING_EYE'])
        ).build()
      })

      expect(unexploredTilesOf(LOOKOUT_MAP)).toEqual([])
    })

    test("another player's building reveals nothing to the player", async () => {
      await setupMovementBehaviorApp({
        loadGameOptions: aLookoutScenario(
          aTown().ownedBy('blue').withBuildings(['ALL_SEEING_EYE'])
        ).build()
      })

      expect(isTileExplored(FAR_CORNER.x, FAR_CORNER.y)).toBe(false)
    })

    test("tiles a Cover of Darkness hides stay hidden when the player's next turn starts", async () => {
      const { user } = await setupCoveredApp({
        town: aCoveringTown().ownedBy('blue'),
        others: [
          aTown()
            .ownedByPlayer()
            .withBuildings(['ALL_SEEING_EYE'])
            .at(LOOKOUT_TOWN.x, LOOKOUT_TOWN.y)
        ]
      })
      expect(exploredOnTheCoveringTownsRow(COVERED_ON_ITS_ROW)).toEqual([true, true])

      await endTurn(user)

      expect(exploredOnTheCoveringTownsRow(COVERED_ON_ITS_ROW)).toEqual([false, false])
    })

    test('after a reload the whole map is still explored', async () => {
      const session = {
        eventLog: createMemoryEventLog(),
        loadGameOptions: aLookoutScenario(aTown().ownedByPlayer()).build()
      }
      const { user } = await setupMovementBehaviorApp(session)
      await buildAnAllSeeingEyeInTheTown(user)

      await setupMovementBehaviorApp(session)

      expect(unexploredTilesOf(LOOKOUT_MAP)).toEqual([])
    })
  })

  describe('a town that covers the land around it', () => {
    test("another player's town covers the explored tiles within its radius and none beyond it once the player ends their turn", async () => {
      const { user } = await setupCoveredApp({ town: aCoveringTown().ownedBy('blue') })
      expect(exploredOnTheCoveringTownsRow(COVERED_ON_ITS_ROW)).toEqual([true, true])

      await endTurn(user)

      expect(exploredOnTheCoveringTownsRow(COVERED_ON_ITS_ROW)).toEqual([false, false])
      expect(exploredOnTheCoveringTownsRow(JUST_BEYOND_THE_COVER)).toEqual([true, true])
    })

    test("the tiles the player's hero sees stay explored", async () => {
      const { user } = await setupCoveredApp({
        hero: { x: 12, y: 3 },
        town: aCoveringTown().ownedBy('blue')
      })

      await endTurn(user)

      expect(isTileExplored(17, 3)).toBe(true)
      expect(isTileExplored(18, 3)).toBe(false)
    })

    test("the tiles around the player's own town and mine stay explored", async () => {
      const { user } = await setupCoveredApp({
        town: aCoveringTown().ownedBy('blue'),
        others: [aTown().ownedByPlayer().at(29, 2), aMine().ownedByPlayer().at(14, 4)]
      })

      await endTurn(user)

      expect(isTileExplored(24, 2)).toBe(true)
      expect(isTileExplored(23, 2)).toBe(false)
      expect(isTileExplored(17, 4)).toBe(true)
      expect(isTileExplored(18, 4)).toBe(false)
    })

    test('tiles the player explores again are covered again the next day', async () => {
      const { user } = await setupCoveredApp({ town: aCoveringTown().ownedBy('blue') })
      await endTurn(user)
      await confirmMove(user, 9, 2)
      await confirmMove(user, 5, 2)
      expect(isTileExplored(14, 2)).toBe(true)

      await endTurn(user)

      expect(isTileExplored(14, 2)).toBe(false)
    })

    test('a hero walking back uncovers the tiles', async () => {
      const { user } = await setupCoveredApp({ town: aCoveringTown().ownedBy('blue') })
      await endTurn(user)

      await confirmMove(user, 9, 2)

      expect(isTileExplored(14, 2)).toBe(true)
      expect(isTileExplored(15, 2)).toBe(false)
    })

    test("the player's own town covers nothing for the player", async () => {
      const { user } = await setupCoveredApp({ town: aCoveringTown().ownedByPlayer() })

      await endTurn(user)

      expect(exploredOnTheCoveringTownsRow(COVERED_ON_ITS_ROW)).toEqual([true, true])
    })

    test('a neutral town covers nothing', async () => {
      const { user } = await setupCoveredApp({ town: aCoveringTown() })

      await endTurn(user)

      expect(exploredOnTheCoveringTownsRow(COVERED_ON_ITS_ROW)).toEqual([true, true])
    })

    test("a Lookout Tower's tiles within the radius are explored again when the player's turn starts", async () => {
      const { x, y } = FARTHEST_COVERED_TILE_SEEN_FROM_IT
      const { user } = await setupCoveredApp({
        town: aCoveringTown().ownedBy('blue'),
        others: [
          aTown()
            .ownedByPlayer()
            .withBuildings(['LOOKOUT_TOWER'])
            .at(LOOKOUT_TOWN.x, LOOKOUT_TOWN.y)
        ]
      })

      await endTurn(user)

      expect(isTileExplored(x, y)).toBe(true)
      expect(isTileExplored(x - 1, y)).toBe(false)
    })

    test('a route drawn over tiles that are then covered goes away', async () => {
      const twoDaysAway = { x: 22, y: 4 }
      const { user } = await setupCoveredApp({
        hero: { x: 0, y: 3 },
        town: aCoveringTown({ x: 24, y: 2 }).ownedBy('blue')
      })
      await confirmMove(user, twoDaysAway.x, twoDaysAway.y)
      expect(readPreviewPathTiles()).toContainEqual(twoDaysAway)

      await endTurn(user)

      expectNoPreview()
    })

    test('a route that went away under covered tiles stays away after a reload', async () => {
      const { user, reload } = await setupCoveredApp({
        hero: { x: 0, y: 3 },
        town: aCoveringTown({ x: 24, y: 2 }).ownedBy('blue')
      })
      await confirmMove(user, 22, 4)
      await endTurn(user)

      await reload()

      expectNoPreview()
    })

    test('the tiles are still covered after a reload', async () => {
      const { user, reload } = await setupCoveredApp({ town: aCoveringTown().ownedBy('blue') })
      await endTurn(user)

      await reload()

      expect(exploredOnTheCoveringTownsRow(COVERED_ON_ITS_ROW)).toEqual([false, false])
      expect(exploredOnTheCoveringTownsRow(JUST_BEYOND_THE_COVER)).toEqual([true, true])
    })
  })

  describe('Scouting', () => {
    test('given a hero with Basic Scouting when the map renders then the tiles 6 away are explored and those 7 away are not', async () => {
      await setupScoutingApp(aScoutingScenario(aScout(scouting('BASIC')).at(0, 0)))

      expect(exploredOnTheRow(6)).toBe(true)
      expect(exploredOnTheRow(7)).toBe(false)
    })

    test('given a hero with Expert Scouting when the map renders then the tiles 8 away are explored and those 9 away are not', async () => {
      await setupScoutingApp(aScoutingScenario(aScout(scouting('EXPERT')).at(0, 0)))

      expect(exploredOnTheRow(8)).toBe(true)
      expect(exploredOnTheRow(9)).toBe(false)
    })

    test('given a hero with Advanced Scouting when they walk then the tiles 7 away from where they stop are explored and those 8 away are not', async () => {
      const { user } = await setupScoutingApp(
        aScoutingScenario(aScout(scouting('ADVANCED')).at(0, 0))
      )

      await confirmMove(user, 3, 0)

      expect(exploredOnTheRow(10)).toBe(true)
      expect(exploredOnTheRow(11)).toBe(false)
    })

    test('given a hero without Scouting picks Basic Scouting on level-up when the popup closes then the tiles 6 away are explored', async () => {
      const { user } = await setupScoutingApp(
        aScoutingScenario(aScout().at(0, 0), aTreasureChest().at(1, 0))
      )

      await levelUpAtTheChest(user)

      expect(exploredOnTheRow(6)).toBe(true)
      expect(exploredOnTheRow(7)).toBe(false)
    })

    test('given a hero with Basic Scouting picks Advanced Scouting on level-up when the popup closes then the tiles 7 away are explored', async () => {
      const { user } = await setupScoutingApp(
        aScoutingScenario(aScout(scouting('BASIC')).at(0, 0), aTreasureChest().at(1, 0))
      )

      await levelUpAtTheChest(user)

      expect(exploredOnTheRow(7)).toBe(true)
      expect(exploredOnTheRow(8)).toBe(false)
    })

    test('given a hero learns Scouting at a Witch Hut when the message closes then the tiles 6 away from the hut are explored', async () => {
      const { user } = await setupScoutingApp(aWitchHutScenario())

      await learnScoutingAtTheWitchHut(user)

      expect(isTileExplored(8, 1)).toBe(true)
      expect(isTileExplored(9, 1)).toBe(false)
    })

    test('given a hero learns Scouting at a Witch Hut when the message closes then the minimap shows the tiles 6 away from the hut', async () => {
      await loadAppStyles()
      const { user } = await setupScoutingApp(aWitchHutScenario())

      await learnScoutingAtTheWitchHut(user)

      expect(readMinimapTileColour(8, 1)).not.toBe(BLACK)
      expect(readMinimapTileColour(9, 1)).toBe(BLACK)
    })

    test("given a seer's reward is Scouting when the player says yes then the minimap shows the tiles 6 away", async () => {
      await loadAppStyles()
      const { user } = await setupScoutingApp(aSeersHutScenario())

      await learnScoutingFromTheSeer(user)

      expect(readMinimapTileColour(8, 1)).not.toBe(BLACK)
      expect(readMinimapTileColour(9, 1)).toBe(BLACK)
    })

    test('given a hero learned Scouting and walked when the game reloads then the tiles they saw stay explored', async () => {
      const session = {
        eventLog: createMemoryEventLog(),
        loadGameOptions: aScoutingScenario(aScout().at(0, 0), aTreasureChest().at(1, 0)).build()
      }
      const { user } = await setupMovementBehaviorApp(session)
      await levelUpAtTheChest(user)
      await confirmMove(user, 3, 0)

      await setupMovementBehaviorApp(session)

      expect(exploredOnTheRow(9)).toBe(true)
      expect(exploredOnTheRow(10)).toBe(false)
    })
  })
})
