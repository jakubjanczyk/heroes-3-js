import { isMine } from '../../../game/domain/entity-queries.js'
import { isAbandonedMine, rollAbandonedMine } from '../../../game/heroes/abandoned-mine.js'
import {
  drawnMineIncome,
  isMineDefendedAgainst,
  objectGuards
} from '../../../game/heroes/state/map-objects.js'
import { heroOwner } from '../../../game/state/queries.js'
import {
  APP_COMMAND_GAME_SETUP_REQUESTED,
  APP_FACT_INTERACTION_REACHED,
  APP_FACT_MINE_CAPTURED,
  APP_FACT_MINES_ROLLED,
  APP_FACT_WORLD_READY,
  APP_UI_GARRISON_OPEN_REQUESTED,
  APP_UI_RESTORE_COMPLETED,
  APP_UI_RESTORE_STARTED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'

// A hero arriving at a mine without guards captures it for the hero's owner; one arriving at a mine
// that is already its owner's may leave creatures there. The mines' income is
// paid with each new day as part of the game state.
export const registerMinesModule = defineModule(
  ({ emit, config, state }) => {
    const random = typeof config?.random === 'function' ? config.random : Math.random
    let definitions = {}
    let abandonedMines = []
    let isRestoring = false

    function rollMissingMines() {
      const mines = Object.fromEntries(
        abandonedMines
          .filter((mine) => !drawnMineIncome(state.get(), mine.id))
          .map((mine) => [mine.id, rollAbandonedMine(mine, definitions, random)])
      )
      if (Object.keys(mines).length > 0) {
        emit(APP_FACT_MINES_ROLLED, { mines })
      }
    }

    function visitOnArrival({ entityId, heroId }) {
      const current = state.get()
      const mine = current.mines[entityId]
      const owner = heroOwner(current, heroId)
      if (!mine || !owner) {
        return
      }
      if (mine.owner !== owner) {
        captureUnguarded({ entityId, mine, owner })
      } else if (!isRestoring) {
        emit(APP_UI_GARRISON_OPEN_REQUESTED, { heroId, entityId })
      }
    }

    function captureUnguarded({ entityId, mine, owner }) {
      const current = state.get()
      const isGuarded =
        objectGuards(current, entityId).length > 0 ||
        isMineDefendedAgainst(current, entityId, owner)
      if (!isGuarded) {
        emit(APP_FACT_MINE_CAPTURED, { entityId, entityType: mine.type, owner })
      }
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            definitions = event.detail.definitions ?? {}
            abandonedMines = (event.detail.scenario?.entities ?? []).filter(
              (entity) => isMine(entity) && isAbandonedMine(entity.type, definitions)
            )
          }
        },
        { type: APP_UI_RESTORE_STARTED, handler: () => (isRestoring = true) },
        { type: APP_UI_RESTORE_COMPLETED, handler: () => (isRestoring = false) },
        { type: APP_COMMAND_GAME_SETUP_REQUESTED, handler: rollMissingMines },
        {
          type: APP_FACT_INTERACTION_REACHED,
          handler: (event) => visitOnArrival(event.detail)
        }
      ]
    }
  },
  {
    id: 'mines',
    phase: 'domain',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_UI_RESTORE_STARTED,
      APP_UI_RESTORE_COMPLETED,
      APP_COMMAND_GAME_SETUP_REQUESTED,
      APP_FACT_INTERACTION_REACHED
    ],
    produces: [APP_FACT_MINE_CAPTURED, APP_FACT_MINES_ROLLED, APP_UI_GARRISON_OPEN_REQUESTED]
  }
)
