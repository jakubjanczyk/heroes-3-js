import { describe, expect, test } from 'vitest'

import { loadGame } from './load.js'

function createFakeFetch(urlToJson) {
  return async (url) => {
    if (!(url in urlToJson)) {
      return {
        ok: false,
        status: 404,
        json: async () => {
          throw new Error('not found')
        }
      }
    }

    return {
      ok: true,
      status: 200,
      json: async () => urlToJson[url]
    }
  }
}

const TERRAIN_TYPES = {
  0: { name: 'grass', passable: true },
  1: { name: 'rock', passable: false },
  9: { name: 'water', passable: false }
}

const SCENARIO = {
  terrain: { width: 2, height: 1, tiles: [0, 0] },
  entities: [{ id: 'hero', kind: 'HERO', type: 'HERO', tile: { x: 0, y: 0 } }]
}
const RESOURCES = { GOLD_PILE: { name: 'Gold Pile', amount: 100 } }
const DATA_FILES = { resources: 'resources.json', hillForts: 'hill-forts.json' }

describe('loadGame', () => {
  test('gives the scenario and each data file under the name the content gives it', async () => {
    const hillForts = { HILL_FORT: { name: 'Hill Fort' } }
    const fetch = createFakeFetch({
      './scenarios/scenario.json': SCENARIO,
      './game/data/resources.json': RESOURCES,
      './game/data/hill-forts.json': hillForts
    })

    const loaded = await loadGame({ fetch, dataFiles: DATA_FILES })

    expect(loaded.scenario).toEqual(SCENARIO)
    expect(loaded.definitions).toEqual({ resources: RESOURCES, hillForts })
  })

  test('a missing data file the game can do without is empty', async () => {
    const fetch = createFakeFetch({
      './scenarios/scenario.json': SCENARIO,
      './game/data/resources.json': RESOURCES
    })

    const { definitions } = await loadGame({ fetch, dataFiles: DATA_FILES })

    expect(definitions.hillForts).toEqual({})
  })

  test('a missing data file the game requires stops the load', async () => {
    const fetch = createFakeFetch({ './scenarios/scenario.json': SCENARIO })

    await expect(
      loadGame({ fetch, dataFiles: DATA_FILES, requiredData: ['resources'] })
    ).rejects.toThrow('Failed to load ./game/data/resources.json (status 404)')
  })

  test("the content's own check of the scenario can refuse it", async () => {
    const fetch = createFakeFetch({ './scenarios/scenario.json': SCENARIO })
    const checkScenario = ({ entities }) => {
      throw new Error(`No room for ${entities[0].id}`)
    }

    await expect(loadGame({ fetch, checkScenario })).rejects.toThrow('No room for hero')
  })

  test('loadGame rejects scenarios where entity is on blocked tile', async () => {
    const scenario = {
      meta: { id: 'demo', name: 'Demo', width: 2, height: 1 },
      terrain: { width: 2, height: 1, tiles: [0, 1] },
      entities: [
        { id: 'monster-1', kind: 'MONSTER', type: 'SKELETON', count: 12, tile: { x: 1, y: 0 } }
      ]
    }

    const fetch = createFakeFetch({
      './scenarios/scenario.json': scenario
    })

    await expect(loadGame({ fetch })).rejects.toThrow(
      'Entity monster-1 (MONSTER) must be placed on a passable tile: (1, 0)'
    )
  })

  test('loadGame rejects scenarios with an unknown terrain code', async () => {
    const scenario = {
      meta: { id: 'demo', name: 'Demo', width: 2, height: 1 },
      terrain: { width: 2, height: 1, tiles: [0, 42] },
      entities: [{ id: 'hero', kind: 'HERO', type: 'HERO', tile: { x: 0, y: 0 } }]
    }

    const fetch = createFakeFetch({
      './scenarios/scenario.json': scenario
    })

    await expect(loadGame({ fetch, terrainTypes: TERRAIN_TYPES })).rejects.toThrow(
      'Unknown terrain code 42 at tile (1, 0)'
    )
  })

  test('loadGame rejects scenarios where entity is on water', async () => {
    const scenario = {
      meta: { id: 'demo', name: 'Demo', width: 2, height: 1 },
      terrain: { width: 2, height: 1, tiles: [0, 9] },
      entities: [
        { id: 'monster-1', kind: 'MONSTER', type: 'SKELETON', count: 12, tile: { x: 1, y: 0 } }
      ]
    }

    const fetch = createFakeFetch({
      './scenarios/scenario.json': scenario
    })

    await expect(loadGame({ fetch, terrainTypes: TERRAIN_TYPES })).rejects.toThrow(
      'Entity monster-1 (MONSTER) must be placed on a passable tile: (1, 0)'
    )
  })
})
