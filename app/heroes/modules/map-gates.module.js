import { BATTLE_DEFENDER_ENEMY_HERO } from '../../../game/heroes/enemy-hero-battle.js'
import { gateExits, isMapGate } from '../../../game/heroes/map-gates.js'
import { heroIdAt } from '../../../game/state/queries.js'
import { APP_FACT_HERO_MOVED, APP_FACT_WORLD_READY } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import { APP_COMMAND_MAP_GATE_ENTER_REQUESTED, APP_FACT_BATTLE_STARTED } from '../events.js'

export const registerMapGatesModule = defineModule(
  ({ emit, config, state }) => {
    const random = typeof config?.random === 'function' ? config.random : Math.random
    let definitions = {}
    let gates = []

    function enter({ heroId, entityId }) {
      const gate = gates.find(({ id }) => id === entityId)
      const current = state.get()
      const exits = gateExits({ state: current, definitions, gates, gate, heroId })
      if (exits.length === 0) {
        return
      }

      const { tile } = exits[Math.floor(random() * exits.length)]
      const enemyHeroId = heroIdAt(current, tile)
      if (enemyHeroId) {
        emit(APP_FACT_BATTLE_STARTED, {
          formationAnchor: 'rear',
          heroId,
          entityId: enemyHeroId,
          entityType: 'HERO',
          tile,
          defender: { kind: BATTLE_DEFENDER_ENEMY_HERO, heroId: enemyHeroId }
        })
        return
      }
      emit(APP_FACT_HERO_MOVED, { heroId, from: gate.tile, to: tile, teleported: true })
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            definitions = event.detail.definitions ?? {}
            gates = event.detail.scenario.entities.filter(isMapGate)
          }
        },
        {
          type: APP_COMMAND_MAP_GATE_ENTER_REQUESTED,
          handler: (event) => enter(event.detail)
        }
      ]
    }
  },
  {
    id: 'map-gates',
    phase: 'domain',
    consumes: [APP_FACT_WORLD_READY, APP_COMMAND_MAP_GATE_ENTER_REQUESTED],
    produces: [APP_FACT_BATTLE_STARTED, APP_FACT_HERO_MOVED]
  }
)
