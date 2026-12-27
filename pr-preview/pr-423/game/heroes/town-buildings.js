import { townBehavior } from './entity-behaviors/town.js'
import { dailyIncomeOfTown } from './town-income.js'
import { canAfford, isShortOf } from './treasury.js'

// Every town starts with its Village Hall.
const STARTING_BUILDINGS = ['VILLAGE_HALL']

export function startingBuildingsOf(town) {
  return [...new Set([...STARTING_BUILDINGS, ...(town.buildings ?? [])])]
}
// Every faction has the same halls and forts.
export const HALL_CHAIN = ['VILLAGE_HALL', 'TOWN_HALL', 'CITY_HALL', 'CAPITOL']
export const FORT_CHAIN = ['FORT', 'CITADEL', 'CASTLE']

export const BUILDING_STATUS = Object.freeze({
  BUILT: 'built',
  BUILDABLE: 'buildable',
  MISSING_REQUIREMENTS: 'missingRequirements',
  BUILT_TODAY: 'builtToday',
  NEEDS_WATER: 'needsWater',
  ONE_PER_PLAYER: 'onePerPlayer',
  NOT_ENOUGH_RESOURCES: 'notEnoughResources'
})

// What a town type can build: the buildings every town has (buildings.json) with the town type's
// own (its `buildings` in towns.json, which may also change a shared one), and the Hall's layout:
// rows of chains, each chain the buildings one slot shows in turn (Fort, Citadel, Castle); and
// where the town picture draws each building (its `picture`).
// A town type's entry for a shared building changes only what it names: Castle's Blacksmith
// gives its own description and keeps the shared cost.
function mergeBuildings(shared, own) {
  const merged = { ...shared }
  for (const [buildingId, building] of Object.entries(own)) {
    merged[buildingId] = { ...shared[buildingId], ...building }
  }
  return merged
}

export function townBuildingsCatalogue(definitions, townType) {
  const townDefinition = definitions?.towns?.[townType] ?? {}
  return {
    buildings: mergeBuildings(definitions?.buildings ?? {}, townDefinition.buildings ?? {}),
    hall: townDefinition.hall ?? [],
    picture: townDefinition.picture ?? {}
  }
}

// A building that upgrades another isn't a structure of its own, unless its data says otherwise
// (`structure`): the Town Hall counts though it upgrades the Village Hall, the Fort doesn't though
// it upgrades nothing.
const isStructure = (building = {}) => building.structure ?? !building.upgrades

export const structuresIn = (built, buildings) =>
  [...built].filter((buildingId) => isStructure(buildings?.[buildingId])).length

const NEIGHBOUR_OFFSETS = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => ({ x: dx, y: dy })))

// A town can build a Shipyard only by the water: any water tile touching the town.
export function isTownNextToWater(town, map) {
  const townTiles = [{ x: 0, y: 0 }, ...townBehavior.footprintOffsets].map((offset) => ({
    x: town.tile.x + offset.x,
    y: town.tile.y + offset.y
  }))

  return townTiles.some((tile) =>
    NEIGHBOUR_OFFSETS.some(
      (offset) =>
        map?.getTerrainType({ x: tile.x + offset.x, y: tile.y + offset.y })?.name === 'water'
    )
  )
}

export function missingRequirements(building, built) {
  return (building.requires ?? []).filter((requiredId) => !built.has(requiredId))
}

// town: { built, hasBuiltToday, isNextToWater }; builtElsewhere(buildingId) says whether another
// town of the player has it; treasury is the player's resources by type. A
// building shows as short of resources only once nothing else stops it.
export function buildingStatus({ buildingId, building, town, builtElsewhere, treasury }) {
  if (town.built.has(buildingId)) {
    return BUILDING_STATUS.BUILT
  }
  if (building.requiresWater && !town.isNextToWater) {
    return BUILDING_STATUS.NEEDS_WATER
  }
  if (building.onePerPlayer && builtElsewhere(buildingId)) {
    return BUILDING_STATUS.ONE_PER_PLAYER
  }
  if (town.hasBuiltToday) {
    return BUILDING_STATUS.BUILT_TODAY
  }
  if (missingRequirements(building, town.built).length > 0) {
    return BUILDING_STATUS.MISSING_REQUIREMENTS
  }
  if (!canAfford(treasury, building.cost)) {
    return BUILDING_STATUS.NOT_ENOUGH_RESOURCES
  }
  return BUILDING_STATUS.BUILDABLE
}

// A Hall slot shows the first building of its chain not built yet, or the last once all are.
function slotBuildingId(chain, built) {
  return chain.find((buildingId) => !built.has(buildingId)) ?? chain.at(-1)
}

export function describeCost(cost = {}, resources = {}, treasury = {}) {
  return Object.keys(resources)
    .filter((resourceType) => cost[resourceType] > 0)
    .map((resourceType) => ({
      resource: resources[resourceType].name ?? resourceType,
      amount: cost[resourceType],
      isShort: isShortOf(treasury, cost, resourceType)
    }))
}

// The Hall as the player sees it: its title (the town's hall building) and its rows of slots.
export function describeHall({ catalogue, town, builtElsewhere, resources, treasury }) {
  const { buildings, hall } = catalogue
  const nameOf = (buildingId) => buildings[buildingId]?.name ?? buildingId
  const hallChain = hall[0]?.[0] ?? []

  return {
    title: nameOf(hallChain.findLast((buildingId) => town.built.has(buildingId)) ?? 'Hall'),
    rows: hall.map((row) =>
      row.map((chain) => {
        const buildingId = slotBuildingId(chain, town.built)
        const building = buildings[buildingId] ?? {}
        return {
          buildingId,
          name: nameOf(buildingId),
          description: building.description ?? '',
          status: buildingStatus({ buildingId, building, town, builtElsewhere, treasury }),
          cost: describeCost(building.cost, resources, treasury),
          missingRequirements: missingRequirements(building, town.built).map(nameOf)
        }
      })
    )
  }
}

// The town box: the town's highest hall and fort, each with its level in the
// chain (a fort of level 0, with no name, when the town has none), and the gold it earns a day.
export function describeTownBox({ catalogue, built }) {
  const { buildings } = catalogue
  const nameOf = (buildingId) => buildings[buildingId]?.name ?? buildingId
  const hallLevel = hallLevelOf(built)

  return {
    hall: { name: nameOf(HALL_CHAIN[hallLevel - 1]), level: hallLevel },
    fort: { name: fortNameOf({ buildings, built }), level: fortLevelOf(built) },
    goldIncome: dailyIncomeOfTown({ buildings, built }).GOLD_PILE ?? 0
  }
}

// 1 for a Village Hall up to 4 for a Capitol.
export function hallLevelOf(built) {
  return Math.max(1, HALL_CHAIN.findLastIndex((buildingId) => built.has(buildingId)) + 1)
}

// The kingdom overview: how many of the towns stand at each hall, from Village Hall to Capitol.
export function countTownsByHall({ buildings, builtInTowns }) {
  const levels = builtInTowns.map(hallLevelOf)
  return HALL_CHAIN.map((buildingId, index) => ({
    name: buildings[buildingId]?.name ?? buildingId,
    level: index + 1,
    count: levels.filter((level) => level === index + 1).length
  }))
}

// 1 for a Fort, 2 for a Citadel, 3 for a Castle, 0 for none.
export function fortLevelOf(built) {
  return FORT_CHAIN.findLastIndex((buildingId) => built.has(buildingId)) + 1
}

// The town's highest fort: Fort, Citadel or Castle; null when it has none.
export function fortNameOf({ buildings, built }) {
  const fortLevel = fortLevelOf(built)
  if (fortLevel === 0) {
    return null
  }

  const buildingId = FORT_CHAIN[fortLevel - 1]
  return buildings[buildingId]?.name ?? buildingId
}
