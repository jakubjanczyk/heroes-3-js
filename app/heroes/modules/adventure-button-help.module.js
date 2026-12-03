import { defineModule } from '../../modules/shared/module-runtime.js'
import { ADVENTURE_BUTTON_HELP } from '../presentation/adventure-button-help.js'
import { openHelpPopup } from '../presentation/help-popup.js'

const DEFAULT_LONG_PRESS_MS = 500

// Pointer events, not mouse events: the browser still sends them to a greyed-out button.
export const registerAdventureButtonHelpModule = defineModule(
  ({ config, env }) => {
    const document = env.document
    const buttons = document?.querySelector('.adventure-buttons')
    const statusBar = document?.getElementById('status-bar')
    const longPressMs = config?.longPressMs ?? DEFAULT_LONG_PRESS_MS

    let popup = null
    let longPressTimer = null
    let ignoreNextClick = false

    function helpOf(target) {
      const button = target?.closest?.('.adventure-button')
      return button ? { button, help: ADVENTURE_BUTTON_HELP[button.id] } : null
    }

    function showStatus(text) {
      if (statusBar) {
        statusBar.textContent = text
      }
    }

    function onPointerOver(event) {
      const hovered = helpOf(event.target)
      if (hovered?.help && event.pointerType !== 'touch') {
        showStatus(hovered.button.disabled ? '' : hovered.help.title)
      }
    }

    function onPointerOut(event) {
      const left = helpOf(event.target)
      if (left && !left.button.contains(event.relatedTarget)) {
        showStatus('')
      }
    }

    function openHelp(help) {
      closeHelp()
      popup = openHelpPopup(
        document,
        document.querySelector('.game-shell'),
        document.querySelector('.viewport'),
        help
      )
    }

    function closeHelp() {
      clearTimeout(longPressTimer)
      longPressTimer = null
      popup?.remove()
      popup = null
    }

    function onPointerDown(event) {
      ignoreNextClick = false
      const pressed = helpOf(event.target)
      if (!pressed?.help) {
        return
      }
      if (event.pointerType === 'touch') {
        clearTimeout(longPressTimer)
        longPressTimer = setTimeout(() => {
          ignoreNextClick = true
          openHelp(pressed.help)
        }, longPressMs)
      } else if (event.button === 2) {
        openHelp(pressed.help)
      }
    }

    // The browser still sends a click when the finger of a long press lifts.
    function onClickCaptured(event) {
      if (ignoreNextClick) {
        ignoreNextClick = false
        event.stopPropagation()
        event.preventDefault()
      }
    }

    return {
      domSubscriptions: [
        { target: buttons, type: 'pointerover', handler: onPointerOver },
        { target: buttons, type: 'pointerout', handler: onPointerOut },
        { target: buttons, type: 'pointerdown', handler: onPointerDown },
        { target: buttons, type: 'click', handler: onClickCaptured, options: { capture: true } },
        { target: buttons, type: 'contextmenu', handler: (event) => event.preventDefault() },
        { target: env.window, type: 'pointerup', handler: closeHelp },
        { target: env.window, type: 'pointercancel', handler: closeHelp }
      ]
    }
  },
  { id: 'adventure-button-help', phase: 'view', consumes: [], produces: [] }
)
