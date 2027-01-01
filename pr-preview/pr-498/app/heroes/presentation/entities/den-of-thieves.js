import { footprintLayerStyle } from './shared.js'

export function getEntityLayerStyle({ entity, map, definitions = {} }) {
  return footprintLayerStyle({
    entity,
    map,
    definition: definitions.densOfThieves?.[entity.type],
    cssName: 'den-of-thieves',
    typeDataKey: 'denOfThievesType'
  })
}
