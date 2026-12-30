import { footprintLayerStyle } from './shared.js'

export function getEntityLayerStyle({ entity, map, definitions = {} }) {
  return footprintLayerStyle({
    entity,
    map,
    definition: definitions.whirlpools?.[entity.type],
    cssName: 'whirlpool',
    typeDataKey: 'whirlpoolType'
  })
}
