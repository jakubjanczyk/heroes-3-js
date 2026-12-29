import { isEntityKind } from '../domain/entity-queries.js'

export function isTown(entity) {
  return isEntityKind(entity, 'TOWN')
}

export function isMine(entity) {
  return isEntityKind(entity, 'MINE')
}

export function isDwelling(entity) {
  return isEntityKind(entity, 'DWELLING')
}

export function isGarrison(entity) {
  return isEntityKind(entity, 'GARRISON')
}

export function isShipyard(entity) {
  return isEntityKind(entity, 'SHIPYARD')
}

export function isLighthouse(entity) {
  return isEntityKind(entity, 'LIGHTHOUSE')
}

export function fliesFlag(entity) {
  return [isMine, isDwelling, isGarrison, isShipyard, isLighthouse].some((isKind) => isKind(entity))
}

export function isBonusObject(entity) {
  return isEntityKind(entity, 'BONUS_OBJECT')
}

export function isResourceGenerator(entity) {
  return isEntityKind(entity, 'RESOURCE_GENERATOR')
}
