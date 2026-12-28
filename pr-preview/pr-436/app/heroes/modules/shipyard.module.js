import { isTown } from '../../../game/heroes/entity-kinds.js'
import {
  ABANDONED_SHIPYARD,
  BOAT_COST,
  CANNOT_BUILD_ANOTHER_BOAT,
  isBoatAt,
  nextBoatId,
  townBoatTile
} from '../../../game/heroes/shipyard.js'
import { resourcesOf } from '../../../game/heroes/state/kingdoms.js'
import { builtIn, townOwner } from '../../../game/heroes/state/towns.js'
import { describeCost } from '../../../game/heroes/town-buildings.js'
import { canAfford } from '../../../game/heroes/treasury.js'
import { activePlayer } from '../../../game/state/queries.js'
import { APP_FACT_ENTITIES_ADDED, APP_FACT_WORLD_READY } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_SHIPYARD_BUILD_REQUESTED,
  APP_COMMAND_SHIPYARD_OPEN_REQUESTED,
  APP_FACT_RESOURCES_SPENT,
  APP_UI_SHIPYARD_UPDATED,
  APP_UI_TOWN_MESSAGE_OPENED
} from '../events.js'

export const registerShipyardModule = defineModule(
  ({ emit, emitAll, state }) => {
    let definitions = {}
    let boatTilesByTownId = new Map()

    function canUseShipyard(townId) {
      return (
        townOwner(state.get(), townId) === activePlayer(state.get()) &&
        builtIn(state.get(), townId).has('SHIPYARD')
      )
    }

    function whyNoBoat(boatTile) {
      if (!boatTile) {
        return ABANDONED_SHIPYARD
      }
      return isBoatAt(state.get(), boatTile) ? CANNOT_BUILD_ANOTHER_BOAT : null
    }

    function treasury() {
      return resourcesOf(state.get(), activePlayer(state.get()))
    }

    function open({ entityId: townId }) {
      if (!canUseShipyard(townId)) {
        return
      }
      const message = whyNoBoat(boatTilesByTownId.get(townId))
      if (message) {
        emit(APP_UI_TOWN_MESSAGE_OPENED, { message })
        return
      }
      emit(APP_UI_SHIPYARD_UPDATED, {
        entityId: townId,
        cost: describeCost(BOAT_COST, definitions.resources, treasury()),
        canBuild: canAfford(treasury(), BOAT_COST)
      })
    }

    function build({ entityId: townId }) {
      const tile = boatTilesByTownId.get(townId)
      if (!canUseShipyard(townId) || whyNoBoat(tile) || !canAfford(treasury(), BOAT_COST)) {
        return
      }
      const boat = { id: nextBoatId(state.get(), townId), kind: 'BOAT', type: 'BOAT', tile }
      emitAll([
        {
          type: APP_FACT_RESOURCES_SPENT,
          detail: {
            player: activePlayer(state.get()),
            resources: { ...BOAT_COST },
            reason: 'town.shipyard',
            entityId: townId
          }
        },
        { type: APP_FACT_ENTITIES_ADDED, detail: { entities: [boat] } }
      ])
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: ({ detail: { scenario, map, definitions: worldDefinitions } }) => {
            definitions = worldDefinitions ?? {}
            boatTilesByTownId = new Map(
              scenario.entities.filter(isTown).map((town) => [town.id, townBoatTile(town, map)])
            )
          }
        },
        {
          type: APP_COMMAND_SHIPYARD_OPEN_REQUESTED,
          handler: (event) => open(event.detail)
        },
        {
          type: APP_COMMAND_SHIPYARD_BUILD_REQUESTED,
          handler: (event) => build(event.detail)
        }
      ]
    }
  },
  {
    id: 'shipyard',
    phase: 'domain',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_COMMAND_SHIPYARD_OPEN_REQUESTED,
      APP_COMMAND_SHIPYARD_BUILD_REQUESTED
    ],
    produces: [
      APP_UI_SHIPYARD_UPDATED,
      APP_UI_TOWN_MESSAGE_OPENED,
      APP_FACT_RESOURCES_SPENT,
      APP_FACT_ENTITIES_ADDED
    ]
  }
)
