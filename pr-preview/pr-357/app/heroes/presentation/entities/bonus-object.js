import {
  visitableEntrances,
  visitableFootprint
} from '../../../../game/heroes/visitable-objects/definitions.js'
import { typeToClass } from './shared.js'

// No pictures yet: the object shows its name over its entrance and the tiles it blocks.
export function getEntityLayerStyle({ entity, map, definitions = {} }) {
  const offsets = [
    ...visitableFootprint(definitions, entity),
    ...visitableEntrances(definitions, entity),
    { x: 0, y: 0 }
  ]
  const columns = [...offsets.map((offset) => offset.x)]
  const leftColumn = Math.min(...columns)
  const topRow = Math.min(0, ...offsets.map((offset) => offset.y))
  const width = map.tileWidth * (Math.max(...columns) - leftColumn + 1)
  const height = map.tileHeight * (1 - topRow)
  const tileRects = offsets.map(({ x, y }) => {
    const left = (x - leftColumn) * map.tileWidth
    const top = (y - topRow) * map.tileHeight
    return `M${left} ${top}h${map.tileWidth}v${map.tileHeight}h${-map.tileWidth}z`
  })
  return {
    clipPath: `path('${tileRects.join('')}')`,
    className: `entity entity--bonus-object entity--bonus-object-type-${typeToClass(entity.type)}`,
    width,
    height,
    offsetX: Math.round(leftColumn * map.tileWidth - map.tileWidth / 2),
    offsetY: -Math.round(height - map.tileHeight / 2),
    label: definitions.bonusObjects?.[entity.type]?.name ?? null,
    dataset: { bonusObjectType: entity.type }
  }
}
