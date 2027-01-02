import { isHero } from '../../domain/entity-queries.js'
import { DEFAULT_PLAYER, nextPlayerInGame } from '../../state/core-slices.js'
import { createFogSlice } from '../../state/fog.js'
import { enemiesOf, heroIdsOf, heroOwner, heroTile } from '../../state/queries.js'
import { isTown } from '../entity-kinds.js'
import { prisonerInFact } from '../prisoners.js'
import { secondarySkillLevel, startingSecondarySkills } from '../secondary-skills.js'
import { townBuildingsCatalogue } from '../town-buildings.js'
import { revealCentres, visitableDefinition } from '../visitable-objects/definitions.js'
import { heroById, heroStartingSecondarySkills } from './hero-details.js'
import { flaggedObjectIdsOf } from './map-objects.js'
import { builtIn, townIdsOf, townOwner } from './towns.js'

const HERO_SIGHT_RADIUS = 5
const SCOUTING_SIGHT = Object.freeze({ BASIC: 1, ADVANCED: 2, EXPERT: 3 })
const TOWN_SIGHT_RADIUS = 5
// Any other object a player owns, such as a mine.
const OBJECT_SIGHT_RADIUS = 3

const NOT_LAND = Object.freeze(['water', 'rock', 'subterranean'])

const IS_ON_MAP_OF = Object.freeze({
  land: (terrain) => !NOT_LAND.includes(terrain.name),
  water: (terrain) => terrain.isWater === true
})

// A building with a `sightRadius` (the Lookout Tower) widens its town's.
function dailyTownSightRadius(definitions, townType, built) {
  const { buildings } = townBuildingsCatalogue(definitions, townType)
  return Math.max(
    TOWN_SIGHT_RADIUS,
    ...[...built].map((buildingId) => buildings[buildingId]?.sightRadius ?? 0)
  )
}

// The whole map is revealed only once, so that a Cover of Darkness can still hide it.
function townSightRadius(definitions, townType, built) {
  const { buildings } = townBuildingsCatalogue(definitions, townType)
  return [...built].some((buildingId) => buildings[buildingId]?.revealsMap)
    ? Number.POSITIVE_INFINITY
    : dailyTownSightRadius(definitions, townType, built)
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

function townSight(
  townId,
  owner,
  { scenario, definitions, previousState },
  { alsoBuilt = [], radiusOf = townSightRadius } = {}
) {
  const town = scenario.entities.find((entity) => entity.id === townId)
  if (!town || !owner) {
    return []
  }
  const built = [...builtIn(previousState, townId), ...alsoBuilt]
  return [{ player: owner, center: town.tile, radius: radiusOf(definitions, town.type, built) }]
}

// What a player's heroes, towns and other objects see, without a Lookout Tower's wider sight.
function sightsOf(state, player, scenario) {
  const objectIds = new Set(flaggedObjectIdsOf(state, player))
  const townIds = new Set(townIdsOf(state, player))
  const tilesOf = (ids) => scenario.entities.filter(({ id }) => ids.has(id)).map(({ tile }) => tile)
  return [
    ...heroIdsOf(state, player).map((heroId) => ({
      center: heroTile(state, heroId),
      radius: heroSightRadius(heroById(state, heroId))
    })),
    ...tilesOf(townIds).map((center) => ({ center, radius: TOWN_SIGHT_RADIUS })),
    ...tilesOf(objectIds).map((center) => ({ center, radius: OBJECT_SIGHT_RADIUS }))
  ]
}

function coverFromEnemies(player, areas, { scenario, previousState }) {
  if (areas.length === 0) {
    return []
  }
  return enemiesOf(previousState, player).flatMap((enemy) => {
    const inSight = sightsOf(previousState, enemy, scenario)
    return areas.map((area) => ({ ...area, player: enemy, inSight }))
  })
}

// A building with a `coversRadius` (the Cover of Darkness) covers the land around its town.
function areasCoveredByTowns(player, { scenario, definitions, previousState }) {
  return townIdsOf(previousState, player).flatMap((townId) => {
    const town = scenario.entities.find(({ id }) => id === townId)
    const { buildings } = townBuildingsCatalogue(definitions, town.type)
    return [...builtIn(previousState, townId)]
      .map((buildingId) => buildings[buildingId]?.coversRadius)
      .filter(Boolean)
      .map((radius) => ({ center: town.tile, radius }))
  })
}

const playerAfter = ({ player }, { previousState: { players } }) =>
  nextPlayerInGame(players, players.colors.indexOf(player) + 1)

const firstPlayer = (_detail, { previousState: { players } }) => nextPlayerInGame(players, 0)

const townSightsAsTurnStarts = (startingPlayer) => (detail, context) => {
  const player = startingPlayer(detail, context)
  return townIdsOf(context.previousState, player).flatMap((townId) =>
    townSight(townId, player, context, { radiusOf: dailyTownSightRadius })
  )
}

const townCoversAsTurnStarts = (startingPlayer) => (detail, context) => {
  const player = startingPlayer(detail, context)
  return coverFromEnemies(player, areasCoveredByTowns(player, context), context)
}

function areasSeenWithSkills(heroId, secondarySkills, { previousState }) {
  const learnsScouting = secondarySkills.some(({ skill }) => skill === 'SCOUTING')
  if (!learnsScouting || !heroById(previousState, heroId)) {
    return []
  }
  return [
    {
      player: heroOwner(previousState, heroId) ?? DEFAULT_PLAYER,
      center: heroTile(previousState, heroId),
      radius: heroSightRadius({ secondarySkills })
    }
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
    'fact.hero.secondarySkill.learned': ({ heroId, skill, level }, context) =>
      areasSeenWithSkills(heroId, [{ skill, level }], context),
    'fact.quest.completed': ({ heroId, reward }, context) =>
      areasSeenWithSkills(heroId, reward?.secondarySkills ?? [], context),
    'fact.mapObject.visited': ({ heroId, entityId, player = DEFAULT_PLAYER, reward }, context) => {
      const { scenario, definitions } = context
      const entity = scenario.entities.find(({ id }) => id === entityId)
      const { reveals } = visitableDefinition(definitions, entity)
      const revealed = revealCentres(scenario, definitions, entity).map((center) => ({
        player,
        center,
        radius: reveals.radius
      }))
      return [...revealed, ...areasSeenWithSkills(heroId, reward?.secondarySkills ?? [], context)]
    },
    'fact.map.revealed': ({ player, terrain }, { map }) => [
      { player, includes: (tile) => IS_ON_MAP_OF[terrain](map.getTerrainType(tile)) }
    ],
    'fact.town.captured': ({ entityId, owner = DEFAULT_PLAYER }, context) =>
      townSight(entityId, owner, context),
    'fact.town.building.built': ({ entityId, buildingId }, context) =>
      townSight(entityId, townOwner(context.previousState, entityId), context, {
        alsoBuilt: [buildingId]
      }),
    'fact.player.turn.ended': townSightsAsTurnStarts(playerAfter),
    'fact.turn.ended': townSightsAsTurnStarts(firstPlayer)
  },
  coversOn: {
    'fact.mapObject.visited': ({ entityId, player = DEFAULT_PLAYER }, context) => {
      const entity = context.scenario.entities.find(({ id }) => id === entityId)
      const { covers } = visitableDefinition(context.definitions, entity)
      const areas = covers ? [{ center: entity.tile, radius: covers.radius }] : []
      return coverFromEnemies(player, areas, context)
    },
    'fact.player.turn.ended': townCoversAsTurnStarts(playerAfter),
    'fact.turn.ended': townCoversAsTurnStarts(firstPlayer)
  }
})
