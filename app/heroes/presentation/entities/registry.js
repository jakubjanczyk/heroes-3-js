import * as artifact from './artifact.js'
import * as boat from './boat.js'
import * as bonusObject from './bonus-object.js'
import * as borderGuard from './border-guard.js'
import * as denOfThieves from './den-of-thieves.js'
import * as dwelling from './dwelling.js'
import * as garrison from './garrison.js'
import * as hero from './hero.js'
import * as hillFort from './hill-fort.js'
import * as lighthouse from './lighthouse.js'
import * as market from './market.js'
import * as mine from './mine.js'
import * as monolith from './monolith.js'
import * as monster from './monster.js'
import * as obstacle from './obstacle.js'
import * as prison from './prison.js'
import * as refugeeCamp from './refugee-camp.js'
import * as resource from './resource.js'
import * as resourceGenerator from './resource-generator.js'
import * as shipyard from './shipyard.js'
import * as town from './town.js'
import * as treasureChest from './treasure-chest.js'
import * as university from './university.js'
import * as warMachineFactory from './war-machine-factory.js'
import * as whirlpool from './whirlpool.js'

const presentationByKind = Object.freeze({
  ARTIFACT: artifact,
  BOAT: boat,
  BONUS_OBJECT: bonusObject,
  BORDER_GUARD: borderGuard,
  DEN_OF_THIEVES: denOfThieves,
  MONOLITH: monolith,
  DWELLING: dwelling,
  GARRISON: garrison,
  HERO: hero,
  HILL_FORT: hillFort,
  LIGHTHOUSE: lighthouse,
  MARKET: market,
  MINE: mine,
  MONSTER: monster,
  OBSTACLE: obstacle,
  PRISON: prison,
  REFUGEE_CAMP: refugeeCamp,
  RESOURCE: resource,
  RESOURCE_GENERATOR: resourceGenerator,
  SHIPYARD: shipyard,
  TOWN: town,
  TREASURE_CHEST: treasureChest,
  UNIVERSITY: university,
  WAR_MACHINE_FACTORY: warMachineFactory,
  WHIRLPOOL: whirlpool
})

export function getEntityPresentation(entity) {
  const kind = entity?.kind
  if (typeof kind !== 'string' || kind.length < 1) {
    return null
  }

  return presentationByKind[kind] ?? null
}

export function getEntityLayerStyle({ entity, map, definitions }) {
  const presentation = getEntityPresentation(entity)
  if (!presentation?.getEntityLayerStyle) {
    return null
  }

  return presentation.getEntityLayerStyle({ entity, map, definitions })
}

export function getEntityFadeOutSpec({ entityKind }) {
  if (typeof entityKind !== 'string' || entityKind.length < 1) {
    return null
  }

  const presentation = presentationByKind[entityKind] ?? null
  return presentation?.fadeOut ?? null
}

// Heroes move and owner flags are updated in place. Only stationary objects
// with known footprints can safely leave the DOM between camera visits.
const singleTile = new Set(['MONSTER', 'RESOURCE', 'TREASURE_CHEST', 'ARTIFACT'])
const stationaryObjects = new Set([
  'BONUS_OBJECT',
  'BORDER_GUARD',
  'DEN_OF_THIEVES',
  'HILL_FORT',
  'MARKET',
  'MONOLITH',
  'PRISON',
  'REFUGEE_CAMP',
  'UNIVERSITY',
  'WAR_MACHINE_FACTORY',
  'WHIRLPOOL'
])
const center = [{ x: 0, y: 0 }]
const stationarySpan = [
  { x: -1, y: -1 },
  { x: 0, y: 0 },
  { x: 1, y: 0 }
]

export function windowOffsets(entity, definitions) {
  if (singleTile.has(entity.kind)) return center
  if (stationaryObjects.has(entity.kind)) return stationarySpan
  if (entity.kind === 'RESOURCE_GENERATOR') {
    const { left, right, rows } = resourceGenerator.pictureBox(definitions, entity)
    const tiles = []
    for (let y = 1 - rows; y <= 0; y++) {
      for (let x = -left; x <= right; x++) tiles.push({ x, y })
    }
    return tiles
  }
  if (entity.kind === 'OBSTACLE') return definitions.obstacles?.[entity.type]?.blocks
}
