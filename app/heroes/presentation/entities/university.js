import { footprintLayerStyle } from './shared.js'

export function getEntityLayerStyle({ entity, map, definitions = {} }) {
  return footprintLayerStyle({
    entity,
    map,
    definition: definitions.universities?.[entity.type],
    cssName: 'university',
    typeDataKey: 'universityType'
  })
}
