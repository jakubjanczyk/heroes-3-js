import { sameTile } from '../../engine/tile-utils.js'
import { FOOTPRINT_BLOCKER_KIND } from '../../game/footprint-utils.js'
import { isDiggableGround } from '../../game/heroes/digging.js'
import { heroById } from '../../game/heroes/state/hero-details.js'
import { isHoleAt } from '../../game/heroes/state/holes.js'
import { garrisonCreatures, monsterCount } from '../../game/heroes/state/map-objects.js'
import { townGarrison } from '../../game/heroes/state/towns.js'
import { heroEntity } from '../../game/state/queries.js'
import { createMapEntities } from '../../game/systems/map-entities.js'

// What stands on each map tile, for views that describe a tile: a hero, what is still on the map,
// how many creatures a monster has left, what a town's or map garrison holds, and every tile of a mine's
// or town's footprint.
export function createMapObjects(gameState) {
  const mapEntities = createMapEntities(gameState.get)
  let map = null

  function heroWithDetails(state, heroId) {
    return { ...heroEntity(state, heroId), ...mapEntities.byId(heroId), ...heroById(state, heroId) }
  }

  function heroAt(state, tile) {
    const heroId = Object.keys(state.heroes).find(
      (id) => !state.heroes[id].removed && sameTile(tile, state.heroes[id].tile)
    )
    return heroId ? heroWithDetails(state, heroId) : null
  }

  function withState(state, entity) {
    if (!entity) {
      return entity
    }

    const count = monsterCount(state, entity.id)
    if (count !== null) {
      return { ...entity, count }
    }

    if (state.towns.byId[entity.id]) {
      return { ...entity, garrison: townGarrison(state, entity.id) }
    }

    return entity.kind === 'GARRISON'
      ? { ...entity, garrison: garrisonCreatures(state, entity.id) }
      : entity
  }

  return {
    onWorldReady(world) {
      map = world.map
      mapEntities.onWorldReady(world)
    },
    getEntityAt(tile) {
      const state = gameState.get()
      const hero = heroAt(state, tile)
      if (hero) {
        return hero
      }

      const occupant = mapEntities.objectAt(tile)
      if (occupant?.kind !== FOOTPRINT_BLOCKER_KIND) {
        return withState(state, occupant)
      }

      return withState(state, mapEntities.byId(occupant.ownerId))
    },
    getEntityById(entityId) {
      const state = gameState.get()
      if (state.heroes[entityId]) {
        return state.heroes[entityId].removed ? null : heroWithDetails(state, entityId)
      }
      return withState(state, mapEntities.byId(entityId))
    },
    getGroundAt(tile) {
      const state = gameState.get()
      return {
        terrainName: map.getTerrainType(tile).name,
        isHole: isHoleAt(state, tile),
        isDiggable: isDiggableGround(state, map, tile)
      }
    }
  }
}
