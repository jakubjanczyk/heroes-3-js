import { getStatusBarText } from '../../../game/heroes/status-bar-text.js'
import { seenThroughVisions } from '../../../game/heroes/visions.js'
import { withQuestGiverName } from '../../../game/heroes/visitable-objects/quests.js'
import { visitedText } from '../../../game/heroes/visitable-objects/visits.js'
import { isTileExplored, viewingPlayer } from '../../../game/state/queries.js'
import { APP_FACT_WORLD_READY, APP_UI_TILE_HOVERED } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import { createMapObjects } from '../map-objects.js'

// The status bar under the map: names whatever the mouse is over.
export const registerStatusBarModule = defineModule(
  ({ env, state }) => {
    const statusBar = env.document.getElementById('status-bar')
    const mapObjects = createMapObjects(state)

    let definitions = {}

    function showText(text) {
      if (statusBar.textContent !== text) {
        statusBar.textContent = text
      }
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            mapObjects.onWorldReady(event.detail)
            definitions = event.detail.definitions
          }
        },
        {
          type: APP_UI_TILE_HOVERED,
          handler: (event) => {
            const { tile } = event.detail
            if (!tile || !isTileExplored(state.get(), viewingPlayer(state.get()), tile)) {
              showText('')
              return
            }

            const entity = mapObjects.getEntityAt(tile)
            showText(
              getStatusBarText({
                entity: withQuestGiverName(state.get(), entity, definitions),
                ground: mapObjects.getGroundAt(tile),
                definitions,
                visitedText: visitedText(state.get(), entity, definitions),
                exactCount: seenThroughVisions(state.get(), entity, definitions)
              })
            )
          }
        }
      ]
    }
  },
  {
    id: 'status-bar',
    phase: 'view',
    consumes: [APP_FACT_WORLD_READY, APP_UI_TILE_HOVERED],
    produces: []
  }
)
