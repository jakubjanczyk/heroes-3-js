import { footprintLayerStyle } from './shared.js'

export function getEntityLayerStyle({ entity, map, definitions = {} }) {
  const style = footprintLayerStyle({
    entity,
    map,
    definition: definitions.lighthouses?.[entity.type],
    cssName: 'lighthouse',
    typeDataKey: 'lighthouseType'
  })
  style.dataset.sprite = 'lighthouse'
  return style
}
