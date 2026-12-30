export function typeToClass(type) {
  if (typeof type !== 'string' || type.length === 0) {
    return null
  }

  return type.toLowerCase().replaceAll('_', '-')
}

export function footprintLayerStyle({ entity, map, definition, cssName, typeDataKey }) {
  const offsets = [
    { x: 0, y: 0 },
    ...(definition?.footprint ?? []),
    ...(definition?.entrances ?? [])
  ]
  const columns = offsets.map((offset) => offset.x)
  const rows = offsets.map((offset) => offset.y)
  const leftColumn = Math.min(...columns)
  const topRow = Math.min(...rows)
  return {
    className: `entity entity--${cssName} entity--${cssName}-type-${typeToClass(entity.type)}`,
    width: map.tileWidth * (Math.max(...columns) - leftColumn + 1),
    height: map.tileHeight * (Math.max(...rows) - topRow + 1),
    offsetX: Math.round(leftColumn * map.tileWidth - map.tileWidth / 2),
    offsetY: Math.round(topRow * map.tileHeight - map.tileHeight / 2),
    label: definition?.name ?? null,
    dataset: { [typeDataKey]: entity.type }
  }
}
