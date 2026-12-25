import {
  visitableEntrances,
  visitableFootprint
} from '../../../../game/heroes/visitable-objects/definitions.js'
import { typeToClass } from './shared.js'

// No pictures yet: the object shows its name over the rectangle around its entrance and the
// tiles it blocks, the tiles inside it a hero can walk on shaded.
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
  const covered = new Set(offsets.map(({ x, y }) => `${x},${y}`))
  const walkableTiles = []
  for (let y = topRow; y <= 0; y += 1) {
    for (let x = leftColumn; x <= Math.max(...columns); x += 1) {
      if (!covered.has(`${x},${y}`)) {
        const left = (x - leftColumn) * map.tileWidth
        const top = (y - topRow) * map.tileHeight
        walkableTiles.push(
          `var(--walkable-tile) ${left}px ${top}px / ${map.tileWidth}px ${map.tileHeight}px no-repeat`
        )
      }
    }
  }
  return {
    styleVars: { '--walkable-tiles': walkableTiles.join(', ') || 'none' },
    className: `entity entity--bonus-object entity--bonus-object-type-${typeToClass(entity.type)}`,
    width,
    height,
    offsetX: Math.round(leftColumn * map.tileWidth - map.tileWidth / 2),
    offsetY: -Math.round(height - map.tileHeight / 2),
    label: definitions.bonusObjects?.[entity.type]?.name ?? null,
    dataset: { bonusObjectType: entity.type }
  }
}
