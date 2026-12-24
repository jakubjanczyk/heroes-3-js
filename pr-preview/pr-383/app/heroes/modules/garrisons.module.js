import { isGarrison } from '../../../game/domain/entity-queries.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import { garrisonCreatures } from '../../../game/heroes/state/map-objects.js'
import { hasCreatures } from '../../../game/heroes/town-garrison.js'
import { heroOwner } from '../../../game/state/queries.js'
import {
  APP_FACT_GARRISON_CAPTURED,
  APP_FACT_HERO_MOVED,
  APP_FACT_MOVE_FINISHED,
  APP_FACT_WORLD_READY,
  APP_UI_RESTORE_COMPLETED,
  APP_UI_RESTORE_STARTED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'

export const registerGarrisonsModule = defineModule(
  ({ emit, state }) => {
    let garrisons = []
    let isRestoring = false

    function captureEmptyGarrisonAt(tile, heroId) {
      const garrison = garrisons.find(
        (entity) => entity.tile.x === tile.x && entity.tile.y === tile.y
      )
      if (!garrison) {
        return
      }
      const current = state.get()
      const owner = heroOwner(current, heroId)
      const isEmpty = !hasCreatures(garrisonCreatures(current, garrison.id))
      if (owner && isEmpty && current.garrisons[garrison.id].owner !== owner) {
        emit(APP_FACT_GARRISON_CAPTURED, { entityId: garrison.id, owner })
      }
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            garrisons = (event.detail.scenario?.entities ?? []).filter(isGarrison)
          }
        },
        { type: APP_UI_RESTORE_STARTED, handler: () => (isRestoring = true) },
        { type: APP_UI_RESTORE_COMPLETED, handler: () => (isRestoring = false) },
        {
          type: APP_FACT_HERO_MOVED,
          handler: (event) => {
            const { heroId, to } = event.detail
            const isFlying = Boolean(heroById(state.get(), heroId)?.flight)
            if (!isRestoring && !isFlying) {
              captureEmptyGarrisonAt(to, heroId)
            }
          }
        },
        // A flying hero visits only the tile they land on.
        {
          type: APP_FACT_MOVE_FINISHED,
          handler: (event) => captureEmptyGarrisonAt(event.detail.reachedTile, event.detail.heroId)
        }
      ]
    }
  },
  {
    id: 'garrisons',
    phase: 'domain',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_UI_RESTORE_STARTED,
      APP_UI_RESTORE_COMPLETED,
      APP_FACT_HERO_MOVED,
      APP_FACT_MOVE_FINISHED
    ],
    produces: [APP_FACT_GARRISON_CAPTURED]
  }
)
