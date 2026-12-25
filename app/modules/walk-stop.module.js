import { heroOwner, viewingPlayer } from '../../game/state/queries.js'
import {
  APP_COMMAND_MOVE_STOP_REQUESTED,
  APP_FACT_MOVE_FINISHED,
  APP_FACT_MOVE_STARTED
} from '../events.js'
import { defineModule } from './shared/module-runtime.js'

export const registerWalkStopModule = defineModule(
  ({ emit, env, state }) => {
    const viewport = env.document?.querySelector('.viewport')
    let isPlayersHeroWalking = false

    function requestStop() {
      if (isPlayersHeroWalking) {
        isPlayersHeroWalking = false
        emit(APP_COMMAND_MOVE_STOP_REQUESTED, {})
      }
    }

    // The key that starts a walk keeps repeating while held, so only a new press stops the walk.
    function stopWalkOnly(event) {
      if (isPlayersHeroWalking && !event.repeat) {
        event.stopImmediatePropagation()
        requestStop()
      }
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_MOVE_STARTED,
          handler: (event) => {
            const current = state.get()
            isPlayersHeroWalking =
              heroOwner(current, event.detail.heroId) === viewingPlayer(current)
          }
        },
        {
          type: APP_FACT_MOVE_FINISHED,
          handler: () => {
            isPlayersHeroWalking = false
          }
        }
      ],
      domSubscriptions: [
        ...(viewport ? [{ target: viewport, type: 'click', handler: requestStop }] : []),
        ...(env.document
          ? [
              {
                target: env.document,
                type: 'keydown',
                handler: stopWalkOnly,
                options: { capture: true }
              }
            ]
          : [])
      ]
    }
  },
  {
    id: 'walk-stop',
    phase: 'view',
    consumes: [APP_FACT_MOVE_STARTED, APP_FACT_MOVE_FINISHED],
    produces: [APP_COMMAND_MOVE_STOP_REQUESTED]
  }
)
