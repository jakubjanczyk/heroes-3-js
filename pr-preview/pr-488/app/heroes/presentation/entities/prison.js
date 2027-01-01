import { footprintLayerStyle } from './shared.js'

export function getEntityLayerStyle({ entity, map, definitions = {} }) {
  return footprintLayerStyle({
    entity,
    map,
    definition: definitions.prisons?.[entity.type],
    cssName: 'prison',
    typeDataKey: 'prisonType'
  })
}
