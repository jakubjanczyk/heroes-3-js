import { footprintLayerStyle } from './shared.js'

export function getEntityLayerStyle({ entity, map, definitions = {} }) {
  const style = footprintLayerStyle({
    entity,
    map,
    definition: definitions.shipyards?.[entity.type],
    cssName: 'shipyard',
    typeDataKey: 'shipyardType'
  })
  style.dataset.sprite = 'shipyard'
  return style
}
