import { calendarDateOfTurn } from '../../../game/heroes/calendar.js'
import { monthOfTurn } from '../../../game/heroes/special-weeks.js'
import { hasSummoningPortal, rollSummoningPortal } from '../../../game/heroes/summoning-portal.js'
import { townBuildingsCatalogue } from '../../../game/heroes/town-buildings.js'
import {
  APP_COMMAND_GAME_SETUP_REQUESTED,
  APP_FACT_DWELLING_FLAGGED,
  APP_FACT_TOWN_BUILDING_BUILT,
  APP_FACT_TOWN_CAPTURED,
  APP_FACT_TOWN_PORTAL_SUMMONED,
  APP_FACT_TURN_ENDED,
  APP_FACT_WORLD_READY,
  APP_UI_RESTORE_COMPLETED,
  APP_UI_RESTORE_STARTED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'

export const registerSummoningPortalModule = defineModule(
  ({ emitAll, config, state }) => {
    const random = typeof config?.random === 'function' ? config.random : Math.random
    let definitions = {}
    let isRestoring = false

    function portalTownIds({ owner, isEmpty = false } = {}) {
      const { towns } = state.get()
      return Object.entries(towns.byId)
        .filter(([, town]) => town.owner && (!owner || town.owner === owner))
        .filter(([, town]) => !isEmpty || !town.portal)
        .filter(([, town]) =>
          hasSummoningPortal({
            buildings: townBuildingsCatalogue(definitions, town.type).buildings,
            built: town.built
          })
        )
        .map(([townId]) => townId)
    }

    function summon(townIds, { isPlague = false } = {}) {
      if (isRestoring) {
        return
      }
      const current = state.get()
      emitAll(
        townIds.flatMap((townId) => {
          const offer = rollSummoningPortal({
            dwellings: Object.values(current.dwellings ?? {}),
            player: current.towns.byId[townId].owner,
            definitions,
            isPlague,
            random
          })
          return offer
            ? [{ type: APP_FACT_TOWN_PORTAL_SUMMONED, detail: { entityId: townId, ...offer } }]
            : []
        })
      )
    }

    function onNewDay(turnNumber) {
      if (calendarDateOfTurn(turnNumber).day !== 1) {
        return
      }
      const month = monthOfTurn(state.get().weekName, turnNumber)
      summon(portalTownIds(), { isPlague: month?.kind === 'plague' })
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            definitions = event.detail.definitions ?? {}
          }
        },
        {
          type: APP_COMMAND_GAME_SETUP_REQUESTED,
          handler: () => summon(portalTownIds({ isEmpty: true }))
        },
        { type: APP_FACT_TURN_ENDED, handler: ({ detail }) => onNewDay(detail.turnNumber) },
        {
          type: APP_FACT_TOWN_BUILDING_BUILT,
          handler: ({ detail }) =>
            summon(portalTownIds({ isEmpty: true }).filter((id) => id === detail.entityId))
        },
        {
          type: APP_FACT_TOWN_CAPTURED,
          handler: ({ detail }) => summon(portalTownIds().filter((id) => id === detail.entityId))
        },
        {
          type: APP_FACT_DWELLING_FLAGGED,
          handler: ({ detail }) => summon(portalTownIds({ owner: detail.owner, isEmpty: true }))
        },
        { type: APP_UI_RESTORE_STARTED, handler: () => (isRestoring = true) },
        { type: APP_UI_RESTORE_COMPLETED, handler: () => (isRestoring = false) }
      ]
    }
  },
  {
    id: 'summoning-portal',
    phase: 'domain',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_COMMAND_GAME_SETUP_REQUESTED,
      APP_FACT_TURN_ENDED,
      APP_FACT_TOWN_BUILDING_BUILT,
      APP_FACT_TOWN_CAPTURED,
      APP_FACT_DWELLING_FLAGGED,
      APP_UI_RESTORE_STARTED,
      APP_UI_RESTORE_COMPLETED
    ],
    produces: [APP_FACT_TOWN_PORTAL_SUMMONED]
  }
)
