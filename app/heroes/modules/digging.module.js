import { NOTHING_FOUND, reasonNotToDig } from '../../../game/heroes/digging.js'
import {
  activePlayer,
  heroMovementPoints,
  heroTile,
  selectedHeroIdOf,
  viewingPlayer
} from '../../../game/state/queries.js'
import { createMapEntities } from '../../../game/systems/map-entities.js'
import {
  APP_FACT_MOVEMENT_POINTS_CHANGED,
  APP_FACT_WORLD_READY,
  APP_UI_NOTICE_OPENED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import { APP_COMMAND_HERO_DIG_REQUESTED, APP_FACT_HOLE_DUG } from '../events.js'

export const registerDiggingModule = defineModule(
  ({ emit, emitAll, state }) => {
    const mapEntities = createMapEntities(state.get)
    let map = null

    function dig() {
      const current = state.get()
      const player = viewingPlayer(current)
      const heroId = selectedHeroIdOf(current, player)
      if (!heroId || activePlayer(current) !== player) {
        return
      }
      const refusal = reasonNotToDig({
        state: current,
        map,
        objectAt: mapEntities.objectAt,
        heroId
      })
      if (!refusal) {
        const { max } = heroMovementPoints(current, heroId)
        emitAll([
          { type: APP_FACT_HOLE_DUG, detail: { heroId, tile: heroTile(current, heroId) } },
          { type: APP_FACT_MOVEMENT_POINTS_CHANGED, detail: { heroId, value: 0, max } }
        ])
      }
      emit(APP_UI_NOTICE_OPENED, { title: null, message: refusal ?? NOTHING_FOUND })
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            map = event.detail.map
            mapEntities.onWorldReady(event.detail)
          }
        },
        { type: APP_COMMAND_HERO_DIG_REQUESTED, handler: dig }
      ]
    }
  },
  {
    id: 'digging',
    phase: 'domain',
    consumes: [APP_FACT_WORLD_READY, APP_COMMAND_HERO_DIG_REQUESTED],
    produces: [APP_FACT_HOLE_DUG, APP_FACT_MOVEMENT_POINTS_CHANGED, APP_UI_NOTICE_OPENED]
  }
)
