import { isHero } from '../../domain/entity-queries.js'
import { DEFAULT_PLAYER } from '../../state/core-slices.js'
import { createFogSlice } from '../../state/fog.js'
import { heroOwner, heroTile } from '../../state/queries.js'
import { isTown } from '../entity-kinds.js'
import { prisonerInFact } from '../prisoners.js'
import { secondarySkillLevel, startingSecondarySkills } from '../secondary-skills.js'
import { townBuildingsCatalogue } from '../town-buildings.js'
import { revealCentres, visitableDefinition } from '../visitable-objects/definitions.js'
import { heroById, heroStartingSecondarySkills } from './hero-details.js'
import { builtIn, townOwner } from './towns.js'

const HERO_SIGHT_RADIUS = 5
const SCOUTING_SIGHT = Object.freeze({ BASIC: 1, ADVANCED: 2, EXPERT: 3 })
const TOWN_SIGHT_RADIUS = 5
// Any other object a player owns, such as a mine.
const OBJECT_SIGHT_RADIUS = 3

const NOT_LAND = Object.freeze(['water', 'rock', 'subterranean'])

const IS_ON_MAP_OF = Object.freeze({
  land: (terrain) => !NOT_LAND.includes(terrain.name)
})

// A building with a `sightRadius` (the Lookout Tower) widens its town's.
function townSightRadius(definitions, townType, built) {
  const { buildings } = townBuildingsCatalogue(definitions, townType)
  return Math.max(
    TOWN_SIGHT_RADIUS,
    ...[...built].map((buildingId) => buildings[buildingId]?.sightRadius ?? 0)
  )
}

export function heroSightRadius(hero) {
  return HERO_SIGHT_RADIUS + (SCOUTING_SIGHT[secondarySkillLevel(hero, 'SCOUTING')] ?? 0)
}

function sightRadiusOf(entity, { definitions } = {}) {
  if (isHero(entity)) {
    return heroSightRadius({
      secondarySkills: startingSecondarySkills(entity, definitions)
    })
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
        radius: heroSightRadius(heroById(previousState, heroId))
      }
    ],
    'fact.hero.freed': (detail, { scenario, definitions }) => {
      const secondarySkills = heroStartingSecondarySkills(
        prisonerInFact(scenario, detail),
        definitions
      )
      return [
        {
          player: detail.player,
          center: detail.tile,
          radius: heroSightRadius({ secondarySkills })
        }
      ]
    },
    'fact.hero.secondarySkill.learned': ({ heroId, skill, level }, { previousState }) => {
      const hero = heroById(previousState, heroId)
      if (skill !== 'SCOUTING' || !hero) {
        return []
      }
      return [
        {
          player: heroOwner(previousState, heroId) ?? DEFAULT_PLAYER,
          center: heroTile(previousState, heroId),
          radius: heroSightRadius({ secondarySkills: [{ skill, level }] })
        }
      ]
    },
    'fact.mapObject.visited': (
      { entityId, player = DEFAULT_PLAYER },
      { scenario, definitions }
    ) => {
      const entity = scenario.entities.find(({ id }) => id === entityId)
      const { reveals } = visitableDefinition(definitions, entity)
      return revealCentres(scenario, definitions, entity).map((center) => ({
        player,
        center,
        radius: reveals.radius
      }))
    },
    'fact.map.revealed': ({ player, terrain }, { map }) => [
      { player, includes: (tile) => IS_ON_MAP_OF[terrain](map.getTerrainType(tile)) }
    ],
    'fact.town.captured': ({ entityId, owner = DEFAULT_PLAYER }, context) =>
      townSight(entityId, owner, context),
    'fact.town.building.built': ({ entityId, buildingId }, context) =>
      townSight(entityId, townOwner(context.previousState, entityId), context, [buildingId])
  }
})
