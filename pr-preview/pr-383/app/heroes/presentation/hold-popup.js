function pointerOf({ clientX, clientY, pointerType }) {
  return { clientX, clientY, pointerType }
}

// A held right button, or a finger held still, shows a popup until it is let go. `open` says
// whether there was anything to show under the pointer.
export function createHoldPopup({ window, longPressMs, open, close }) {
  let longPressTimer = null
  let ignoreNextClick = false

  function release() {
    clearTimeout(longPressTimer)
    longPressTimer = null
    close()
  }

  function onPointerDown(event) {
    ignoreNextClick = false
    const { target } = event
    const pointer = pointerOf(event)
    if (pointer.pointerType === 'touch') {
      clearTimeout(longPressTimer)
      longPressTimer = setTimeout(() => {
        ignoreNextClick = open(target, pointer) !== false
      }, longPressMs)
    } else if (event.button === 2) {
      open(target, pointer)
    }
  }

  // The browser still sends a click when the finger of a long press lifts.
  function onClickCaptured(event) {
    if (ignoreNextClick) {
      ignoreNextClick = false
      event.stopImmediatePropagation()
      event.preventDefault()
    }
  }

  return {
    release,
    subscriptionsOn(target) {
      return [
        { target, type: 'pointerdown', handler: onPointerDown },
        { target, type: 'click', handler: onClickCaptured, options: { capture: true } },
        { target, type: 'contextmenu', handler: (event) => event.preventDefault() }
      ]
    },
    windowSubscriptions: [
      { target: window, type: 'pointerup', handler: release },
      { target: window, type: 'pointercancel', handler: release }
    ]
  }
}
