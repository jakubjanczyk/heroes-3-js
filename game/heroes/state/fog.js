import { isHero, isTown } from '../../domain/entity-queries.js'
import { DEFAULT_PLAYER } from '../../state/core-slices.js'
import { createFogSlice } from '../../state/fog.js'
import { heroOwner } from '../../state/queries.js'
import { townBuildingsCatalogue } from '../town-buildings.js'
import { builtIn, townOwner } from './towns.js'

export const HERO_SIGHT_RADIUS = 5
const TOWN_SIGHT_RADIUS = 5
// Any other object a player owns, such as a mine.
const OBJECT_SIGHT_RADIUS = 3

// A building with a `sightRadius` (the Lookout Tower) widens its town's.
function townSightRadius(definitions, townType, built) {
  const { buildings } = townBuildingsCatalogue(definitions, townType)
  return Math.max(
    TOWN_SIGHT_RADIUS,
    ...[...built].map((buildingId) => buildings[buildingId]?.sightRadius ?? 0)
  )
}

function sightRadiusOf(entity, { definitions } = {}) {
  if (isHero(entity)) {
    return HERO_SIGHT_RADIUS
  }
  return isTown(entity)
    ? townSightRadius(definitions, entity.type, entity.buildings ?? [])
    : OBJECT_SIGHT_RADIUS
}

function townSight(townId, owner, { scenario, definitions, previousState }, alsoBuilt = []) {
  const town = scenario.entities.find((entity) => entity.id === townId)
  if (!town || !owner) {
    return []
  }
  const built = [...builtIn(previousState, townId), ...alsoBuilt]
  return [
    { player: owner, center: town.tile, radius: townSightRadius(definitions, town.type, built) }
  ]
}

// Capturing a mine reveals nothing more: the hero who captured it stands there already.
export const fogSlice = createFogSlice({
  sightRadiusOf,
  revealsOn: {
    'fact.hero.moved': ({ heroId, to }, { previousState }) => [
      {
        player: heroOwner(previousState, heroId) ?? DEFAULT_PLAYER,
        center: to,
        radius: HERO_SIGHT_RADIUS
      }
    ],
    'fact.town.captured': ({ entityId, owner = DEFAULT_PLAYER }, context) =>
      townSight(entityId, owner, context),
    'fact.town.building.built': ({ entityId, buildingId }, context) =>
      townSight(entityId, townOwner(context.previousState, entityId), context, [buildingId])
  }
})
