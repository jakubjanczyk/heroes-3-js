import { renderFogLayer } from '../../engine/layers/fog-layer.js'
import { fogChangesSince, isTileExplored, viewingPlayer } from '../../game/state/queries.js'
import { APP_FACT_WORLD_READY, APP_UI_DEV_FOG_OF_WAR_CHANGED } from '../events.js'
import { defineModule } from './shared/module-runtime.js'

function revealingFacts(config) {
  const fogSlice = config?.content?.stateSlices?.find(({ key }) => key === 'fog')
  return Object.keys(fogSlice?.on ?? {})
}

export const registerFogViewModule = defineModule(
  ({ env, config, state }) => {
    const fogLayer = env.document?.querySelector('.fog-layer')
    const createElement = env.document?.createElement?.bind(env.document)

    let map = null
    let updateCover
    let shownState = null

    function renderFog() {
      if (!fogLayer || !map) {
        return
      }

      const current = state.get()
      const player = viewingPlayer(current)
      updateCover = renderFogLayer({
        container: fogLayer,
        map,
        isExplored: (tile) => isTileExplored(current, player, tile),
        createElement
      })
      shownState = current
    }

    function updateFog() {
      if (!fogLayer || !map) {
        return
      }

      const current = state.get()
      updateCover?.(fogChangesSince(shownState, current, viewingPlayer(current)))
      shownState = current
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            map = event.detail.map
            renderFog()
          }
        },
        ...revealingFacts(config).map((type) => ({ type, handler: updateFog })),
        { type: APP_UI_DEV_FOG_OF_WAR_CHANGED, handler: renderFog }
      ]
    }
  },
  {
    id: 'fog-view',
    phase: 'view',
    consumes: (config) => [
      APP_FACT_WORLD_READY,
      ...revealingFacts(config),
      APP_UI_DEV_FOG_OF_WAR_CHANGED
    ],
    produces: []
  }
)
