import { footprintLayerStyle } from './shared.js'

// No picture yet: the garrison shows its name on its tiles.
export function getEntityLayerStyle({ entity, map, definitions = {} }) {
  return footprintLayerStyle({
    entity,
    map,
    definition: definitions.garrisons?.[entity.type],
    cssName: 'garrison',
    typeDataKey: 'garrisonType'
  })
}
