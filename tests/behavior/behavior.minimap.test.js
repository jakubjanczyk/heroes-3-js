// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import {
  confirmMove,
  confirmTileClickByDispatch,
  expectHeroAt,
  expectNoPreview,
  getMapViewCentreTile,
  getTerrainTile,
  queryMinimapHeroMarker
} from './adventure-map.utils.js'
import { answerMessage, clickEndTurn, closeInteractionModal } from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import { loadAppStyles } from './app-styles.js'
import {
  clickBattleButton,
  closeBattleResults,
  reloadBattle,
  startBattle,
  waitForBattleResults
} from './battle.utils.js'
import {
  aBonusObject,
  aDwelling,
  aGarrison,
  aHero,
  aLighthouse,
  aMine,
  aMonster,
  anObstacle,
  aResource,
  aScenario,
  aShipyard,
  aTown,
  aTownDefinition,
  WALKER
} from './builders.js'
import { ALL_TERRAINS, GRASS, SAND } from './terrain-codes.js'

const PLAYER_RED = 'rgb(255, 0, 0)'
const PLAYER_BLUE = 'rgb(49, 82, 255)'
const NEUTRAL_GREY = 'rgb(132, 132, 132)'
const BLACK = 'rgb(0, 0, 0)'

const COMPUTER_TURN_MS = 2000

// The tiles a Guardhouse whose entrance is at (2, 1) blocks.
const GUARDHOUSE_TILES = [
  [1, 0],
  [1, 1],
  [2, 1]
]

const GUARDHOUSE_DEFINITIONS = {
  dwellings: {
    GUARDHOUSE: {
      name: 'Guardhouse',
      creature: 'PIKEMAN',
      footprint: [
        { x: -1, y: -1 },
        { x: -1, y: 0 }
      ]
    }
  }
}

const GARRISON_TILES = [
  [1, 1],
  [2, 1],
  [3, 1]
]

const aGarrisonScenario = (garrison) =>
  aScenario()
    .withSize(5, 3)
    .withEntities(aHero().at(2, 2), garrison.at(2, 1))
    .withDefinitions({
      garrisons: {
        GARRISON: {
          name: 'Garrison',
          footprint: [
            { x: -1, y: 0 },
            { x: 1, y: 0 }
          ]
        }
      }
    })
    .build()

const DEFAULT_MINIMAP_BOUNDS = {
  left: 0,
  top: 0,
  width: 200,
  height: 200,
  right: 200,
  bottom: 200
}

const LARGE_VIEWPORT_SIZE = { width: 1000, height: 700 }
const TILE_SIZE = 32

// The 60x40 large map shows 31.25 x 21.875 tiles at a time in the 1000x700 viewport, and on the
// 200x200 minimap the point (100, 100) is over tile (30, 20).
const MAP_VIEW_AT_BOTTOM_RIGHT_CORNER = { left: 28.75, top: 18.125, right: 60, bottom: 40 }

let mapSize = null
let viewportSize = null

async function setupApp(scenario, options = {}) {
  mapSize = { width: scenario.width, height: scenario.height }
  viewportSize = options.viewportSize ?? null
  return setupMovementBehaviorApp({ loadGameOptions: scenario, ...options })
}

async function setupLargeMapMinimapApp() {
  await setupApp(aScenario().withSize(60, 40).withEntities(aHero().at(20, 15)).build(), {
    viewportSize: LARGE_VIEWPORT_SIZE
  })
  mockMinimapBounds()
}

function getElementOrFail(selector) {
  const element = document.querySelector(selector)
  expect(element).toBeTruthy()
  return element
}

function getMinimapMap() {
  return getElementOrFail('#minimap-map')
}

function getMinimapTile(x, y) {
  return document.querySelector(`.minimap-tile[data-x="${x}"][data-y="${y}"]`)
}

function getTownDots() {
  return [...document.querySelectorAll('.minimap-town-marker')]
}

function getHeroDot() {
  return document.querySelector('.minimap-hero-marker')
}

function getHeroDots() {
  return [...document.querySelectorAll('.minimap-hero-marker')]
}

// jsdom does no layout, so the helpers below read the styles that place an element and turn
// them back into the map tiles the player sees it over.
function percentStyle(element, property) {
  return Number.parseFloat(element.style.getPropertyValue(property))
}

function getMinimapDotTile(dot) {
  expect(dot).toBeTruthy()
  return {
    x: Math.floor((percentStyle(dot, '--minimap-marker-x') / 100) * mapSize.width),
    y: Math.floor((percentStyle(dot, '--minimap-marker-y') / 100) * mapSize.height)
  }
}

// The area, in tiles, that the box on the minimap outlines.
function getMinimapBoxArea() {
  const box = getElementOrFail('#minimap-viewport')
  const left = (percentStyle(box, '--minimap-viewport-left') / 100) * mapSize.width
  const top = (percentStyle(box, '--minimap-viewport-top') / 100) * mapSize.height
  return {
    left,
    top,
    right: left + (percentStyle(box, '--minimap-viewport-width') / 100) * mapSize.width,
    bottom: top + (percentStyle(box, '--minimap-viewport-height') / 100) * mapSize.height
  }
}

// The area, in tiles, that the map view shows.
function getMapViewArea() {
  const [, offsetX, offsetY] = getElementOrFail('.world').style.transform.match(
    /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/
  )
  const left = -Number(offsetX) / TILE_SIZE
  const top = -Number(offsetY) / TILE_SIZE
  return {
    left,
    top,
    right: left + viewportSize.width / TILE_SIZE,
    bottom: top + viewportSize.height / TILE_SIZE
  }
}

function expectAreaCloseTo(actual, expected) {
  for (const side of ['left', 'top', 'right', 'bottom']) {
    expect(actual[side], side).toBeCloseTo(expected[side])
  }
}

function backgroundOf(element) {
  expect(element).toBeTruthy()
  return window.getComputedStyle(element).backgroundColor
}

// The lightness and hue of an `oklch(L C H)` colour.
function lightnessAndHue(colour) {
  const [, lightness, , hue] = colour.match(/oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)/)
  return { lightness: Number(lightness), hue: Number(hue) }
}

function mockMinimapBounds(bounds = DEFAULT_MINIMAP_BOUNDS) {
  getMinimapMap().getBoundingClientRect = () => bounds
}

function dispatchMouse(target, type, clientX, clientY) {
  target.dispatchEvent(
    new window.MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX, clientY })
  )
}

// `buttons` is 1 while the primary button is held (or a finger is down), 0 otherwise.
function dispatchPointer(target, type, clientX, clientY, pointerType, buttons) {
  target.dispatchEvent(
    new window.PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      button: 0,
      buttons,
      pointerId: 1,
      isPrimary: true,
      pointerType,
      clientX,
      clientY
    })
  )
}

// A click is a press and a release followed by the click event, as browsers send it.
function clickMinimap(clientX, clientY) {
  pressOnMinimap(clientX, clientY)
  releasePointer(clientX, clientY)
  dispatchMouse(getMinimapMap(), 'click', clientX, clientY)
}

function pressPointer(clientX, clientY, target, pointerType = 'mouse') {
  dispatchPointer(target, 'pointerdown', clientX, clientY, pointerType, 1)
}

function pressOnMinimap(clientX, clientY, pointerType = 'mouse') {
  pressPointer(clientX, clientY, getMinimapMap(), pointerType)
}

// Moves with the button held, as in a drag.
function movePointer(clientX, clientY, target = getMinimapMap(), pointerType = 'mouse') {
  dispatchPointer(target, 'pointermove', clientX, clientY, pointerType, 1)
}

// Moves with no button held.
function hoverPointer(clientX, clientY, target = getMinimapMap()) {
  dispatchPointer(target, 'pointermove', clientX, clientY, 'mouse', 0)
}

function releasePointer(clientX, clientY, target = getMinimapMap(), pointerType = 'mouse') {
  dispatchPointer(target, 'pointerup', clientX, clientY, pointerType, 0)
}

describe('minimap behavior', () => {
  describe('terrain', () => {
    test('given every terrain type in the scenario when the minimap renders then each terrain is drawn in its own colour', async () => {
      await loadAppStyles()
      await setupApp(aScenario().withSize(ALL_TERRAINS.length).withTiles(ALL_TERRAINS).build())

      const colours = ALL_TERRAINS.map((_, x) => backgroundOf(getMinimapTile(x, 0)))

      expect(colours).not.toContain('rgba(0, 0, 0, 0)')
      expect(new Set(colours).size).toBe(ALL_TERRAINS.length)
    })

    test.each(
      ALL_TERRAINS
    )('given a tile with terrain code %i when the minimap renders then its minimap tile has the same colour as the map tile', async (terrainCode) => {
      await loadAppStyles()
      await setupApp(
        aScenario()
          .withSize(2)
          .withTiles([GRASS, terrainCode])
          .withEntities(aHero().at(0, 0))
          .build()
      )

      expect(backgroundOf(getMinimapTile(1, 0))).toBe(backgroundOf(getTerrainTile(1, 0)))
    })
  })

  describe('objects', () => {
    test('given a hero when the minimap renders then a hero marker in the player colour is at the hero tile', async () => {
      await loadAppStyles()
      await setupApp(aScenario().withSize(8, 7).withEntities(aHero().at(5, 3)).build())

      const dot = getHeroDot()
      expect(getMinimapDotTile(dot)).toEqual({ x: 5, y: 3 })
      expect(backgroundOf(dot)).toBe(PLAYER_RED)
    })

    test('given two heroes when the minimap renders then there is a hero marker at each of their tiles', async () => {
      await setupApp(
        aScenario()
          .withSize(8, 7)
          .withEntities(aHero().at(5, 3), aHero().withId('hero-2').at(1, 6))
          .build()
      )

      expect(getHeroDots().map(getMinimapDotTile)).toEqual([
        { x: 5, y: 3 },
        { x: 1, y: 6 }
      ])
    })

    test('given the hero moves when the move finishes then the hero marker is at the new tile', async () => {
      const { user } = await setupApp(
        aScenario().withSize(8, 3).withEntities(aHero().at(0, 1)).build()
      )

      await confirmMove(user, 4, 2)

      expectHeroAt(4, 2)
      expect(getMinimapDotTile(getHeroDot())).toEqual({ x: 4, y: 2 })
    })

    describe('a hero beaten in battle', () => {
      // A lone Skeleton attacks two Swordsmen and loses; the other hero stays at (5, 4).
      const aLostBattle = () =>
        aScenario()
          .withSize(8, 7)
          .withEntities(
            aHero()
              .at(0, 0)
              .withArmy([{ creature: 'SKELETON', count: 1 }]),
            aHero().withId('hero-2').at(5, 4),
            aMonster().withType('SWORDSMAN').withCount(2).withStacks(1).at(1, 0)
          )
          .withDefinitions({ monsters: readGameData('monsters.json') })

      async function loseBattle(scenario, eventLog) {
        const { user } = await startBattle(scenario, { eventLog })
        await clickBattleButton(user, 'Auto combat')
        await waitForBattleResults()
        await closeBattleResults(user)
      }

      test('given a hero lost a battle when the results close then only the other hero has a marker', async () => {
        const scenario = aLostBattle()
        mapSize = { width: 8, height: 7 }

        await loseBattle(scenario)

        expect(getHeroDots().map(getMinimapDotTile)).toEqual([{ x: 5, y: 4 }])
      })

      test('given a hero lost a battle when the game is reloaded then only the other hero has a marker', async () => {
        const scenario = aLostBattle()
        const eventLog = createMemoryEventLog()
        mapSize = { width: 8, height: 7 }
        await loseBattle(scenario, eventLog)

        await reloadBattle(scenario, { eventLog })

        expect(getHeroDots().map(getMinimapDotTile)).toEqual([{ x: 5, y: 4 }])
      })
    })

    test('given a mine when the minimap renders then its tiles are drawn neutral grey', async () => {
      await loadAppStyles()
      await setupApp(
        aScenario().withSize(5, 3).withEntities(aHero().at(0, 2), aMine().at(2, 1)).build()
      )

      const mineTiles = [
        [1, 1],
        [2, 1],
        [3, 1]
      ]
      const colours = mineTiles.map(([x, y]) => backgroundOf(getMinimapTile(x, y)))

      expect(colours).toEqual(new Array(3).fill(NEUTRAL_GREY))
    })

    test('given the hero captured a mine when the minimap renders then its tiles are drawn in the player colour', async () => {
      await loadAppStyles()
      await setupApp(
        aScenario().withSize(5, 3).withEntities(aHero().at(2, 2), aMine().at(2, 1)).build()
      )

      confirmTileClickByDispatch(2, 1)
      await flushMicrotasks()

      const mineTiles = [
        [1, 1],
        [2, 1],
        [3, 1]
      ]
      const colours = mineTiles.map(([x, y]) => backgroundOf(getMinimapTile(x, y)))

      expect(colours).toEqual(new Array(3).fill(PLAYER_RED))
    })

    test('given the hero captured a blue mine when the minimap renders then its tiles are drawn in the player colour', async () => {
      await loadAppStyles()
      await setupApp(
        aScenario()
          .withSize(5, 3)
          .withEntities(aHero().at(2, 2), aMine().ownedBy('blue').at(2, 1))
          .build()
      )

      confirmTileClickByDispatch(2, 1)
      await flushMicrotasks()

      const mineTiles = [
        [1, 1],
        [2, 1],
        [3, 1]
      ]
      const colours = mineTiles.map(([x, y]) => backgroundOf(getMinimapTile(x, y)))

      expect(colours).toEqual(new Array(3).fill(PLAYER_RED))
    })

    test('given a neutral garrison when the minimap renders then its three tiles are drawn neutral grey', async () => {
      await loadAppStyles()
      await setupApp(aGarrisonScenario(aGarrison()))

      const colours = GARRISON_TILES.map(([x, y]) => backgroundOf(getMinimapTile(x, y)))

      expect(colours).toEqual(new Array(3).fill(NEUTRAL_GREY))
    })

    test("given another player's garrison when the minimap renders then its tiles are drawn in that player's colour", async () => {
      await loadAppStyles()
      await setupApp(aGarrisonScenario(aGarrison().ownedBy('blue')))

      const colours = GARRISON_TILES.map(([x, y]) => backgroundOf(getMinimapTile(x, y)))

      expect(colours).toEqual(new Array(3).fill(PLAYER_BLUE))
    })

    test('given an empty blue garrison when the hero walks through it then its tiles turn the player colour', async () => {
      await loadAppStyles()
      await setupApp(aGarrisonScenario(aGarrison().ownedBy('blue')))

      confirmTileClickByDispatch(2, 0)
      await waitMs()

      expectHeroAt(2, 0)
      const colours = GARRISON_TILES.map(([x, y]) => backgroundOf(getMinimapTile(x, y)))

      expect(colours).toEqual(new Array(3).fill(PLAYER_RED))
    })

    test("given a Shipyard nobody owns when the player's hero visits it then its three tiles turn the player colour", async () => {
      await loadAppStyles()
      const { user } = await setupApp(
        aScenario()
          .withSize(5, 3)
          .withEntities(aHero().at(2, 2), aShipyard().at(2, 1))
          .withDefinitions({ shipyards: readGameData('shipyards.json') })
          .build()
      )

      await confirmMove(user, 2, 1)

      const colours = [1, 2, 3].map((x) => backgroundOf(getMinimapTile(x, 1)))
      expect(colours).toEqual(new Array(3).fill(PLAYER_RED))
    })

    test("given a Lighthouse nobody owns when the player's hero visits it then its tile turns the player colour", async () => {
      await loadAppStyles()
      const { user } = await setupApp(
        aScenario()
          .withSize(5, 3)
          .withEntities(aHero().at(2, 2), aLighthouse().at(2, 1))
          .withDefinitions({ lighthouses: readGameData('lighthouses.json') })
          .build()
      )

      await confirmMove(user, 2, 1)

      expect(backgroundOf(getMinimapTile(2, 1))).toBe(PLAYER_RED)
    })

    test('given a town when the minimap renders then its marker is neutral grey', async () => {
      await loadAppStyles()
      await setupApp(aScenario().withSize(8, 7).withEntities(aHero(), aTown().at(4, 3)).build())

      expect(backgroundOf(getTownDots()[0])).toBe(NEUTRAL_GREY)
    })

    test('given the player owns a town when the minimap renders then its marker is in the player colour', async () => {
      await loadAppStyles()
      await setupApp(
        aScenario().withSize(8, 7).withEntities(aHero(), aTown().ownedByPlayer().at(4, 3)).build()
      )

      expect(backgroundOf(getTownDots()[0])).toBe(PLAYER_RED)
    })

    test('given towns when the minimap renders then town markers appear at town coordinates', async () => {
      await setupApp(
        aScenario()
          .withSize(8, 7)
          .withEntities(aHero(), aTown().at(4, 3), aTown().withId('town-2').at(6, 2))
          .build()
      )

      expect(getTownDots().map(getMinimapDotTile)).toEqual([
        { x: 4, y: 3 },
        { x: 6, y: 2 }
      ])
    })

    test("given another player's hero, town and mine when the minimap renders then they are drawn in that player's colour", async () => {
      await loadAppStyles()
      await setupApp(
        aScenario()
          .withSize(10, 7)
          .withEntities(
            aHero().at(0, 0),
            aHero().withId('hero-2').ownedBy('blue').at(8, 6),
            aTown().ownedBy('blue').at(4, 3),
            aMine().ownedBy('blue').at(8, 1)
          )
          .build()
      )

      expect(getMinimapDotTile(queryMinimapHeroMarker('hero-2'))).toEqual({ x: 8, y: 6 })
      expect(backgroundOf(queryMinimapHeroMarker('hero-2'))).toBe(PLAYER_BLUE)
      expect(backgroundOf(getTownDots()[0])).toBe(PLAYER_BLUE)
      expect(backgroundOf(getMinimapTile(8, 1))).toBe(PLAYER_BLUE)
    })

    test('given a monster and a resource when the minimap renders then their tiles show only the terrain colour', async () => {
      await loadAppStyles()
      await setupApp(
        aScenario()
          .withSize(4)
          .withTiles([GRASS, SAND, SAND, GRASS])
          .withEntities(aHero().at(0, 0), aMonster().at(1, 0), aResource().at(2, 0))
          .build()
      )

      expect(backgroundOf(getMinimapTile(1, 0))).toBe(backgroundOf(getTerrainTile(1, 0)))
      expect(backgroundOf(getMinimapTile(2, 0))).toBe(backgroundOf(getTerrainTile(2, 0)))
    })
  })

  describe('fog of war', () => {
    const aFoggyScenario = () => aScenario().withFogOfWar(true).withSize(30, 3)

    test('given tiles the hero has not explored when the minimap renders then they are drawn black', async () => {
      await loadAppStyles()
      await setupApp(aFoggyScenario().build())

      expect([0, 29].map((x) => backgroundOf(getMinimapTile(x, 0)))).toEqual([
        backgroundOf(getTerrainTile(0, 0)),
        BLACK
      ])
    })

    test('given a town on an unexplored tile when the minimap renders then only the explored town has a marker', async () => {
      await setupApp(
        aFoggyScenario()
          .withEntities(aHero(), aTown().at(4, 2), aTown().withId('town-2').at(20, 2))
          .build()
      )

      expect(getTownDots().map(getMinimapDotTile)).toEqual([{ x: 4, y: 2 }])
    })

    test("given another player's hero on an unexplored tile when the minimap renders then it has no marker", async () => {
      await setupApp(
        aFoggyScenario()
          .withEntities(aHero(), aHero().withId('hero-2').ownedBy('blue').at(25, 1))
          .build()
      )

      expect(queryMinimapHeroMarker('hero-2')).toBeNull()
    })

    const aWatchtowerScenario = (...entities) =>
      aFoggyScenario()
        .withEntities(aHero().at(2, 2), aBonusObject().withType('WATCHTOWER').at(2, 1), ...entities)
        .withDefinitions({
          bonusObjects: {
            WATCHTOWER: {
              name: 'Watchtower',
              visits: 'always',
              reveals: { radius: 8 },
              messages: { gives: 'You see distant lands.' }
            }
          }
        })

    async function visitTheWatchtower() {
      confirmTileClickByDispatch(2, 1)
      await flushMicrotasks()
    }

    test('given a town on the tiles an object reveals when the hero visits the object then the town gets its marker', async () => {
      await setupApp(aWatchtowerScenario(aTown().at(9, 2)).build())
      expect(getTownDots()).toHaveLength(0)

      await visitTheWatchtower()

      expect(getTownDots().map(getMinimapDotTile)).toEqual([{ x: 9, y: 2 }])
    })

    test("given another player's hero on the tiles an object reveals when the hero visits the object then that hero gets a marker", async () => {
      await setupApp(aWatchtowerScenario(aHero().withId('hero-2').ownedBy('blue').at(9, 1)).build())
      expect(queryMinimapHeroMarker('hero-2')).toBeNull()

      await visitTheWatchtower()

      expect(getMinimapDotTile(queryMinimapHeroMarker('hero-2'))).toEqual({ x: 9, y: 1 })
    })

    const COVERED_BY_THE_BLUE_TOWN = { x: 9, y: 1 }

    async function setupCoveredApp(entities = [], tiles = new Array(30 * 3).fill(GRASS)) {
      const { definitions } = aWatchtowerScenario().build()
      const { user } = await setupApp(
        aWatchtowerScenario(
          aTown()
            .withId('covering-town')
            .ownedBy('blue')
            .withBuildings(['SHROUD'])
            .withGarrison([{ creature: WALKER, count: 1000 }])
            .at(14, 2),
          ...entities
        )
          .withTiles(tiles)
          .withDefinitions({
            ...definitions,
            towns: {
              CASTLE: aTownDefinition()
                .withBuildings({
                  SHROUD: { name: 'Shroud', cost: { GOLD_PILE: 1000 }, coversRadius: 6 }
                })
                .build()
            }
          })
          .build()
      )
      await visitTheWatchtower()
      await closeInteractionModal(user)
      return {
        endTurn: async () => {
          await clickEndTurn(user)
          await waitMs(COMPUTER_TURN_MS)
        }
      }
    }

    test("given explored tiles another player's town covers when the player ends their turn then they are drawn black again", async () => {
      await loadAppStyles()
      const { endTurn } = await setupCoveredApp()
      const { x, y } = COVERED_BY_THE_BLUE_TOWN
      expect(backgroundOf(getMinimapTile(x, y))).not.toBe(BLACK)

      await endTurn()

      expect(backgroundOf(getMinimapTile(x, y))).toBe(BLACK)
    })

    test("given a town on tiles another player's town covers when the player ends their turn then it loses its marker", async () => {
      const { endTurn } = await setupCoveredApp([aTown().at(9, 2)])
      expect(getTownDots().map(getMinimapDotTile)).toEqual([{ x: 9, y: 2 }])

      await endTurn()

      expect(getTownDots()).toHaveLength(0)
    })

    test("given another player's hero on tiles that player's town covers when the player ends their turn then the hero loses their marker", async () => {
      const { x, y } = COVERED_BY_THE_BLUE_TOWN
      const { endTurn } = await setupCoveredApp(
        [aHero().withId('hero-2').ownedBy('blue').at(x, y)],
        aFoggyScenario().withRockAround(x, y).build().tiles
      )
      expect(queryMinimapHeroMarker('hero-2')).toBeTruthy()

      await endTurn()

      expect(queryMinimapHeroMarker('hero-2')).toBeNull()
    })

    test('given a town on the land a bought map reveals when the player buys the map then the town gets its marker', async () => {
      const { user } = await setupApp(
        aFoggyScenario()
          .withEntities(
            aHero().at(2, 2),
            aBonusObject().withType('MAP_SELLER').at(2, 1),
            aTown().at(25, 2)
          )
          .withStartingResources({ GOLD_PILE: 700 })
          .withDefinitions({
            bonusObjects: {
              MAP_SELLER: {
                name: 'Map Seller',
                visits: 'oncePerPlayerOfKind',
                cost: { GOLD_PILE: 700 },
                asksFirst: true,
                reveals: { terrain: 'land' },
                messages: {
                  offer: 'A map for 700 gold?',
                  tooPoor: 'Come back with 700 gold.',
                  visited: 'You have all my maps.'
                }
              }
            }
          })
          .build()
      )
      confirmTileClickByDispatch(2, 1)
      await flushMicrotasks()
      expect(getTownDots()).toHaveLength(0)

      await answerMessage(user, 'Yes')

      expect(getTownDots().map(getMinimapDotTile)).toEqual([{ x: 25, y: 2 }])
    })

    test('given a dwelling when the minimap renders then its tiles are drawn neutral grey', async () => {
      await loadAppStyles()
      await setupApp(
        aScenario()
          .withSize(5, 3)
          .withEntities(aHero().at(0, 2), aDwelling().at(2, 1))
          .withDefinitions(GUARDHOUSE_DEFINITIONS)
          .build()
      )

      const colours = GUARDHOUSE_TILES.map(([x, y]) => backgroundOf(getMinimapTile(x, y)))

      expect(colours).toEqual(new Array(3).fill(NEUTRAL_GREY))
    })

    test('given an obstacle when the minimap renders then the tiles it blocks are a darker shade of their terrain', async () => {
      await loadAppStyles()
      await setupApp(
        aScenario()
          .withSize(4)
          .withTiles([GRASS, SAND, SAND, GRASS])
          .withEntities(aHero().at(0, 0), anObstacle().withType('ROCK').at(3, 0))
          .withDefinitions({
            obstacles: { ROCK: { name: 'Rock', look: 'rock', blocks: [{ x: -1, y: 0 }] } }
          })
          .build()
      )

      const blocked = lightnessAndHue(backgroundOf(getMinimapTile(2, 0)))
      const terrain = lightnessAndHue(backgroundOf(getMinimapTile(1, 0)))
      expect(blocked.hue).toBe(terrain.hue)
      expect(blocked.lightness).toBeLessThan(terrain.lightness)
    })

    test('given a dwelling when the minimap renders then the tiles of its picture it does not block keep the terrain colour', async () => {
      await loadAppStyles()
      await setupApp(
        aScenario().withSize(5, 3).withEntities(aHero().at(0, 2), aDwelling().at(2, 1)).build()
      )

      const colours = [
        [2, 0],
        [3, 0],
        [3, 1]
      ].map(([x, y]) => backgroundOf(getMinimapTile(x, y)))

      expect(colours).toEqual(new Array(3).fill(backgroundOf(getMinimapTile(4, 2))))
    })

    test('given the hero flagged a dwelling when the minimap renders then its tiles are drawn in the player colour', async () => {
      await loadAppStyles()
      await setupApp(
        aScenario()
          .withSize(5, 3)
          .withEntities(aHero().at(2, 2), aDwelling().at(2, 1))
          .withDefinitions(GUARDHOUSE_DEFINITIONS)
          .build()
      )

      confirmTileClickByDispatch(2, 1)
      await flushMicrotasks()

      const colours = GUARDHOUSE_TILES.map(([x, y]) => backgroundOf(getMinimapTile(x, y)))
      expect(colours).toEqual(new Array(3).fill(PLAYER_RED))
    })

    test('given a mine on an unexplored tile when the minimap renders then its tiles are drawn black', async () => {
      await loadAppStyles()
      await setupApp(aFoggyScenario().withEntities(aHero(), aMine().at(20, 1)).build())

      expect([19, 20, 21].map((x) => backgroundOf(getMinimapTile(x, 1)))).toEqual([
        BLACK,
        BLACK,
        BLACK
      ])
    })
  })

  describe('camera', () => {
    test('given the player pans the map when the camera moves then the minimap box outlines the area the map view shows', async () => {
      await setupLargeMapMinimapApp()

      window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight' }))

      // Centred on the hero at (20, 15), then half a tile to the right.
      expectAreaCloseTo(getMinimapBoxArea(), {
        left: 5.375,
        top: 4.5625,
        right: 36.625,
        bottom: 26.4375
      })
    })

    test('given player clicks minimap when click hits a valid map region then the map view is centred on the clicked spot', async () => {
      await setupLargeMapMinimapApp()

      clickMinimap(100, 100)

      expect(getMapViewCentreTile()).toEqual({ x: 30, y: 20 })
    })

    test('given player clicks near minimap border when recentering exceeds bounds then the map view stops at the map edge', async () => {
      await setupLargeMapMinimapApp()

      clickMinimap(199, 199)

      expect(getMapViewArea()).toEqual(MAP_VIEW_AT_BOTTOM_RIGHT_CORNER)
    })

    test('given the player presses on the minimap and drags when the pointer moves then the camera follows the pointer', async () => {
      await setupLargeMapMinimapApp()

      pressOnMinimap(10, 10)
      movePointer(100, 100)

      expect(getMapViewCentreTile()).toEqual({ x: 30, y: 20 })
    })

    test('given the player touches the minimap and slides their finger when it moves then the camera follows the finger', async () => {
      await setupLargeMapMinimapApp()

      pressOnMinimap(10, 10, 'touch')
      movePointer(100, 100, getMinimapMap(), 'touch')

      expect(getMapViewCentreTile()).toEqual({ x: 30, y: 20 })
    })

    test('given the player is dragging when the pointer leaves the minimap then the camera keeps following and stays inside the map edges', async () => {
      await setupLargeMapMinimapApp()

      pressOnMinimap(10, 10)
      movePointer(500, 450, document.body)

      expect(getMapViewArea()).toEqual(MAP_VIEW_AT_BOTTOM_RIGHT_CORNER)
    })

    test('given the player released a minimap drag when they later drag elsewhere then the camera does not follow', async () => {
      await setupLargeMapMinimapApp()
      const heroInfo = getElementOrFail('.info-box')

      pressOnMinimap(10, 10)
      movePointer(100, 100)
      releasePointer(100, 100)
      pressPointer(190, 190, heroInfo)
      movePointer(195, 195, heroInfo)

      expect(getMapViewCentreTile()).toEqual({ x: 30, y: 20 })
    })

    test('given the release of a minimap drag was lost when the mouse moves with no button held then the camera does not follow', async () => {
      await setupLargeMapMinimapApp()

      pressOnMinimap(10, 10)
      movePointer(100, 100)
      // No pointerup arrives, e.g. the button was released while a context menu was open.
      hoverPointer(190, 190)

      expect(getMapViewCentreTile()).toEqual({ x: 30, y: 20 })
    })

    test('given the player drags from the minimap onto the map when they release then the hero does not move and no path preview appears', async () => {
      await setupLargeMapMinimapApp()
      const mapTile = getTerrainTile(21, 15)

      pressOnMinimap(10, 10)
      movePointer(100, 100, mapTile)
      releasePointer(100, 100, mapTile)
      // The browser sends the click to the closest element containing both press and release.
      dispatchMouse(getElementOrFail('.game-shell'), 'click', 100, 100)

      expectHeroAt(20, 15)
      expectNoPreview()
    })
  })
})
