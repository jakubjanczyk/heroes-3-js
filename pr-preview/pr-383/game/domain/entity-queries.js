export function isEntityKind(entity, kind) {
  return Boolean(entity && entity.kind === kind)
}

export function isHero(entity) {
  return isEntityKind(entity, 'HERO')
}

export function isBoat(entity) {
  return isEntityKind(entity, 'BOAT')
}

export function findHero(entities) {
  if (!Array.isArray(entities)) {
    return null
  }

  return entities.find(isHero) ?? null
}
