import { renderFogLayer, revealFogTiles } from '../../engine/layers/fog-layer.js'
import { isTileExplored, tilesExploredSince, viewingPlayer } from '../../game/state/queries.js'
import {
  APP_FACT_HERO_FREED,
  APP_FACT_HERO_MOVED,
  APP_FACT_HERO_SECONDARY_SKILL_LEARNED,
  APP_FACT_MAP_OBJECT_VISITED,
  APP_FACT_MAP_REVEALED,
  APP_FACT_TOWN_BUILDING_BUILT,
  APP_FACT_TOWN_CAPTURED,
  APP_FACT_WORLD_READY,
  APP_UI_DEV_FOG_OF_WAR_CHANGED
} from '../events.js'
import { defineModule } from './shared/module-runtime.js'

export const registerFogViewModule = defineModule(
  ({ env, state }) => {
    const fogLayer = env.document?.querySelector('.fog-layer')
    const createElement = env.document?.createElement?.bind(env.document)

    let map = null
    let covers = new Map()
    let shownState = null

    function renderFog() {
      if (!fogLayer || !map) {
        return
      }

      const current = state.get()
      const player = viewingPlayer(current)
      covers = renderFogLayer({
        container: fogLayer,
        map,
        isExplored: (tile) => isTileExplored(current, player, tile),
        createElement
      })
      shownState = current
    }

    function revealExplored() {
      const current = state.get()
      revealFogTiles(covers, tilesExploredSince(shownState, current, viewingPlayer(current)))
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
        { type: APP_FACT_HERO_MOVED, handler: revealExplored },
        { type: APP_FACT_HERO_FREED, handler: revealExplored },
        { type: APP_FACT_HERO_SECONDARY_SKILL_LEARNED, handler: revealExplored },
        { type: APP_FACT_MAP_REVEALED, handler: revealExplored },
        { type: APP_FACT_MAP_OBJECT_VISITED, handler: revealExplored },
        { type: APP_FACT_TOWN_CAPTURED, handler: revealExplored },
        { type: APP_FACT_TOWN_BUILDING_BUILT, handler: revealExplored },
        { type: APP_UI_DEV_FOG_OF_WAR_CHANGED, handler: renderFog }
      ]
    }
  },
  {
    id: 'fog-view',
    phase: 'view',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_FACT_HERO_MOVED,
      APP_FACT_HERO_FREED,
      APP_FACT_HERO_SECONDARY_SKILL_LEARNED,
      APP_FACT_MAP_REVEALED,
      APP_FACT_MAP_OBJECT_VISITED,
      APP_FACT_TOWN_CAPTURED,
      APP_FACT_TOWN_BUILDING_BUILT,
      APP_UI_DEV_FOG_OF_WAR_CHANGED
    ],
    produces: []
  }
)
