import { BATTLE_DEFENDER_ENEMY_HERO } from '../../../game/heroes/enemy-hero-battle.js'
import { armyLossInGate, gateExits, isMapGate } from '../../../game/heroes/map-gates.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import { FALLEN_OVERBOARD } from '../../../game/heroes/whirlpools.js'
import { heroIdAt, heroOwner, heroTile, viewingPlayer } from '../../../game/state/queries.js'
import { APP_FACT_HERO_MOVED, APP_FACT_WORLD_READY, APP_UI_NOTICE_OPENED } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_MAP_GATE_ENTER_REQUESTED,
  APP_FACT_BATTLE_STARTED,
  APP_FACT_HERO_ARMY_CHANGED
} from '../events.js'
import { describeGains } from '../presentation/visit-rewards.js'

export const registerMapGatesModule = defineModule(
  ({ emit, emitAll, config, state }) => {
    const random = typeof config?.random === 'function' ? config.random : Math.random
    let definitions = {}
    let gates = []

    function drawExitTile(gate, heroId) {
      const exits = gateExits({ state: state.get(), definitions, gates, gate, heroId })
      return exits[Math.floor(random() * exits.length)]?.tile ?? null
    }

    function fightForExit({ heroId, enemyHeroId, tile }) {
      emit(APP_FACT_BATTLE_STARTED, {
        formationAnchor: 'rear',
        heroId,
        entityId: enemyHeroId,
        entityType: 'HERO',
        tile,
        defender: { kind: BATTLE_DEFENDER_ENEMY_HERO, heroId: enemyHeroId }
      })
    }

    function tellWhatIsLost(heroId, lost) {
      const current = state.get()
      if (heroOwner(current, heroId) === viewingPlayer(current)) {
        emit(APP_UI_NOTICE_OPENED, {
          title: null,
          message: FALLEN_OVERBOARD,
          rewards: describeGains([{ type: 'lostCreatures', ...lost }], definitions)
        })
      }
    }

    function goThrough({ heroId, gate, to }) {
      const current = state.get()
      const loss = armyLossInGate(gate, heroById(current, heroId), definitions)
      const armyChanged = loss && {
        type: APP_FACT_HERO_ARMY_CHANGED,
        detail: { heroId, army: loss.army }
      }
      const moved = to && {
        type: APP_FACT_HERO_MOVED,
        detail: { heroId, from: heroTile(current, heroId), to, teleported: true }
      }
      emitAll([armyChanged, moved].filter(Boolean))
      if (loss) {
        tellWhatIsLost(heroId, loss.lost)
      }
    }

    function enter({ heroId, entityId }) {
      const gate = gates.find(({ id }) => id === entityId)
      const to = drawExitTile(gate, heroId)
      const enemyHeroId = to && heroIdAt(state.get(), to)
      if (enemyHeroId) {
        fightForExit({ heroId, enemyHeroId, tile: to })
        return
      }
      goThrough({ heroId, gate, to })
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
    produces: [
      APP_FACT_BATTLE_STARTED,
      APP_FACT_HERO_ARMY_CHANGED,
      APP_FACT_HERO_MOVED,
      APP_UI_NOTICE_OPENED
    ]
  }
)
