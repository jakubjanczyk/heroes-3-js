import { footprintLayerStyle } from './shared.js'

export function getEntityLayerStyle({ entity, map, definitions = {} }) {
  return footprintLayerStyle({
    entity,
    map,
    definition: definitions.markets?.[entity.type],
    cssName: 'market',
    typeDataKey: 'marketType'
  })
}
