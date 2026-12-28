import { BATTLE_DEFENDER_ENEMY_HERO } from '../../../game/heroes/enemy-hero-battle.js'
import { monolithExits } from '../../../game/heroes/monoliths.js'
import { heroIdAt } from '../../../game/state/queries.js'
import { APP_FACT_HERO_MOVED, APP_FACT_WORLD_READY } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import { APP_COMMAND_MONOLITH_ENTER_REQUESTED, APP_FACT_BATTLE_STARTED } from '../events.js'

export const registerMonolithsModule = defineModule(
  ({ emit, config, state }) => {
    const random = typeof config?.random === 'function' ? config.random : Math.random
    let definitions = {}
    let monoliths = []

    function enter({ heroId, entityId }) {
      const monolith = monoliths.find(({ id }) => id === entityId)
      const current = state.get()
      const exits = monolithExits({ state: current, definitions, monoliths, monolith, heroId })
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
      emit(APP_FACT_HERO_MOVED, { heroId, from: monolith.tile, to: tile, teleported: true })
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            definitions = event.detail.definitions ?? {}
            monoliths = event.detail.scenario.entities.filter(({ kind }) => kind === 'MONOLITH')
          }
        },
        {
          type: APP_COMMAND_MONOLITH_ENTER_REQUESTED,
          handler: (event) => enter(event.detail)
        }
      ]
    }
  },
  {
    id: 'monoliths',
    phase: 'domain',
    consumes: [APP_FACT_WORLD_READY, APP_COMMAND_MONOLITH_ENTER_REQUESTED],
    produces: [APP_FACT_BATTLE_STARTED, APP_FACT_HERO_MOVED]
  }
)
