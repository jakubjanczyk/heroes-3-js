import { getTownName } from '../../../game/heroes/entity-behaviors/town.js'
import { isTown } from '../../../game/heroes/entity-kinds.js'
import { hasBuiltToday, viewingPlayersTownIds } from '../../../game/heroes/state/towns.js'
import { heroIdsOf, viewingPlayer } from '../../../game/state/queries.js'
import {
  APP_COMMAND_CAMERA_CENTER_ON_TILE,
  APP_FACT_TURN_ENDED,
  APP_FACT_WORLD_READY,
  APP_UI_CENTER_ON_SELECTION_REQUESTED,
  APP_UI_HERO_SELECTED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_TOWN_OPEN_REQUESTED,
  APP_FACT_TOWN_BUILDING_BUILT,
  APP_FACT_TOWN_CAPTURED,
  APP_UI_FIRST_TOWN_REQUESTED,
  APP_UI_NEXT_TOWN_REQUESTED,
  APP_UI_TOWN_SELECTED
} from '../events.js'
import { prepareCastle, prepareRampart } from '../gradients/castle.js'
import { markSelectedTown, renderTownList } from '../presentation/town-list.js'

// Registered after the info box, which shows the hero when the game starts.
// The town list on the adventure panel. Clicking a town selects it and centres
// the map on it; clicking the selected town again, or double-clicking one, opens its town screen.
export const registerTownListModule = defineModule(
  ({ emit, env, state }) => {
    const townList = env.document?.getElementById('town-list')
    let townsById = new Map()
    let definitions = {}
    let selectedTownId = null

    function render() {
      if (!townList) {
        return
      }

      const ids = viewingPlayersTownIds(state.get())
      const factions = new Set(ids.map((id) => townsById.get(id)?.type))
      if (factions.has('CASTLE')) prepareCastle(env.document)
      if (factions.has('RAMPART')) prepareRampart(env.document)

      renderTownList(townList, env.document, {
        towns: ids.map((entityId) => ({
          entityId,
          name: getTownName({ entity: townsById.get(entityId), definitions }),
          builtToday: hasBuiltToday(state.get(), entityId)
        })),
        selectedTownId
      })
    }

    function selectTown(townId) {
      const town = townsById.get(townId)
      selectedTownId = townId
      markSelectedTown(townList, selectedTownId)
      emit(APP_UI_TOWN_SELECTED, {
        entityId: townId,
        name: getTownName({ entity: town, definitions })
      })
      centerOnTown(townId)
    }

    function centerOnTown(townId) {
      emit(APP_COMMAND_CAMERA_CENTER_ON_TILE, { tile: townsById.get(townId).tile })
    }

    function selectFirstTown() {
      const [firstTownId] = viewingPlayersTownIds(state.get())
      if (firstTownId) {
        selectTown(firstTownId)
      }
    }

    function selectNextTown() {
      const townIds = viewingPlayersTownIds(state.get())
      if (townIds.length > 0) {
        selectTown(townIds[(townIds.indexOf(selectedTownId) + 1) % townIds.length])
      }
    }

    function townClickedIn(event) {
      event.stopPropagation()
      return event.target.closest?.('.town-list__town')?.dataset.entityId ?? null
    }

    return {
      domSubscriptions: [
        {
          target: townList,
          type: 'click',
          handler: (event) => {
            const townId = townClickedIn(event)
            if (!townId) {
              return
            }

            if (townId === selectedTownId) {
              emit(APP_COMMAND_TOWN_OPEN_REQUESTED, { entityId: townId })
              return
            }

            selectTown(townId)
          }
        },
        {
          target: townList,
          type: 'dblclick',
          handler: (event) => {
            const townId = townClickedIn(event)
            if (townId) {
              emit(APP_COMMAND_TOWN_OPEN_REQUESTED, { entityId: townId })
            }
          }
        }
      ],
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            const { entities } = event.detail.scenario
            townsById = new Map(entities.filter(isTown).map((town) => [town.id, town]))
            definitions = event.detail.definitions ?? {}
            selectedTownId = null
            render()
            if (heroIdsOf(state.get(), viewingPlayer(state.get())).length === 0) {
              selectFirstTown()
            }
          }
        },
        ...[APP_FACT_TOWN_CAPTURED, APP_FACT_TOWN_BUILDING_BUILT, APP_FACT_TURN_ENDED].map(
          (type) => ({ type, handler: () => render() })
        ),
        { type: APP_UI_FIRST_TOWN_REQUESTED, handler: selectFirstTown },
        { type: APP_UI_NEXT_TOWN_REQUESTED, handler: selectNextTown },
        {
          type: APP_UI_CENTER_ON_SELECTION_REQUESTED,
          handler: () => {
            if (selectedTownId) {
              centerOnTown(selectedTownId)
            }
          }
        },
        {
          type: APP_UI_HERO_SELECTED,
          handler: () => {
            selectedTownId = null
            if (townList) {
              markSelectedTown(townList, selectedTownId)
            }
          }
        }
      ]
    }
  },
  {
    id: 'town-list',
    phase: 'view',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_FACT_TOWN_CAPTURED,
      APP_FACT_TOWN_BUILDING_BUILT,
      APP_FACT_TURN_ENDED,
      APP_UI_HERO_SELECTED,
      APP_UI_FIRST_TOWN_REQUESTED,
      APP_UI_NEXT_TOWN_REQUESTED,
      APP_UI_CENTER_ON_SELECTION_REQUESTED
    ],
    produces: [
      APP_UI_TOWN_SELECTED,
      APP_COMMAND_CAMERA_CENTER_ON_TILE,
      APP_COMMAND_TOWN_OPEN_REQUESTED
    ]
  }
)
