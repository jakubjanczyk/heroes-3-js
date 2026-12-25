import {
  revealCentres,
  visitableDefinition
} from '../../../game/heroes/visitable-objects/definitions.js'
import { heroTile, viewingPlayer } from '../../../game/state/queries.js'
import {
  APP_COMMAND_CAMERA_CENTER_ON_TILE,
  APP_FACT_WORLD_READY,
  APP_UI_ADVENTURE_MAP_COVERED,
  APP_UI_ADVENTURE_MAP_UNCOVERED,
  APP_UI_INTERACTION_MODAL_CLOSED,
  APP_UI_RESTORE_COMPLETED,
  APP_UI_REVEALED_PLACES_SHOWING,
  APP_UI_REVEALED_PLACES_SHOWN
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import { APP_FACT_MAP_OBJECT_VISITED } from '../events.js'

const PLACE_SHOWN_MS = 2000

export const registerRevealedPlacesViewModule = defineModule(
  ({ emit, state }) => {
    let definitions = {}
    let scenario = null
    let waiting = null
    let timer = null

    function forget() {
      clearTimeout(timer)
      waiting = null
    }

    function keepPlaces({ entityId, heroId, player }) {
      const entity = scenario?.entities.find(({ id }) => id === entityId)
      const isSeen = !player || player === viewingPlayer(state.get())
      if (!isSeen || !visitableDefinition(definitions, entity).reveals?.around) {
        return
      }
      const places = revealCentres(scenario, definitions, entity)
      waiting = places.length > 0 ? { heroId, places } : null
    }

    function showWaitingPlaces() {
      if (!waiting) {
        return
      }
      const { heroId, places } = waiting
      waiting = null
      emit(APP_UI_ADVENTURE_MAP_COVERED, {})
      emit(APP_UI_REVEALED_PLACES_SHOWING, {})
      showNext(places, heroId)
    }

    function showNext([place, ...rest], heroId) {
      if (!place) {
        goBackTo(heroId)
        return
      }
      emit(APP_COMMAND_CAMERA_CENTER_ON_TILE, { tile: place })
      timer = setTimeout(() => showNext(rest, heroId), PLACE_SHOWN_MS)
    }

    function goBackTo(heroId) {
      emit(APP_COMMAND_CAMERA_CENTER_ON_TILE, { tile: heroTile(state.get(), heroId) })
      emit(APP_UI_REVEALED_PLACES_SHOWN, {})
      emit(APP_UI_ADVENTURE_MAP_UNCOVERED, {})
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            forget()
            scenario = event.detail.scenario
            definitions = event.detail.definitions ?? {}
          }
        },
        { type: APP_FACT_MAP_OBJECT_VISITED, handler: (event) => keepPlaces(event.detail) },
        // Loading a game replays its visits, whose places were shown when they happened.
        { type: APP_UI_RESTORE_COMPLETED, handler: forget },
        { type: APP_UI_INTERACTION_MODAL_CLOSED, handler: showWaitingPlaces }
      ],
      dispose: forget
    }
  },
  {
    id: 'revealed-places-view',
    phase: 'view',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_FACT_MAP_OBJECT_VISITED,
      APP_UI_RESTORE_COMPLETED,
      APP_UI_INTERACTION_MODAL_CLOSED
    ],
    produces: [
      APP_COMMAND_CAMERA_CENTER_ON_TILE,
      APP_UI_ADVENTURE_MAP_COVERED,
      APP_UI_ADVENTURE_MAP_UNCOVERED,
      APP_UI_REVEALED_PLACES_SHOWING,
      APP_UI_REVEALED_PLACES_SHOWN
    ]
  }
)
