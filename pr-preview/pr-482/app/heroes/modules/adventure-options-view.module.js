import { selectedHeroIdOf, viewingPlayer } from '../../../game/state/queries.js'
import {
  APP_FACT_HERO_SELECTED,
  APP_FACT_WORLD_READY,
  APP_UI_ADVENTURE_MAP_COVERED,
  APP_UI_ADVENTURE_MAP_UNCOVERED,
  APP_UI_HERO_SELECTED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_HERO_DIG_REQUESTED,
  APP_COMMAND_PUZZLE_MAP_OPEN_REQUESTED,
  APP_COMMAND_SCENARIO_INFO_OPEN_REQUESTED,
  APP_UI_TOWN_SELECTED
} from '../events.js'

export const registerAdventureOptionsViewModule = defineModule(
  ({ emit, env, state }) => {
    const document = env.document
    const gameShell = document?.querySelector('.game-shell')
    const button = document?.getElementById('adventure-options-button')
    let backdrop = null
    let isTownSelected = false

    const isHeroSelected = () =>
      !isTownSelected && Boolean(selectedHeroIdOf(state.get(), viewingPlayer(state.get())))

    function open() {
      if (!gameShell || backdrop) {
        return
      }
      backdrop = document
        .getElementById('adventure-options-template')
        .content.firstElementChild.cloneNode(true)
      backdrop.querySelector('[data-adventure-options-action="dig"]').disabled = !isHeroSelected()
      gameShell.append(backdrop)
      backdrop.querySelector('.adventure-options').focus()
      emit(APP_UI_ADVENTURE_MAP_COVERED, {})
    }

    function close() {
      if (!backdrop) {
        return
      }
      backdrop.remove()
      backdrop = null
      emit(APP_UI_ADVENTURE_MAP_UNCOVERED, {})
    }

    function onClick(event) {
      if (!backdrop?.contains(event.target)) {
        return
      }
      event.stopPropagation()
      const action = event.target.closest('[data-adventure-options-action]')?.dataset
        .adventureOptionsAction
      if (action === 'okay') {
        close()
      } else if (action === 'scenario-info') {
        emit(APP_COMMAND_SCENARIO_INFO_OPEN_REQUESTED, {})
      } else if (action === 'puzzle') {
        emit(APP_COMMAND_PUZZLE_MAP_OPEN_REQUESTED, {})
      } else if (action === 'dig') {
        close()
        emit(APP_COMMAND_HERO_DIG_REQUESTED, {})
      }
    }

    return {
      subscriptions: [
        { type: APP_FACT_WORLD_READY, handler: () => (isTownSelected = false) },
        { type: APP_UI_TOWN_SELECTED, handler: () => (isTownSelected = true) },
        { type: APP_UI_HERO_SELECTED, handler: () => (isTownSelected = false) },
        { type: APP_FACT_HERO_SELECTED, handler: () => (isTownSelected = false) }
      ],
      domSubscriptions: [
        {
          target: button,
          type: 'click',
          handler: (event) => {
            event.stopPropagation()
            open()
          }
        },
        { target: gameShell, type: 'click', handler: onClick }
      ],
      dispose: () => {
        backdrop?.remove()
        backdrop = null
      }
    }
  },
  {
    id: 'adventure-options-view',
    phase: 'view',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_UI_TOWN_SELECTED,
      APP_UI_HERO_SELECTED,
      APP_FACT_HERO_SELECTED
    ],
    produces: [
      APP_UI_ADVENTURE_MAP_COVERED,
      APP_UI_ADVENTURE_MAP_UNCOVERED,
      APP_COMMAND_SCENARIO_INFO_OPEN_REQUESTED,
      APP_COMMAND_PUZZLE_MAP_OPEN_REQUESTED,
      APP_COMMAND_HERO_DIG_REQUESTED
    ]
  }
)
