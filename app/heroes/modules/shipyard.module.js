import { isBoat, isHero } from '../../../game/domain/entity-queries.js'
import { nextBoatId } from '../../../game/heroes/boats.js'
import { isShipyard } from '../../../game/heroes/entity-kinds.js'
import {
  ABANDONED_SHIPYARD,
  abandonedShipyardFoundBy,
  BOAT_COST,
  boatTileOf,
  CANNOT_BUILD_ANOTHER_BOAT,
  isBoatAt
} from '../../../game/heroes/shipyard.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import { resourcesOf } from '../../../game/heroes/state/kingdoms.js'
import { shipyardOwner } from '../../../game/heroes/state/map-objects.js'
import { builtIn, townOwner } from '../../../game/heroes/state/towns.js'
import { describeCost } from '../../../game/heroes/town-buildings.js'
import { canAfford } from '../../../game/heroes/treasury.js'
import { activePlayer, heroOwner, viewingPlayer } from '../../../game/state/queries.js'
import {
  APP_FACT_ENTITIES_ADDED,
  APP_FACT_INTERACTION_REACHED,
  APP_FACT_WORLD_READY,
  APP_UI_NOTICE_OPENED,
  APP_UI_UNREACHABLE_TILE_CLICKED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_SHIPYARD_BUILD_REQUESTED,
  APP_COMMAND_SHIPYARD_OPEN_REQUESTED,
  APP_FACT_RESOURCES_SPENT,
  APP_FACT_SHIPYARD_FLAGGED,
  APP_UI_SHIPYARD_UPDATED,
  APP_UI_TOWN_MESSAGE_OPENED
} from '../events.js'
import { createMapObjects } from '../map-objects.js'

export const registerShipyardModule = defineModule(
  ({ emit, emitAll, state }) => {
    const mapObjects = createMapObjects(state)
    let definitions = {}
    let map = null

    function canUseShipyard(entityId) {
      const current = state.get()
      const player = activePlayer(current)
      return (
        shipyardOwner(current, entityId) === player ||
        (townOwner(current, entityId) === player && builtIn(current, entityId).has('SHIPYARD'))
      )
    }

    function isPassedOver(tile) {
      const entity = mapObjects.getEntityAt(tile)
      return Boolean(entity) && !isBoat(entity) && !isHero(entity)
    }

    const boatTileFor = (entityId) =>
      boatTileOf(mapObjects.getEntityById(entityId), map, isPassedOver)

    function whyNoBoat(entityId, abandonedMessage = ABANDONED_SHIPYARD) {
      const boatTile = boatTileFor(entityId)
      if (!boatTile) {
        return abandonedMessage
      }
      return isBoatAt(state.get(), boatTile) ? CANNOT_BUILD_ANOTHER_BOAT : null
    }

    function treasury() {
      return resourcesOf(state.get(), activePlayer(state.get()))
    }

    function offerBoat(entityId) {
      emit(APP_UI_SHIPYARD_UPDATED, {
        entityId,
        cost: describeCost(BOAT_COST, definitions.resources, treasury()),
        canBuild: canAfford(treasury(), BOAT_COST)
      })
    }

    function openInTown({ entityId }) {
      if (!canUseShipyard(entityId)) {
        return
      }
      const message = whyNoBoat(entityId)
      if (message) {
        emit(APP_UI_TOWN_MESSAGE_OPENED, { message })
      } else {
        offerBoat(entityId)
      }
    }

    function openOnMap(entityId, abandonedMessage) {
      const message = whyNoBoat(entityId, abandonedMessage)
      if (message) {
        emit(APP_UI_NOTICE_OPENED, { title: null, message })
      } else {
        offerBoat(entityId)
      }
    }

    function visit({ entityId, heroId }) {
      const player = heroOwner(state.get(), heroId)
      if (!player || !isShipyard(mapObjects.getEntityById(entityId))) {
        return
      }
      if (shipyardOwner(state.get(), entityId) !== player) {
        emit(APP_FACT_SHIPYARD_FLAGGED, { entityId, owner: player })
      }
      if (player === viewingPlayer(state.get())) {
        openOnMap(entityId, abandonedShipyardFoundBy(heroById(state.get(), heroId).name))
      }
    }

    // The player opens their own Shipyard by clicking any of its tiles the selected hero can't walk to.
    function openWithoutVisit({ tile }) {
      const entity = mapObjects.getEntityAt(tile)
      if (
        isShipyard(entity) &&
        shipyardOwner(state.get(), entity.id) === viewingPlayer(state.get())
      ) {
        openOnMap(entity.id)
      }
    }

    function build({ entityId }) {
      if (!canUseShipyard(entityId) || whyNoBoat(entityId) || !canAfford(treasury(), BOAT_COST)) {
        return
      }
      const boat = {
        id: nextBoatId(state.get(), entityId),
        kind: 'BOAT',
        type: 'BOAT',
        tile: boatTileFor(entityId)
      }
      emitAll([
        {
          type: APP_FACT_RESOURCES_SPENT,
          detail: {
            player: activePlayer(state.get()),
            resources: { ...BOAT_COST },
            reason: 'shipyard.boat',
            entityId
          }
        },
        { type: APP_FACT_ENTITIES_ADDED, detail: { entities: [boat] } }
      ])
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: ({ detail: world }) => {
            mapObjects.onWorldReady(world)
            definitions = world.definitions ?? {}
            map = world.map
          }
        },
        { type: APP_FACT_INTERACTION_REACHED, handler: (event) => visit(event.detail) },
        {
          type: APP_UI_UNREACHABLE_TILE_CLICKED,
          handler: (event) => openWithoutVisit(event.detail)
        },
        {
          type: APP_COMMAND_SHIPYARD_OPEN_REQUESTED,
          handler: (event) => openInTown(event.detail)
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
      APP_FACT_INTERACTION_REACHED,
      APP_UI_UNREACHABLE_TILE_CLICKED,
      APP_COMMAND_SHIPYARD_OPEN_REQUESTED,
      APP_COMMAND_SHIPYARD_BUILD_REQUESTED
    ],
    produces: [
      APP_UI_SHIPYARD_UPDATED,
      APP_UI_TOWN_MESSAGE_OPENED,
      APP_UI_NOTICE_OPENED,
      APP_FACT_SHIPYARD_FLAGGED,
      APP_FACT_RESOURCES_SPENT,
      APP_FACT_ENTITIES_ADDED
    ]
  }
)
