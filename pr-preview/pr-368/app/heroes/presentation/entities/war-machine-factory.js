import { typeToClass } from './shared.js'

export function getEntityLayerStyle({ entity, map, definitions = {} }) {
  const factory = definitions.warMachineFactories?.[entity.type]
  const offsets = [{ x: 0, y: 0 }, ...(factory?.footprint ?? [])]
  const columns = offsets.map((offset) => offset.x)
  const rows = offsets.map((offset) => offset.y)
  const leftColumn = Math.min(...columns)
  const topRow = Math.min(...rows)
  return {
    className: `entity entity--war-machine-factory entity--war-machine-factory-type-${typeToClass(entity.type)}`,
    width: map.tileWidth * (Math.max(...columns) - leftColumn + 1),
    height: map.tileHeight * (Math.max(...rows) - topRow + 1),
    offsetX: Math.round(leftColumn * map.tileWidth - map.tileWidth / 2),
    offsetY: Math.round(topRow * map.tileHeight - map.tileHeight / 2),
    label: factory?.name ?? null,
    dataset: { warMachineFactoryType: entity.type }
  }
}
