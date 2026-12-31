import { getTownName } from '../../../game/heroes/entity-behaviors/town.js'
import { isTown } from '../../../game/heroes/entity-kinds.js'
import { townOwner } from '../../../game/heroes/state/towns.js'
import {
  hasTownGate,
  ONLY_VISITING_HEROES_USE_THE_GATE,
  townGateDestinations
} from '../../../game/heroes/town-gate.js'
import { activePlayer, heroIdAt } from '../../../game/state/queries.js'
import { APP_FACT_HERO_MOVED, APP_FACT_WORLD_READY } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_TOWN_GATE_OPEN_REQUESTED,
  APP_COMMAND_TOWN_GATE_REQUESTED,
  APP_FACT_TOWN_LEFT,
  APP_FACT_TOWN_VISITED,
  APP_UI_TOWN_GATE_TOWNS_OFFERED,
  APP_UI_TOWN_MESSAGE_OPENED
} from '../events.js'

export const registerTownGateModule = defineModule(
  ({ emit, emitAll, state }) => {
    let definitions = {}
    let townsById = new Map()

    const tileOf = (townId) => townsById.get(townId).tile

    function gateUsableIn(townId) {
      const current = state.get()
      return (
        townsById.has(townId) &&
        townOwner(current, townId) === activePlayer(current) &&
        hasTownGate(current, definitions, townId)
      )
    }

    function destinationsFrom(townId) {
      return townGateDestinations({ state: state.get(), definitions, townId, tileOf })
    }

    function open(townId) {
      if (!gateUsableIn(townId)) {
        return
      }
      const heroId = heroIdAt(state.get(), tileOf(townId))
      if (!heroId) {
        emit(APP_UI_TOWN_MESSAGE_OPENED, { message: ONLY_VISITING_HEROES_USE_THE_GATE })
        return
      }
      emit(APP_UI_TOWN_GATE_TOWNS_OFFERED, {
        heroId,
        townId,
        towns: destinationsFrom(townId).map((id) => ({
          id,
          name: getTownName({ entity: townsById.get(id), definitions })
        }))
      })
    }

    function goThrough({ heroId, townId, toTownId }) {
      const from = gateUsableIn(townId) ? tileOf(townId) : null
      if (
        !from ||
        heroIdAt(state.get(), from) !== heroId ||
        !destinationsFrom(townId).includes(toTownId)
      ) {
        return
      }
      const to = tileOf(toTownId)
      emitAll([
        { type: APP_FACT_TOWN_LEFT, detail: { entityId: townId } },
        { type: APP_FACT_HERO_MOVED, detail: { heroId, from, to, teleported: true } },
        {
          type: APP_FACT_TOWN_VISITED,
          detail: {
            heroId,
            entityId: toTownId,
            entityType: townsById.get(toTownId).type,
            tile: to
          }
        }
      ])
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            definitions = event.detail.definitions ?? {}
            townsById = new Map(
              event.detail.scenario.entities.filter(isTown).map((town) => [town.id, town])
            )
          }
        },
        {
          type: APP_COMMAND_TOWN_GATE_OPEN_REQUESTED,
          handler: (event) => open(event.detail.entityId)
        },
        { type: APP_COMMAND_TOWN_GATE_REQUESTED, handler: (event) => goThrough(event.detail) }
      ]
    }
  },
  {
    id: 'town-gate',
    phase: 'domain',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_COMMAND_TOWN_GATE_OPEN_REQUESTED,
      APP_COMMAND_TOWN_GATE_REQUESTED
    ],
    produces: [
      APP_UI_TOWN_GATE_TOWNS_OFFERED,
      APP_UI_TOWN_MESSAGE_OPENED,
      APP_FACT_TOWN_LEFT,
      APP_FACT_HERO_MOVED,
      APP_FACT_TOWN_VISITED
    ]
  }
)
