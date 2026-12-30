import { footprintLayerStyle } from './shared.js'

// No picture yet: the guard or gate shows its name on its tiles.
export function getEntityLayerStyle({ entity, map, definitions = {} }) {
  return footprintLayerStyle({
    entity,
    map,
    definition: definitions.borderGuards?.[entity.type],
    cssName: 'border-guard',
    typeDataKey: 'borderGuardType'
  })
}
