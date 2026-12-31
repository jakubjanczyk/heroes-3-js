import { footprintLayerStyle } from './shared.js'

export function getEntityLayerStyle({ entity, map, definitions = {} }) {
  return footprintLayerStyle({
    entity,
    map,
    definition: definitions.refugeeCamps?.[entity.type],
    cssName: 'refugee-camp',
    typeDataKey: 'refugeeCampType'
  })
}
