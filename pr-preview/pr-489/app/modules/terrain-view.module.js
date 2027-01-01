import { renderTerrainLayer } from '../../engine/layers/terrain-layer.js'
import { APP_FACT_WORLD_READY } from '../events.js'
import { defineModule } from './shared/module-runtime.js'

export const registerTerrainViewModule = defineModule(
  ({ env, config }) => {
    const terrainLayer = env.document?.querySelector('.terrain-layer')
    const createElement = env.document?.createElement?.bind(env.document)

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            if (!terrainLayer) {
              return
            }

            const { map } = event.detail
            const renderTerrain = () => {
              renderTerrainLayer({
                container: terrainLayer,
                terrainArt: config?.content?.terrainArt,
                map,
                createElement
              })
            }

            renderTerrain()
            env.window?.requestAnimationFrame?.(() => {})
          }
        }
      ]
    }
  },
  {
    id: 'terrain-view',
    phase: 'view',
    consumes: [APP_FACT_WORLD_READY],
    produces: []
  }
)
