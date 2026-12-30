import { describeMonsterGroup } from './monster-count.js'
import { TREASURE_CHEST_NAME } from './treasure-chest.js'

const DEFINITIONS_KEY_BY_KIND = Object.freeze({
  ARTIFACT: 'artifacts',
  MONSTER: 'monsters',
  OBSTACLE: 'obstacles',
  PRISON: 'prisons',
  RESOURCE: 'resources',
  MINE: 'mines',
  DEN_OF_THIEVES: 'densOfThieves',
  MONOLITH: 'monoliths',
  WHIRLPOOL: 'whirlpools',
  DWELLING: 'dwellings',
  RESOURCE_GENERATOR: 'resourceGenerators',
  BONUS_OBJECT: 'bonusObjects',
  BORDER_GUARD: 'borderGuards',
  GARRISON: 'garrisons',
  MARKET: 'markets',
  HILL_FORT: 'hillForts',
  UNIVERSITY: 'universities',
  REFUGEE_CAMP: 'refugeeCamps',
  SHIPYARD: 'shipyards',
  LIGHTHOUSE: 'lighthouses',
  WAR_MACHINE_FACTORY: 'warMachineFactories',
  TOWN: 'towns'
})

const BOAT_NAME = 'Boat'

export function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

// The name of a map object; monsters go by their plural name ("Skeletons"), and a town the
// scenario names by its own name ("Whitemoon").
export function getEntityName({ entity, definitions }) {
  if (entity.displayName) {
    return entity.displayName
  }
  if (entity.kind === 'HERO') {
    return entity.name ?? definitions.hero.name
  }
  if (entity.kind === 'TOWN' && entity.name) {
    return entity.name
  }
  if (entity.kind === 'TREASURE_CHEST') {
    return TREASURE_CHEST_NAME
  }

  if (entity.kind === 'BOAT') {
    return BOAT_NAME
  }

  const definition = definitions[DEFINITIONS_KEY_BY_KIND[entity.kind]][entity.type]
  return definition.namePlural ?? definition.name
}

function describeExactMonsterCount(entity, definitions) {
  const creature = definitions.monsters[entity.type]
  return `${entity.count} ${entity.count === 1 ? creature.name : creature.namePlural}`
}

export function describeGround({ terrainName, isHole, isDiggable }) {
  if (isHole) {
    return ['Hole']
  }
  return [capitalize(terrainName), ...(isDiggable ? ['(digging ok)'] : [])]
}

// What the status bar says about a map tile: the name of what stands on it,
// or the terrain name when nothing does. Monsters also get the size of the group ("Pack of Skeletons"),
// and an object each hero uses once whether the selected hero has ("Star Axis (Visited)").
export function describeTile({
  entity,
  ground,
  definitions,
  visitedText = null,
  exactCount = false
}) {
  if (!entity) {
    return describeGround(ground).join(' ')
  }
  if (entity.kind === 'MONSTER' && exactCount) {
    return describeExactMonsterCount(entity, definitions)
  }
  const name = getEntityName({ entity, definitions })
  if (entity.kind === 'MONSTER') {
    return describeMonsterGroup(entity.count, name)
  }
  return visitedText ? `${name} ${visitedText}` : name
}

export function getStatusBarText(options) {
  return options.entity?.flavor ?? describeTile(options)
}
