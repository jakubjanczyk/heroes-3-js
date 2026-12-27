import { footprintLayerStyle } from './shared.js'

export function getEntityLayerStyle({ entity, map, definitions = {} }) {
  return footprintLayerStyle({
    entity,
    map,
    definition: definitions.hillForts?.[entity.type],
    cssName: 'hill-fort',
    typeDataKey: 'hillFortType'
  })
}
