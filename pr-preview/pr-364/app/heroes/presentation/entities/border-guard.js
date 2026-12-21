// No picture yet: the guard shows its name on its tile.
export function getEntityLayerStyle({ entity, map, definitions = {} }) {
  return {
    className: 'entity entity--border-guard',
    width: map.tileWidth,
    height: map.tileHeight,
    offsetX: -Math.round(map.tileWidth / 2),
    offsetY: -Math.round(map.tileHeight / 2),
    label: definitions.borderGuards?.[entity.type]?.name ?? null,
    dataset: { borderGuardType: entity.type }
  }
}
