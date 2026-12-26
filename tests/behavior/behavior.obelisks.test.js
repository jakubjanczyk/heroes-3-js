// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { confirmTileClickByDispatch } from './adventure-map.utils.js'
import {
  closeInteractionModal,
  closePuzzleMap,
  getHeroInHeroList,
  openPuzzleMap,
  queryAdventureOptions,
  queryPuzzleMap,
  readGrailTerrain,
  readMessage,
  readUncoveredPieces
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import { aBonusObject, aHero, aScenario } from './builders.js'
import { GRASS, LAVA, ROCK, SAND } from './terrain-codes.js'

const OBELISK = {
  name: 'Obelisk',
  visits: 'oncePerPlayerEach',
  messages: { gives: 'You copy down a piece of a map.', visited: 'You have already been here.' }
}
const PIECES_FADE_MS = 2000
const MAP_SIZE = 21
const OBELISK_TILES = [
  { x: 1, y: 0 },
  { x: 3, y: 0 },
  { x: 5, y: 0 }
]
const GRAIL_TILE = { x: 10, y: 11 }

const aMapWith = (terrains) => {
  const tiles = new Array(MAP_SIZE * MAP_SIZE).fill(GRASS)
  for (const [{ x, y }, terrain] of terrains) {
    tiles[y * MAP_SIZE + x] = terrain
  }
  return tiles
}

const anObelisk = ({ x, y }, index) =>
  aBonusObject().withId(`obelisk-${index}`).withType('OBELISK').at(x, y)

const anObeliskScenario = ({ obelisks = OBELISK_TILES, terrains = [[GRAIL_TILE, LAVA]] } = {}) =>
  aScenario()
    .withSize(MAP_SIZE, MAP_SIZE)
    .withTiles(aMapWith(terrains))
    .withEntities(
      aHero().at(0, 1),
      aHero().withId('hero-2').withName('Valeska').at(2, 1),
      ...obelisks.map(anObelisk)
    )
    .withDefinitions({ bonusObjects: { OBELISK } })

async function setupObelisksApp(scenario = anObeliskScenario().withGrail(GRAIL_TILE)) {
  const session = { eventLog: createMemoryEventLog(), loadGameOptions: scenario.build() }
  const start = (random = () => 0) =>
    setupMovementBehaviorApp({ ...session, appConfig: { random } })
  const { user } = await start()
  return { user, reload: start }
}

async function walkTo({ x, y }) {
  confirmTileClickByDispatch(x, y)
  await flushMicrotasks()
}

async function visitObelisk(user, tile) {
  await walkTo(tile)
  await closeInteractionModal(user)
  await waitMs(PIECES_FADE_MS)
}

describe('obelisks', () => {
  test("a first visit shows the obelisk's message, then the puzzle map with some pieces gone", async () => {
    const { user } = await setupObelisksApp()

    await walkTo(OBELISK_TILES[0])
    expect(readMessage()).toBe('You copy down a piece of a map.')
    expect(queryPuzzleMap()).toBeNull()

    await closeInteractionModal(user)
    await waitMs(PIECES_FADE_MS)
    expect(readUncoveredPieces()).toBe(11)
  })

  test("another of the player's heroes at the same obelisk is told they have already been there, and no puzzle map opens", async () => {
    const { user } = await setupObelisksApp()
    await visitObelisk(user, OBELISK_TILES[0])
    await closePuzzleMap(user)
    await walkTo({ x: 0, y: 1 })

    await user.click(getHeroInHeroList('Valeska'))
    await walkTo(OBELISK_TILES[0])
    expect(readMessage()).toBe('You have already been here.')

    await closeInteractionModal(user)
    expect(queryPuzzleMap()).toBeNull()
  })

  test('with three obelisks, the visits uncover 11, 27 and then all 48 pieces', async () => {
    const { user } = await setupObelisksApp()

    await visitObelisk(user, OBELISK_TILES[0])
    expect(readUncoveredPieces()).toBe(11)
    await closePuzzleMap(user)

    await visitObelisk(user, OBELISK_TILES[1])
    expect(readUncoveredPieces()).toBe(27)
    await closePuzzleMap(user)

    await visitObelisk(user, OBELISK_TILES[2])
    expect(readUncoveredPieces()).toBe(48)
  })

  test('the finished puzzle shows the cross on the tile where the scenario buries the Grail', async () => {
    const { user } = await setupObelisksApp()
    await visitObelisk(user, OBELISK_TILES[0])
    expect(readGrailTerrain()).toBeNull()
    await closePuzzleMap(user)
    await visitObelisk(user, OBELISK_TILES[1])
    await closePuzzleMap(user)

    await visitObelisk(user, OBELISK_TILES[2])

    expect(readGrailTerrain()).toBe('lava')
  })

  test("after a reload the same pieces are gone, and the puzzle map doesn't open by itself", async () => {
    const { user, reload } = await setupObelisksApp()
    await visitObelisk(user, OBELISK_TILES[0])

    const { user: userAfterReload } = await reload()

    await walkTo({ x: 0, y: 1 })
    await walkTo(OBELISK_TILES[0])
    await closeInteractionModal(userAfterReload)
    expect(queryPuzzleMap()).toBeNull()
    await openPuzzleMap(userAfterReload)
    await waitMs(PIECES_FADE_MS)
    expect(readUncoveredPieces()).toBe(11)
  })

  test('with no obelisk visited, View Puzzle shows the puzzle fully covered, and Okay returns to Adventure Options', async () => {
    const { user } = await setupObelisksApp()

    await openPuzzleMap(user)
    await waitMs(PIECES_FADE_MS)
    expect(readUncoveredPieces()).toBe(0)

    await closePuzzleMap(user)
    expect(queryPuzzleMap()).toBeNull()
    expect(queryAdventureOptions()).toBeTruthy()
  })

  test("when the scenario doesn't say where the Grail is, it is buried on a free tile at least nine tiles from the edge, the same one after a reload", async () => {
    const takenByAnObelisk = { x: 9, y: 9 }
    const firstFree = { x: 10, y: 10 }
    const lastFree = { x: 11, y: 11 }
    const blocked = [
      { x: 10, y: 9 },
      { x: 11, y: 9 },
      { x: 9, y: 10 },
      { x: 11, y: 10 },
      { x: 9, y: 11 },
      { x: 10, y: 11 }
    ]
    const scenario = anObeliskScenario({
      obelisks: [OBELISK_TILES[0], takenByAnObelisk],
      terrains: [[firstFree, LAVA], [lastFree, SAND], ...blocked.map((tile) => [tile, ROCK])]
    })
    const { user, reload } = await setupObelisksApp(scenario)
    await visitObelisk(user, OBELISK_TILES[0])

    const { user: userAfterReload } = await reload(() => 0.99)
    await visitObelisk(userAfterReload, takenByAnObelisk)

    expect(readGrailTerrain()).toBe('lava')
  })
})
