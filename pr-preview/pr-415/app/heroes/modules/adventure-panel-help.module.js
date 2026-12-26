import { APP_UI_OBJECT_INFO_DISMISSED, APP_UI_OBJECT_INFO_REQUESTED } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  ADVENTURE_BUTTON_HELP,
  DATE_HELP,
  RESOURCE_HELP
} from '../presentation/adventure-panel-help.js'
import { openHelpPopup } from '../presentation/help-popup.js'
import { createHoldPopup } from '../presentation/hold-popup.js'

const DEFAULT_LONG_PRESS_MS = 500

function buttonItem(button) {
  const help = ADVENTURE_BUTTON_HELP[button.id]
  return help && { element: button, status: button.disabled ? '' : help.title, help }
}

function listedObjectItem(element) {
  return {
    element,
    status: element.getAttribute('aria-label'),
    entityId: element.dataset.entityId
  }
}

function resourceItem(element) {
  return {
    element,
    status: element.dataset.name,
    help: { text: RESOURCE_HELP[element.dataset.resource] }
  }
}

const ITEMS = [
  { selector: '.adventure-button', describe: buttonItem },
  { selector: '.hero-list__portrait, .town-list__town', describe: listedObjectItem },
  { selector: '.resource-bar__item', describe: resourceItem },
  {
    selector: '#calendar-status',
    describe: (element) => ({ element, status: DATE_HELP.title, help: DATE_HELP })
  }
]

function itemAt(target) {
  for (const { selector, describe } of ITEMS) {
    const element = target?.closest?.(selector)
    if (element) {
      return describe(element)
    }
  }
  return null
}

// Pointer events, not mouse events: the browser still sends them to a greyed-out button.
export const registerAdventurePanelHelpModule = defineModule(
  ({ config, emit, env }) => {
    const document = env.document
    const panelParts = [
      document?.querySelector('.adventure-lists'),
      document?.querySelector('.resource-bar')
    ]
    const statusBar = document?.getElementById('status-bar')

    let popup = null
    let isObjectInfoShown = false

    function showStatus(text) {
      if (statusBar) {
        statusBar.textContent = text
      }
    }

    function onPointerOver(event) {
      const hovered = itemAt(event.target)
      if (hovered && event.pointerType !== 'touch') {
        showStatus(hovered.status ?? '')
      }
    }

    function onPointerOut(event) {
      const left = itemAt(event.target)
      if (left && !left.element.contains(event.relatedTarget)) {
        showStatus('')
      }
    }

    function open(target, pointer) {
      close()
      const item = itemAt(target)
      if (item?.entityId) {
        isObjectInfoShown = true
        emit(APP_UI_OBJECT_INFO_REQUESTED, { entityId: item.entityId, pointer })
        return true
      }
      if (!item?.help) {
        return false
      }
      popup = openHelpPopup(
        document,
        document.querySelector('.game-shell'),
        document.querySelector('.viewport'),
        item.help
      )
      return true
    }

    function close() {
      popup?.remove()
      popup = null
      if (isObjectInfoShown) {
        isObjectInfoShown = false
        emit(APP_UI_OBJECT_INFO_DISMISSED, {})
      }
    }

    const holdPopup = createHoldPopup({
      window: env.window,
      longPressMs: config?.longPressMs ?? DEFAULT_LONG_PRESS_MS,
      open,
      close
    })

    return {
      domSubscriptions: [
        ...panelParts.flatMap((part) => [
          { target: part, type: 'pointerover', handler: onPointerOver },
          { target: part, type: 'pointerout', handler: onPointerOut },
          ...holdPopup.subscriptionsOn(part)
        ]),
        ...holdPopup.windowSubscriptions
      ],
      dispose: holdPopup.release
    }
  },
  {
    id: 'adventure-panel-help',
    phase: 'view',
    consumes: [],
    produces: [APP_UI_OBJECT_INFO_REQUESTED, APP_UI_OBJECT_INFO_DISMISSED]
  }
)
