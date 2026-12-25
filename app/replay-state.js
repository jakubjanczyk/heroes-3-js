import { APP_UI_RESTORE_COMPLETED, APP_UI_RESTORE_STARTED } from './events.js'

export function createReplayState() {
  let isReplaying = false

  return {
    apply({ type }) {
      if (type === APP_UI_RESTORE_STARTED) {
        isReplaying = true
      } else if (type === APP_UI_RESTORE_COMPLETED) {
        isReplaying = false
      }
    },
    isReplaying: () => isReplaying
  }
}
