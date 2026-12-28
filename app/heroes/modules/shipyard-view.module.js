import { APP_FACT_ENTITIES_ADDED } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_SHIPYARD_BUILD_REQUESTED,
  APP_COMMAND_SHIPYARD_OPEN_REQUESTED,
  APP_FACT_TOWN_LEFT,
  APP_UI_SHIPYARD_UPDATED,
  APP_UI_TOWN_UPDATED
} from '../events.js'

export const registerShipyardViewModule = defineModule(
  ({ emit, env }) => {
    const document = env.document
    const gameShell = document?.querySelector('.game-shell')
    let shipyardWindow = null
    let townId = null

    function renderCost({ resource, amount, isShort }) {
      const item = document.createElement('li')
      item.textContent = `${amount} ${resource}`
      item.classList.toggle('building-window__cost-item--short', isShort)
      return item
    }

    function open({ cost, canBuild }) {
      const townScreen = gameShell?.querySelector('.town-screen')
      if (shipyardWindow || !townScreen) {
        return
      }
      const template = document.getElementById('shipyard-template')
      shipyardWindow = template.content.firstElementChild.cloneNode(true)
      shipyardWindow.querySelector('.shipyard__cost').replaceChildren(...cost.map(renderCost))
      shipyardWindow.querySelector('[data-shipyard-action="build"]').disabled = !canBuild
      townScreen.append(shipyardWindow)
      shipyardWindow.querySelector('.shipyard').focus()
    }

    function close() {
      shipyardWindow?.remove()
      shipyardWindow = null
    }

    function onClick({ target }) {
      const action = target.closest('[data-shipyard-action]')?.dataset.shipyardAction
      if (action === 'build') {
        emit(APP_COMMAND_SHIPYARD_BUILD_REQUESTED, { entityId: townId })
      } else if (action === 'cancel') {
        close()
      } else if (townId && target.closest('[data-town-action="shipyard"]')) {
        emit(APP_COMMAND_SHIPYARD_OPEN_REQUESTED, { entityId: townId })
      }
    }

    return {
      subscriptions: [
        {
          type: APP_UI_TOWN_UPDATED,
          handler: (event) => {
            townId = event.detail.entityId
          }
        },
        { type: APP_UI_SHIPYARD_UPDATED, handler: (event) => open(event.detail) },
        { type: APP_FACT_ENTITIES_ADDED, handler: close },
        {
          type: APP_FACT_TOWN_LEFT,
          handler: () => {
            close()
            townId = null
          }
        }
      ],
      domSubscriptions: [{ target: gameShell, type: 'click', handler: onClick }],
      dispose: close
    }
  },
  {
    id: 'shipyard-view',
    phase: 'view',
    consumes: [
      APP_UI_TOWN_UPDATED,
      APP_UI_SHIPYARD_UPDATED,
      APP_FACT_ENTITIES_ADDED,
      APP_FACT_TOWN_LEFT
    ],
    produces: [APP_COMMAND_SHIPYARD_OPEN_REQUESTED, APP_COMMAND_SHIPYARD_BUILD_REQUESTED]
  }
)
