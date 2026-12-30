import {
  APP_FACT_MOVE_FINISHED,
  APP_FACT_MOVE_STARTED,
  APP_FACT_WORLD_READY,
  APP_UI_ADVENTURE_MAP_COVERED,
  APP_UI_ADVENTURE_MAP_UNCOVERED,
  APP_UI_INTERACTION_MODAL_CLOSED,
  APP_UI_INTERACTION_MODAL_OPENED,
  APP_UI_NOTICE_OPENED,
  APP_UI_SYSTEM_OPTIONS_CLOSED,
  APP_UI_SYSTEM_OPTIONS_OPENED
} from './events.js'

export function createScreenState() {
  let openWindowCount = 0
  let isMapCovered = false
  let isSystemOptionsOpen = false
  let isHeroWalking = false

  function windowOpened() {
    openWindowCount += 1
  }

  const changes = {
    [APP_FACT_WORLD_READY]: () => {
      openWindowCount = 0
      isMapCovered = false
      isSystemOptionsOpen = false
      isHeroWalking = false
    },
    [APP_FACT_MOVE_STARTED]: () => {
      isHeroWalking = true
    },
    [APP_FACT_MOVE_FINISHED]: () => {
      isHeroWalking = false
    },
    [APP_UI_INTERACTION_MODAL_OPENED]: windowOpened,
    [APP_UI_NOTICE_OPENED]: windowOpened,
    [APP_UI_INTERACTION_MODAL_CLOSED]: () => {
      openWindowCount = Math.max(0, openWindowCount - 1)
    },
    [APP_UI_ADVENTURE_MAP_COVERED]: () => {
      isMapCovered = true
    },
    [APP_UI_ADVENTURE_MAP_UNCOVERED]: () => {
      isMapCovered = false
    },
    [APP_UI_SYSTEM_OPTIONS_OPENED]: () => {
      isSystemOptionsOpen = true
    },
    [APP_UI_SYSTEM_OPTIONS_CLOSED]: () => {
      isSystemOptionsOpen = false
    }
  }

  const isWindowOpen = () => openWindowCount > 0
  const isMapFree = () => !isWindowOpen() && !isMapCovered && !isSystemOptionsOpen

  return {
    apply({ type }) {
      changes[type]?.()
    },
    isWindowOpen,
    isMapCovered: () => isMapCovered,
    isMapFree,
    isHeroWalking: () => isHeroWalking,
    canActOnMap: () => isMapFree() && !isHeroWalking
  }
}
