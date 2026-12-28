import { kingdomReports } from '../../../game/heroes/state/kingdom-report.js'
import { builtIn, tavernCountOf, townOwner } from '../../../game/heroes/state/towns.js'
import { thievesGuildReport } from '../../../game/heroes/thieves-guild.js'
import { heroIdAt, heroOwner, viewingPlayer } from '../../../game/state/queries.js'
import { APP_FACT_WORLD_READY } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_THIEVES_GUILD_OPEN_REQUESTED,
  APP_UI_THIEVES_GUILD_UPDATED
} from '../events.js'

export const registerThievesGuildModule = defineModule(
  ({ emit, state }) => {
    let definitions = {}
    let dens = new Map()

    function tavernsShownInDen(current, den) {
      const heroId = heroIdAt(current, den.tile)
      return heroId && heroOwner(current, heroId) === viewingPlayer(current)
        ? definitions.densOfThieves[den.type].taverns
        : null
    }

    function tavernsShownInTown(current, townId) {
      const player = townOwner(current, townId)
      return player === viewingPlayer(current) && builtIn(current, townId).has('TAVERN')
        ? tavernCountOf(current, player)
        : null
    }

    function open(entityId) {
      const current = state.get()
      const den = dens.get(entityId)
      const taverns = den ? tavernsShownInDen(current, den) : tavernsShownInTown(current, entityId)
      if (taverns === null) {
        return
      }
      emit(
        APP_UI_THIEVES_GUILD_UPDATED,
        thievesGuildReport({
          kingdoms: kingdomReports(current, definitions),
          taverns,
          monsters: definitions.monsters,
          artifacts: definitions.artifacts
        })
      )
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            definitions = event.detail.definitions ?? {}
            dens = new Map(
              event.detail.scenario.entities
                .filter((entity) => entity.kind === 'DEN_OF_THIEVES')
                .map((entity) => [entity.id, entity])
            )
          }
        },
        {
          type: APP_COMMAND_THIEVES_GUILD_OPEN_REQUESTED,
          handler: (event) => open(event.detail.entityId)
        }
      ]
    }
  },
  {
    id: 'thieves-guild',
    phase: 'domain',
    consumes: [APP_FACT_WORLD_READY, APP_COMMAND_THIEVES_GUILD_OPEN_REQUESTED],
    produces: [APP_UI_THIEVES_GUILD_UPDATED]
  }
)
