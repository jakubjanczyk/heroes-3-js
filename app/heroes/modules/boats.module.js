import { decideMaxMovementPoints } from '../../../game/heroes/turn-system.js'
import {
  APP_FACT_HERO_MOVED,
  APP_FACT_MOVEMENT_POINTS_CHANGED,
  APP_FACT_WORLD_READY
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'

export const registerBoatsModule = defineModule(
  ({ emit, state }) => {
    let definitions = {}

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            definitions = event.detail.definitions ?? {}
          }
        },
        {
          type: APP_FACT_HERO_MOVED,
          handler: ({ detail: { heroId, boards, lands } }) => {
            if (!boards && !lands) {
              return
            }
            const movementPoints = decideMaxMovementPoints(state.get(), { heroId, definitions })
            if (movementPoints) {
              emit(APP_FACT_MOVEMENT_POINTS_CHANGED, movementPoints)
            }
          }
        }
      ]
    }
  },
  {
    id: 'boats',
    phase: 'domain',
    consumes: [APP_FACT_WORLD_READY, APP_FACT_HERO_MOVED],
    produces: [APP_FACT_MOVEMENT_POINTS_CHANGED]
  }
)
