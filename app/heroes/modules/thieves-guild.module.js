import { getHeroPrimarySkills } from '../../../game/heroes/primary-skills.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import { dailyIncomeOfPlayer, resourcesOf } from '../../../game/heroes/state/kingdoms.js'
import { builtIn, tavernCountOf, townIdsOf, townOwner } from '../../../game/heroes/state/towns.js'
import { thievesGuildReport } from '../../../game/heroes/thieves-guild.js'
import {
  heroIdAt,
  heroIdsOf,
  heroOwner,
  playerColors,
  viewingPlayer
} from '../../../game/state/queries.js'
import {
  APP_COMMAND_THIEVES_GUILD_OPEN_REQUESTED,
  APP_FACT_WORLD_READY,
  APP_UI_THIEVES_GUILD_UPDATED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'

export const registerThievesGuildModule = defineModule(
  ({ emit, state }) => {
    let definitions = {}
    let dens = new Map()

    function heroOf(current, heroId) {
      const hero = heroById(current, heroId)
      return {
        name: hero.name,
        level: hero.level,
        experience: hero.experience,
        skills: getHeroPrimarySkills({ entity: hero, definitions }).map(({ name, value }) => ({
          name,
          value
        })),
        army: hero.army,
        artifacts: hero.artifacts
      }
    }

    function kingdomOf(current, player) {
      return {
        player,
        isHuman: player === viewingPlayer(current),
        towns: townIdsOf(current, player).length,
        heroes: heroIdsOf(current, player).map((heroId) => heroOf(current, heroId)),
        resources: resourcesOf(current, player),
        income: dailyIncomeOfPlayer(current, player, definitions).GOLD_PILE ?? 0
      }
    }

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
          kingdoms: playerColors(current).map((color) => kingdomOf(current, color)),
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
