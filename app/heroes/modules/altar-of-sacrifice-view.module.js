import {
  APP_UI_ADVENTURE_MAP_COVERED,
  APP_UI_ADVENTURE_MAP_UNCOVERED,
  APP_UI_NOTICE_OPENED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_ALTAR_CREATURES_SACRIFICE_REQUESTED,
  APP_COMMAND_ALTAR_SACRIFICE_REQUESTED,
  APP_COMMAND_MARKETPLACE_OPEN_REQUESTED,
  APP_FACT_HERO_SECONDARY_SKILL_LEARNED,
  APP_UI_ALTAR_UPDATED
} from '../events.js'
import { createAltarArtifacts } from '../presentation/altar-artifacts.js'
import { createAltarCreatures } from '../presentation/altar-creatures.js'
import { showCreatureWindowUnder } from '../presentation/creature-window.js'
import { createHoldPopup } from '../presentation/hold-popup.js'

const CANNOT_SACRIFICE = 'You cannot sacrifice that'

export const registerAltarOfSacrificeViewModule = defineModule(
  ({ emit, env, config }) => {
    const document = env.document
    const gameShell = document?.querySelector('.game-shell')
    let backdrop = null
    let popup = null
    let view = null
    const contents = {
      artifacts: createAltarArtifacts({
        document,
        onRefused: () => emit(APP_UI_NOTICE_OPENED, { title: null, message: CANNOT_SACRIFICE })
      }),
      creatures: createAltarCreatures({ document })
    }
    let shown = null
    let content = null
    const holdPopup = createHoldPopup({
      window: env.window,
      longPressMs: config?.longPressMs ?? 500,
      open: openPopup,
      close: closePopup
    })

    const part = (name) => backdrop.querySelector(`[data-altar="${name}"]`)

    function show(name) {
      shown = name
      content = contents[name]
      content.open(view)
      for (const element of backdrop.querySelectorAll('[data-altar-content]')) {
        element.hidden = element.dataset.altarContent !== name
      }
      const isEither = Boolean(view.artifacts && view.creatures)
      part('to-artifacts').hidden = !isEither || name === 'artifacts'
      part('to-creatures').hidden = !isEither || name === 'creatures'
      render()
    }

    function render() {
      const total = content.total()
      content.render(part)
      part('next-level').textContent = String(view.experienceToNextLevel)
      part('total').textContent = String(total)
      backdrop.querySelector('[data-altar-action="sacrifice"]').disabled = total === 0
    }

    const firstContent = () => (view.artifacts ? 'artifacts' : 'creatures')

    function open(detail) {
      if (!gameShell) {
        return
      }
      view = detail
      if (!backdrop) {
        backdrop = document
          .getElementById('altar-of-sacrifice-template')
          .content.firstElementChild.cloneNode(true)
        for (const { type, handler, options } of holdPopup.subscriptionsOn(backdrop)) {
          backdrop.addEventListener(type, handler, options)
        }
        gameShell.append(backdrop)
        backdrop.querySelector('.altar').focus()
        emit(APP_UI_ADVENTURE_MAP_COVERED, {})
      }
      show(view[shown] ? shown : firstContent())
    }

    function close() {
      holdPopup.release()
      backdrop.remove()
      backdrop = null
      view = null
      shown = null
      emit(APP_UI_ADVENTURE_MAP_UNCOVERED, {})
    }

    function sacrifice() {
      const { type, detail } = content.sacrificeRequest()
      emit(type, detail)
    }

    const windowActions = {
      sacrifice,
      done: close,
      'to-artifacts': () => show('artifacts'),
      'to-creatures': () => show('creatures')
    }

    function onClick(event) {
      if (!backdrop?.contains(event.target)) {
        return
      }
      event.stopPropagation()
      const action = event.target.closest('[data-altar-action]')?.dataset.altarAction
      if (windowActions[action]) {
        windowActions[action]()
        return
      }
      if (action) {
        content.actions[action]()
      } else {
        content.click(event.target)
      }
      render()
    }

    function onInput(event) {
      if (backdrop?.contains(event.target)) {
        content.slide(Number(event.target.value))
        render()
      }
    }

    function openPopup(target) {
      const found = content.popupAt(target)
      if (!found) {
        return false
      }
      closePopup()
      popup = found.popup
      showCreatureWindowUnder(gameShell, found.source, popup)
      return true
    }

    function closePopup() {
      popup?.remove()
      popup = null
    }

    return {
      subscriptions: [
        { type: APP_UI_ALTAR_UPDATED, handler: (event) => open(event.detail) },
        {
          // Learning raises what every sacrifice gives.
          type: APP_FACT_HERO_SECONDARY_SKILL_LEARNED,
          handler: () => {
            if (view) {
              emit(APP_COMMAND_MARKETPLACE_OPEN_REQUESTED, { entityId: view.entityId })
            }
          }
        }
      ],
      domSubscriptions: [
        { target: gameShell, type: 'click', handler: onClick },
        { target: gameShell, type: 'input', handler: onInput },
        ...holdPopup.windowSubscriptions
      ],
      dispose: () => {
        holdPopup.release()
        backdrop?.remove()
        backdrop = null
      }
    }
  },
  {
    id: 'altar-of-sacrifice-view',
    phase: 'view',
    consumes: [APP_UI_ALTAR_UPDATED, APP_FACT_HERO_SECONDARY_SKILL_LEARNED],
    produces: [
      APP_COMMAND_ALTAR_CREATURES_SACRIFICE_REQUESTED,
      APP_COMMAND_ALTAR_SACRIFICE_REQUESTED,
      APP_COMMAND_MARKETPLACE_OPEN_REQUESTED,
      APP_UI_ADVENTURE_MAP_COVERED,
      APP_UI_ADVENTURE_MAP_UNCOVERED,
      APP_UI_NOTICE_OPENED
    ]
  }
)
