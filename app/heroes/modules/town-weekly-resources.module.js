import { calendarDateOfTurn } from '../../../game/heroes/calendar.js'
import { townBuildingsCatalogue } from '../../../game/heroes/town-buildings.js'
import { rollWeeklyResourcesOfTown } from '../../../game/heroes/town-income.js'
import { APP_FACT_TURN_ENDED, APP_FACT_WORLD_READY } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import { APP_FACT_TOWN_RESOURCES_PRODUCED } from '../events.js'

// As a week starts, each owned town's buildings with weekly resources (the Mystic Pond) roll what
// they make for the town's owner.
export const registerTownWeeklyResourcesModule = defineModule(
  ({ emitAll, config, state }) => {
    const random = typeof config?.random === 'function' ? config.random : Math.random
    let definitions = {}

    function produce(turnNumber) {
      if (calendarDateOfTurn(turnNumber).day !== 1) {
        return
      }
      const towns = Object.entries(state.get().towns.byId).filter(([, town]) => town.owner)
      emitAll(
        towns.flatMap(([townId, town]) => {
          const resources = rollWeeklyResourcesOfTown({
            buildings: townBuildingsCatalogue(definitions, town.type).buildings,
            built: town.built,
            random
          })
          return resources
            ? [
                {
                  type: APP_FACT_TOWN_RESOURCES_PRODUCED,
                  detail: { entityId: townId, player: town.owner, resources }
                }
              ]
            : []
        })
      )
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            definitions = event.detail.definitions ?? {}
          }
        },
        { type: APP_FACT_TURN_ENDED, handler: ({ detail }) => produce(detail.turnNumber) }
      ]
    }
  },
  {
    id: 'town-weekly-resources',
    phase: 'domain',
    consumes: [APP_FACT_WORLD_READY, APP_FACT_TURN_ENDED],
    produces: [APP_FACT_TOWN_RESOURCES_PRODUCED]
  }
)
