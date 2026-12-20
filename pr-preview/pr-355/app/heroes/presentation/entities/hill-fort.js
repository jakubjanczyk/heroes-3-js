import { typeToClass } from './shared.js'

// No pictures yet: the Hill Fort shows its name across its entrance and the tiles it blocks.
export function getEntityLayerStyle({ entity, map, definitions = {} }) {
  const fort = definitions.hillForts?.[entity.type]
  const columns = [0, ...(fort?.footprint ?? []).map((offset) => offset.x)]
  const leftColumn = Math.min(...columns)
  const width = map.tileWidth * (Math.max(...columns) - leftColumn + 1)
  const height = map.tileHeight
  return {
    className: `entity entity--hill-fort entity--hill-fort-type-${typeToClass(entity.type)}`,
    width,
    height,
    offsetX: Math.round(leftColumn * map.tileWidth - map.tileWidth / 2),
    offsetY: -Math.round(height / 2),
    label: fort?.name ?? null,
    dataset: { hillFortType: entity.type }
  }
}
