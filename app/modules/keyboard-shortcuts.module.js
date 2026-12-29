import {
  APP_COMMAND_OBJECT_REVISIT_REQUESTED,
  APP_FACT_HERO_SELECTED,
  APP_FACT_WORLD_READY,
  APP_UI_CENTER_ON_SELECTION_REQUESTED,
  APP_UI_HERO_SELECTED,
  APP_UI_MAP_AIMING_ENDED,
  APP_UI_MAP_AIMING_STARTED
} from '../events.js'
import { defineModule } from './shared/module-runtime.js'

const OPEN_DIALOGS = '[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"]'
const MESSAGE_ON_TOP = 'dialog[open]'
const ADVENTURE_PANEL = '.adventure-panel'

const deselectingEvents = (config) => config?.content?.heroDeselectedOn ?? []

const mapRequestsByKey = (config) => ({
  ...config?.content?.mapRequestsByKey,
  Enter: { type: APP_UI_CENTER_ON_SELECTION_REQUESTED }
})

const heroRequestsByKey = (config) => ({
  ...config?.content?.heroRequestsByKey,
  Space: { type: APP_COMMAND_OBJECT_REVISIT_REQUESTED }
})

const requestTypes = (requestsByKey) => [
  ...new Set(Object.values(requestsByKey).map(({ type }) => type))
]

function keyName(key) {
  if (key === ' ') {
    return 'Space'
  }

  return key.length === 1 ? key.toUpperCase() : key
}

// Space and Enter already press a focused button.
const pressesFocusedButton = (event) =>
  (event.key === ' ' || event.key === 'Enter') &&
  Boolean(event.target?.closest?.('button, [role="button"], input, select, textarea, a[href]'))

// A key presses the enabled button listing it in `aria-keyshortcuts` on the top screen: an open
// message, else the last open dialog, else the adventure panel. So a shortcut works exactly when a
// click would. The map's own keys, which no button lists: Space visits again
// what the selected hero stands on, Enter centres on the selection, and the content adds its own,
// some only for a selected hero.
export const registerKeyboardShortcutsModule = defineModule(
  ({ emit, env, config }) => {
    const document = env.document
    const gameShell = document?.querySelector('.game-shell')
    const adventurePanel = gameShell?.querySelector(ADVENTURE_PANEL)
    const mapRequests = mapRequestsByKey(config)
    const heroRequests = heroRequestsByKey(config)
    let isHeroDeselected = false
    let isAiming = false

    function findTopScreen() {
      const messages = gameShell.querySelectorAll(MESSAGE_ON_TOP)
      const dialogs = messages.length > 0 ? messages : gameShell.querySelectorAll(OPEN_DIALOGS)
      return dialogs.length > 0 ? dialogs[dialogs.length - 1] : adventurePanel
    }

    function findButtonFor(key) {
      const buttons = findTopScreen()?.querySelectorAll('button[aria-keyshortcuts]') ?? []
      return [...buttons].find((button) =>
        button.getAttribute('aria-keyshortcuts').split(' ').includes(key)
      )
    }

    function findMapRequestFor(key) {
      if (findTopScreen() !== adventurePanel || isAiming) {
        return null
      }
      const heroRequest = isHeroDeselected ? null : heroRequests[key]
      return heroRequest ?? mapRequests[key] ?? null
    }

    function pressButtonFor(event) {
      const button = findButtonFor(keyName(event.key))
      if (button && !button.disabled) {
        event.preventDefault()
        button.click()
      }
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: () => {
            isHeroDeselected = false
            isAiming = false
          }
        },
        ...deselectingEvents(config).map((type) => ({
          type,
          handler: () => (isHeroDeselected = true)
        })),
        { type: APP_UI_HERO_SELECTED, handler: () => (isHeroDeselected = false) },
        { type: APP_FACT_HERO_SELECTED, handler: () => (isHeroDeselected = false) },
        { type: APP_UI_MAP_AIMING_STARTED, handler: () => (isAiming = true) },
        { type: APP_UI_MAP_AIMING_ENDED, handler: () => (isAiming = false) }
      ],
      domSubscriptions: [
        // A clicked button would take the focus, and Space would press it again.
        ...(adventurePanel
          ? [
              {
                target: adventurePanel,
                type: 'mousedown',
                handler: (event) => {
                  if (event.target.closest('button')) {
                    event.preventDefault()
                    document.activeElement?.blur()
                  }
                }
              }
            ]
          : []),
        {
          target: document,
          type: 'keydown',
          handler: (event) => {
            if (
              !gameShell ||
              event.repeat ||
              event.ctrlKey ||
              event.altKey ||
              event.metaKey ||
              pressesFocusedButton(event)
            ) {
              return
            }

            const mapRequest = findMapRequestFor(keyName(event.key))
            if (mapRequest) {
              event.preventDefault()
              emit(mapRequest.type, mapRequest.detail ?? {})
              return
            }

            pressButtonFor(event)
          }
        }
      ]
    }
  },
  {
    id: 'keyboard-shortcuts',
    phase: 'view',
    consumes: (config) => [
      APP_FACT_WORLD_READY,
      ...deselectingEvents(config),
      APP_UI_HERO_SELECTED,
      APP_FACT_HERO_SELECTED,
      APP_UI_MAP_AIMING_STARTED,
      APP_UI_MAP_AIMING_ENDED
    ],
    produces: (config) => [
      ...requestTypes(heroRequestsByKey(config)),
      ...requestTypes(mapRequestsByKey(config))
    ]
  }
)
