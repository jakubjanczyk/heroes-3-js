import { isOtherPlayersTurn } from '../../game/state/queries.js'
import { APP_UI_REVEALED_PLACES_SHOWING, APP_UI_REVEALED_PLACES_SHOWN } from '../events.js'
import { defineModule } from './shared/module-runtime.js'

const BLOCKED_INPUTS = [
  'click',
  'dblclick',
  'auxclick',
  'contextmenu',
  'pointerdown',
  'mousedown',
  'keydown'
]

// While another player takes their turn, or the view shows revealed places, every click, press and key the player makes is stopped
// before any part of the screen hears it, unless a window is open over the map: one the other
// player's move opened for the player, such as the battle a computer hero started.
export const registerTurnInputLockModule = defineModule(
  ({ env, state, screen }) => {
    const gameShell = env.document?.querySelector('.game-shell')

    let isShowingPlaces = false

    function isMapWatchedOnly() {
      const current = state.get()
      if (screen.isWindowOpen() || !current) {
        return false
      }
      return isShowingPlaces || (isOtherPlayersTurn(current) && screen.isMapFree())
    }

    // A key pressed with nothing focused goes to the window, the document or its body.
    function isOnGameScreen(target) {
      if (!target?.nodeType || target === env.document || target === env.document?.body) {
        return true
      }
      return Boolean(gameShell?.contains(target))
    }

    function stopInput(event) {
      if (isMapWatchedOnly() && isOnGameScreen(event.target)) {
        event.preventDefault()
        event.stopImmediatePropagation()
      }
    }

    return {
      subscriptions: [
        { type: APP_UI_REVEALED_PLACES_SHOWING, handler: () => (isShowingPlaces = true) },
        { type: APP_UI_REVEALED_PLACES_SHOWN, handler: () => (isShowingPlaces = false) }
      ],
      domSubscriptions: env.window
        ? BLOCKED_INPUTS.map((type) => ({
            target: env.window,
            type,
            handler: stopInput,
            options: { capture: true }
          }))
        : []
    }
  },
  {
    id: 'turn-input-lock',
    phase: 'view',
    consumes: [APP_UI_REVEALED_PLACES_SHOWING, APP_UI_REVEALED_PLACES_SHOWN],
    produces: []
  }
)
