import { isTown } from '../../../game/domain/entity-queries.js'
import { haveTimedEventsHappened } from '../../../game/heroes/state/timed-events.js'
import { townIdsOf, townType } from '../../../game/heroes/state/towns.js'
import {
  resourceChangeOf,
  timedEventsOnDay,
  townChangeOf
} from '../../../game/heroes/timed-events.js'
import { townBuildingsCatalogue } from '../../../game/heroes/town-buildings.js'
import { playerColors, turnNumber, viewingPlayer } from '../../../game/state/queries.js'
import {
  APP_COMMAND_GAME_SETUP_REQUESTED,
  APP_FACT_TIMED_EVENT_HAPPENED,
  APP_FACT_TOWN_BUILDING_BUILT,
  APP_FACT_TURN_ENDED,
  APP_FACT_WORLD_READY,
  APP_UI_NOTICE_OPENED,
  APP_UI_RESTORE_COMPLETED,
  APP_UI_RESTORE_STARTED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import { describeGains } from '../presentation/visit-rewards.js'

const FIRST_DAY = 1

export const registerTimedEventsModule = defineModule(
  ({ emit, emitAll, state }) => {
    let timedEvents = []
    let timedEventsByTown = new Map()
    let definitions = {}
    let isRestoring = false

    function openMessage({ message, gains }) {
      emit(APP_UI_NOTICE_OPENED, {
        title: null,
        message,
        rewards: describeGains(gains, definitions)
      })
    }

    function happen({ event, timedEvent }, player, turnNumber) {
      const resources = resourceChangeOf(timedEvent, player, state.get())
      emit(APP_FACT_TIMED_EVENT_HAPPENED, { event, turnNumber, player, resources })
    }

    function happenInTown(townId, { event, timedEvent }, player, turnNumber) {
      const current = state.get()
      const resources = resourceChangeOf(timedEvent, player, current)
      const { buildings, creatures } = townChangeOf(timedEvent, townId, current, definitions)
      // The buildings first: a new dwelling's first week replaces what was for hire there.
      emitAll([
        ...buildings.map((buildingId) => ({
          type: APP_FACT_TOWN_BUILDING_BUILT,
          detail: { entityId: townId, buildingId, byEvent: true }
        })),
        {
          type: APP_FACT_TIMED_EVENT_HAPPENED,
          detail: { event, townId, turnNumber, player, resources, creatures }
        }
      ])
      const catalogue = townBuildingsCatalogue(definitions, townType(current, townId)).buildings
      return [
        { type: 'buildings', names: buildings.map((buildingId) => catalogue[buildingId].name) },
        { type: 'creatures', joined: creatures }
      ]
    }

    function startDayOf(player, day) {
      const messages = []
      const addMessage = ({ message, resources = {} }, townGains = []) =>
        messages.push({ message, gains: [{ type: 'resources', resources }, ...townGains] })

      for (const dayEvent of timedEventsOnDay(timedEvents, day, player)) {
        happen(dayEvent, player, day)
        addMessage(dayEvent.timedEvent)
      }
      for (const townId of townIdsOf(state.get(), player)) {
        const townEvents = timedEventsByTown.get(townId) ?? []
        for (const dayEvent of timedEventsOnDay(townEvents, day, player)) {
          addMessage(dayEvent.timedEvent, happenInTown(townId, dayEvent, player, day))
        }
      }
      return messages
    }

    function startDay(day) {
      if (isRestoring) {
        return
      }
      let shown = []
      // After the new week's window, before the victory these facts may bring.
      queueMicrotask(() => shown.forEach(openMessage))
      const viewer = viewingPlayer(state.get())
      for (const player of playerColors(state.get())) {
        const messages = startDayOf(player, day)
        if (player === viewer) {
          shown = messages
        }
      }
    }

    // No turn ends before the first day, and setup is asked for again on every reload.
    function startFirstDay() {
      const current = state.get()
      if (turnNumber(current) === FIRST_DAY && !haveTimedEventsHappened(current, FIRST_DAY)) {
        startDay(FIRST_DAY)
      }
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: ({ detail }) => {
            timedEvents = detail.scenario.timedEvents ?? []
            timedEventsByTown = new Map(
              detail.scenario.entities.filter(isTown).map((town) => [town.id, town.timedEvents])
            )
            definitions = detail.definitions ?? {}
          }
        },
        { type: APP_COMMAND_GAME_SETUP_REQUESTED, handler: startFirstDay },
        { type: APP_FACT_TURN_ENDED, handler: ({ detail }) => startDay(detail.turnNumber) },
        { type: APP_UI_RESTORE_STARTED, handler: () => (isRestoring = true) },
        { type: APP_UI_RESTORE_COMPLETED, handler: () => (isRestoring = false) }
      ]
    }
  },
  {
    id: 'timed-events',
    phase: 'domain',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_COMMAND_GAME_SETUP_REQUESTED,
      APP_FACT_TURN_ENDED,
      APP_UI_RESTORE_STARTED,
      APP_UI_RESTORE_COMPLETED
    ],
    produces: [APP_FACT_TOWN_BUILDING_BUILT, APP_FACT_TIMED_EVENT_HAPPENED, APP_UI_NOTICE_OPENED]
  }
)
