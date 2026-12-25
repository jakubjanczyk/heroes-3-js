import { haveTimedEventsHappened } from '../../../game/heroes/state/timed-events.js'
import { timedEventsOnDay } from '../../../game/heroes/timed-events.js'
import { turnNumber, viewingPlayer } from '../../../game/state/queries.js'
import {
  APP_COMMAND_GAME_SETUP_REQUESTED,
  APP_FACT_TIMED_EVENT_HAPPENED,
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
    let definitions = {}
    let isRestoring = false

    function openMessage({ message, resources = {} }) {
      emit(APP_UI_NOTICE_OPENED, {
        title: null,
        message,
        rewards: describeGains([{ type: 'resources', resources }], definitions)
      })
    }

    function startDay(day) {
      if (isRestoring) {
        return
      }
      const current = state.get()
      const happened = timedEventsOnDay(timedEvents, day, current)
      const shown = happened.filter(({ player }) => player === viewingPlayer(current))
      // After the new week's window, before the victory these facts may bring.
      queueMicrotask(() => {
        for (const { event } of shown) {
          openMessage(timedEvents[event])
        }
      })
      emitAll(happened.map((detail) => ({ type: APP_FACT_TIMED_EVENT_HAPPENED, detail })))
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
    produces: [APP_FACT_TIMED_EVENT_HAPPENED, APP_UI_NOTICE_OPENED]
  }
)
