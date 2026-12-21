import { typeToClass } from './shared.js'

// No picture yet: the University shows its name across the tiles it covers.
export function getEntityLayerStyle({ entity, map, definitions = {} }) {
  const university = definitions.universities?.[entity.type]
  const offsets = [{ x: 0, y: 0 }, ...(university?.footprint ?? [])]
  const columns = offsets.map((offset) => offset.x)
  const rows = offsets.map((offset) => offset.y)
  const leftColumn = Math.min(...columns)
  const topRow = Math.min(...rows)
  return {
    className: `entity entity--university entity--university-type-${typeToClass(entity.type)}`,
    width: map.tileWidth * (Math.max(...columns) - leftColumn + 1),
    height: map.tileHeight * (Math.max(...rows) - topRow + 1),
    offsetX: Math.round(leftColumn * map.tileWidth - map.tileWidth / 2),
    offsetY: Math.round(topRow * map.tileHeight - map.tileHeight / 2),
    label: university?.name ?? null,
    dataset: { universityType: entity.type }
  }
}
