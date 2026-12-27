import { footprintLayerStyle } from './shared.js'

export function getEntityLayerStyle({ entity, map, definitions = {} }) {
  return footprintLayerStyle({
    entity,
    map,
    definition: definitions.monoliths?.[entity.type],
    cssName: 'monolith',
    typeDataKey: 'monolithType'
  })
}
