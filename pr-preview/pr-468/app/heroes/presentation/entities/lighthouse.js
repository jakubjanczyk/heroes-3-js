import { footprintLayerStyle } from './shared.js'

export function getEntityLayerStyle({ entity, map, definitions = {} }) {
  return footprintLayerStyle({
    entity,
    map,
    definition: definitions.lighthouses?.[entity.type],
    cssName: 'lighthouse',
    typeDataKey: 'lighthouseType'
  })
}
