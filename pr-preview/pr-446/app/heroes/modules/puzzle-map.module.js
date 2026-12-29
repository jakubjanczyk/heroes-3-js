import { buryGrail, puzzleMap } from '../../../game/heroes/puzzle-map.js'
import { buriedGrail } from '../../../game/heroes/state/grail.js'
import { obeliskCount, obelisksVisitedBy } from '../../../game/heroes/state/map-objects.js'
import { heroIdAt, viewingPlayer } from '../../../game/state/queries.js'
import { APP_COMMAND_GAME_SETUP_REQUESTED, APP_FACT_WORLD_READY } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_PUZZLE_MAP_OPEN_REQUESTED,
  APP_FACT_GRAIL_BURIED,
  APP_UI_PUZZLE_MAP_UPDATED
} from '../events.js'

export const registerPuzzleMapModule = defineModule(
  ({ emit, config, state }) => {
    const random = typeof config?.random === 'function' ? config.random : Math.random
    let world = null

    const isFree = (tile) =>
      world.map.isPassable(tile) &&
      !world.staticOccupancy.getAt(tile) &&
      !heroIdAt(state.get(), tile)

    function buryMissingGrail() {
      const chosenTile = world?.scenario.grail
      if (!world || buriedGrail(state.get()) || !(chosenTile || obeliskCount(state.get()) > 0)) {
        return
      }
      const grail = buryGrail({ chosenTile, map: world.map, isFree, random })
      if (grail) {
        emit(APP_FACT_GRAIL_BURIED, grail)
      }
    }

    function open() {
      const current = state.get()
      emit(
        APP_UI_PUZZLE_MAP_UPDATED,
        puzzleMap({
          grail: buriedGrail(current),
          map: world.map,
          visited: obelisksVisitedBy(current, viewingPlayer(current)),
          obelisks: obeliskCount(current)
        })
      )
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            world = event.detail
          }
        },
        { type: APP_COMMAND_GAME_SETUP_REQUESTED, handler: buryMissingGrail },
        { type: APP_COMMAND_PUZZLE_MAP_OPEN_REQUESTED, handler: open }
      ]
    }
  },
  {
    id: 'puzzle-map',
    phase: 'domain',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_COMMAND_GAME_SETUP_REQUESTED,
      APP_COMMAND_PUZZLE_MAP_OPEN_REQUESTED
    ],
    produces: [APP_FACT_GRAIL_BURIED, APP_UI_PUZZLE_MAP_UPDATED]
  }
)
