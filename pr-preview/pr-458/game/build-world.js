import { createMap as createMapDefault } from '../engine/map.js'
import { createOccupancyIndex as createOccupancyIndexDefault } from '../engine/occupancy.js'
import { isHero } from './domain/entity-queries.js'
import { createEntranceAliases, createFootprintBlockers } from './footprint-utils.js'

function assertFootprintsOnPassableTerrain({ footprintBlockers, entities, map }) {
  const isWater = (tile) => map.getTerrainType(tile)?.isWater === true

  for (const blocker of footprintBlockers) {
    const owner = entities.find((entity) => entity.id === blocker.ownerId)
    const standsOnWater = isWater(owner.tile) && isWater(blocker.tile)
    if (standsOnWater || map.isPassable(blocker.tile)) {
      continue
    }

    throw new Error(
      `Footprint of ${owner.id} (${owner.kind}) must be on passable terrain: (${blocker.tile.x}, ${blocker.tile.y})`
    )
  }
}

// Builds the parts of the world that never change during play. Heroes are left out of
// the occupancy index on purpose: they move, so their positions are tracked from facts.
export function buildWorld(
  { scenario, definitions, entityBehaviors, terrainTypes, roadTypes },
  { createMap = createMapDefault, createOccupancyIndex = createOccupancyIndexDefault } = {}
) {
  const map = createMap(scenario.terrain, terrainTypes, roadTypes)
  const footprintBlockers = createFootprintBlockers({
    entities: scenario.entities,
    map,
    getFootprintOffsets: entityBehaviors.getFootprintOffsets,
    occupiesOwnTile: entityBehaviors.occupiesOwnTile,
    definitions
  })
  assertFootprintsOnPassableTerrain({ footprintBlockers, entities: scenario.entities, map })
  const entranceAliases = createEntranceAliases({
    entities: scenario.entities,
    map,
    getEntranceOffsets: entityBehaviors.getEntranceOffsets ?? (() => []),
    definitions
  })
  const occupancy = createOccupancyIndex([
    ...scenario.entities.filter(
      (entity) => !isHero(entity) && (entityBehaviors.occupiesOwnTile?.(entity) ?? true)
    ),
    ...entranceAliases,
    ...footprintBlockers
  ])

  return {
    map,
    staticOccupancy: {
      getAt: (tile) => occupancy.getAt(tile)
    }
  }
}
