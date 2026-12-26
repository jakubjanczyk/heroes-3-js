import * as artifact from './artifact.js'
import * as bonusObject from './bonus-object.js'
import * as dwelling from './dwelling.js'
import * as hero from './hero.js'
import * as market from './market.js'
import * as mine from './mine.js'
import * as monster from './monster.js'
import * as obstacle from './obstacle.js'
import * as resource from './resource.js'
import * as resourceGenerator from './resource-generator.js'
import * as town from './town.js'
import * as treasureChest from './treasure-chest.js'

const presentationByKind = Object.freeze({
  ARTIFACT: artifact,
  BONUS_OBJECT: bonusObject,
  DWELLING: dwelling,
  HERO: hero,
  MARKET: market,
  MINE: mine,
  MONSTER: monster,
  OBSTACLE: obstacle,
  RESOURCE: resource,
  RESOURCE_GENERATOR: resourceGenerator,
  TOWN: town,
  TREASURE_CHEST: treasureChest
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
const center = [{ x: 0, y: 0 }]

export function windowOffsets(entity, definitions) {
  if (singleTile.has(entity.kind)) return center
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
