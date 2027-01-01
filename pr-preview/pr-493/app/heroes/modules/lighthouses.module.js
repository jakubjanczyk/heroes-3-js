import { isLighthouse } from '../../../game/heroes/entity-kinds.js'
import { lighthouseOwner } from '../../../game/heroes/state/map-objects.js'
import { heroOwner, viewingPlayer } from '../../../game/state/queries.js'
import {
  APP_FACT_INTERACTION_REACHED,
  APP_FACT_WORLD_READY,
  APP_UI_NOTICE_OPENED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import { APP_FACT_LIGHTHOUSE_FLAGGED } from '../events.js'
import { createMapObjects } from '../map-objects.js'

const UNDER_CONTROL =
  'This lighthouse is now under your control, and all of your ships will now move further each turn.'

export const registerLighthousesModule = defineModule(
  ({ emit, state }) => {
    const mapObjects = createMapObjects(state)

    function visit({ entityId, heroId }) {
      const player = heroOwner(state.get(), heroId)
      if (
        !player ||
        !isLighthouse(mapObjects.getEntityById(entityId)) ||
        lighthouseOwner(state.get(), entityId) === player
      ) {
        return
      }
      emit(APP_FACT_LIGHTHOUSE_FLAGGED, { entityId, owner: player })
      if (player === viewingPlayer(state.get())) {
        emit(APP_UI_NOTICE_OPENED, { title: null, message: UNDER_CONTROL })
      }
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => mapObjects.onWorldReady(event.detail)
        },
        { type: APP_FACT_INTERACTION_REACHED, handler: (event) => visit(event.detail) }
      ]
    }
  },
  {
    id: 'lighthouses',
    phase: 'domain',
    consumes: [APP_FACT_WORLD_READY, APP_FACT_INTERACTION_REACHED],
    produces: [APP_FACT_LIGHTHOUSE_FLAGGED, APP_UI_NOTICE_OPENED]
  }
)
