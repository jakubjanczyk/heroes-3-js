import { footprintLayerStyle } from './shared.js'

export function getEntityLayerStyle({ entity, map, definitions = {} }) {
  return footprintLayerStyle({
    entity,
    map,
    definition: definitions.warMachineFactories?.[entity.type],
    cssName: 'war-machine-factory',
    typeDataKey: 'warMachineFactoryType'
  })
}
