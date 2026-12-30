import { footprintLayerStyle } from './shared.js'

export function getEntityLayerStyle({ entity, map, definitions = {} }) {
  return footprintLayerStyle({
    entity,
    map,
    definition: definitions.shipyards?.[entity.type],
    cssName: 'shipyard',
    typeDataKey: 'shipyardType'
  })
}
