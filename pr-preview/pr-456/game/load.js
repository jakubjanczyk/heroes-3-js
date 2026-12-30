import { createMap } from '../engine/map.js'
import { sameTile } from '../engine/tile-utils.js'
import { isBoat, isHero } from './domain/entity-queries.js'

async function fetchJson(fetch, url) {
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`Failed to load ${url} (status ${res.status})`)
  }
  return res.json()
}

async function fetchJsonOrEmpty(fetch, url) {
  const res = await fetch(url)
  if (!res.ok) {
    return {}
  }
  return res.json()
}

function assertKnownTerrainCodes(terrain, map) {
  for (let y = 0; y < terrain.height; y += 1) {
    for (let x = 0; x < terrain.width; x += 1) {
      if (map.getTerrainType({ x, y }) === null) {
        const code = terrain.tiles[y * terrain.width + x]
        throw new Error(`Unknown terrain code ${code} at tile (${x}, ${y})`)
      }
    }
  }
}

function assertEntitiesOnPassableTiles(scenario, map) {
  const entities = scenario.entities ?? []
  const boatTiles = entities.filter(isBoat).map(({ tile }) => tile)
  const isInBoat = (entity) =>
    isHero(entity) && boatTiles.some((boatTile) => sameTile(boatTile, entity.tile))

  for (const entity of entities) {
    const tile = entity.tile ?? {}
    const floats = (!isHero(entity) || isInBoat(entity)) && map.getTerrainType(tile)?.isWater
    if (map.isPassable(tile) || floats) {
      continue
    }

    throw new Error(
      `Entity ${entity.id} (${entity.kind}) must be placed on a passable tile: (${tile.x}, ${tile.y})`
    )
  }
}

function normalizeStaticUrl(url) {
  if (typeof url !== 'string') return url
  if (url.startsWith('//')) return url
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(url)) return url
  if (url.startsWith('/')) return `.${url}`
  return url
}

// `dataFiles` maps each definition to its file and `requiredData` names those a game can't load
// without; the others are empty when their file is missing.
export async function loadGame({
  fetch,
  terrainTypes,
  dataFiles = {},
  requiredData = [],
  checkScenario = () => {},
  scenarioUrl = '/scenarios/scenario.json',
  dataBaseUrl = '/game/data'
}) {
  if (typeof fetch !== 'function') {
    throw new TypeError('loadGame requires a fetch function')
  }

  const normalizedDataBaseUrl = normalizeStaticUrl(dataBaseUrl)

  async function loadDefinition([name, file]) {
    const load = requiredData.includes(name) ? fetchJson : fetchJsonOrEmpty
    return [name, await load(fetch, `${normalizedDataBaseUrl}/${file}`)]
  }

  const [scenario, ...loaded] = await Promise.all([
    fetchJson(fetch, normalizeStaticUrl(scenarioUrl)),
    ...Object.entries(dataFiles).map(loadDefinition)
  ])
  const definitions = Object.fromEntries(loaded)

  const map = createMap(scenario.terrain, terrainTypes)
  assertKnownTerrainCodes(scenario.terrain, map)
  assertEntitiesOnPassableTiles(scenario, map)
  checkScenario(scenario, definitions)

  return { scenario, definitions }
}
