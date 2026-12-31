import { GAME_END_MESSAGES, playerName } from '../../../game/heroes/game-end.js'
import { viewingPlayer } from '../../../game/state/queries.js'
import {
  APP_COMMAND_RESET_SESSION_REQUESTED,
  APP_FACT_WORLD_READY,
  APP_UI_ADVENTURE_MAP_COVERED,
  APP_UI_ADVENTURE_MAP_UNCOVERED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import { APP_UI_GAME_ENDED, APP_UI_SAVED_GAMES_OPENED } from '../events.js'

const TITLES = { victory: 'Victorious', defeat: 'Defeated' }

const SCORE_LABELS = [
  ['Total Time', 'days'],
  ['Base Score', 'baseScore'],
  ['Difficulty Level', 'difficulty'],
  ['Final Score', 'finalScore'],
  ['Your Rank', 'rank']
]

function showScore(list, score) {
  if (!score) {
    list.remove()
    return
  }
  for (const [label, key] of SCORE_LABELS) {
    const row = list.ownerDocument.createElement('div')
    const term = list.ownerDocument.createElement('dt')
    const value = list.ownerDocument.createElement('dd')
    term.textContent = label
    value.textContent = String(score[key] ?? '')
    row.append(term, value)
    list.append(row)
  }
}

const BLOCKED_INPUTS = [
  'click',
  'dblclick',
  'auxclick',
  'contextmenu',
  'pointerdown',
  'mousedown',
  'keydown'
]

// Once the game has ended only the window it ended with answers: every click, press and key
// anywhere else is stopped before any part of the screen hears it.
export const registerGameEndViewModule = defineModule(
  ({ emit, env, state }) => {
    const document = env.document
    const gameShell = document?.querySelector('.game-shell')
    let endWindow = null
    let isLoadOpen = false

    function openLoadGame() {
      isLoadOpen = true
      emit(APP_UI_SAVED_GAMES_OPENED, { mode: 'load' })
    }

    function showEnd({ result, message, score }) {
      endWindow?.remove()
      isLoadOpen = false
      const template = document?.getElementById('game-end-template')
      if (!gameShell || !template) {
        return
      }

      endWindow = template.content.firstElementChild.cloneNode(true)
      const player = viewingPlayer(state.get())
      const section = endWindow.querySelector('.game-end')
      section.dataset.result = result
      endWindow.querySelector('.window-title').textContent = TITLES[result]
      endWindow.querySelector('.game-end__text').textContent = message ?? GAME_END_MESSAGES[result]
      showScore(endWindow.querySelector('.game-end__score'), score)
      const flag = endWindow.querySelector('.game-end__flag')
      flag.setAttribute('aria-label', `${playerName(player)} player flag`)
      flag.style.setProperty('--flag-colour', `var(--player-${player})`)
      const load = endWindow.querySelector('.game-end__load')
      if (result === 'defeat') {
        load.addEventListener('click', openLoadGame)
      } else {
        load.remove()
      }
      const restart = endWindow.querySelector('.game-end__restart')
      restart.addEventListener('click', () => emit(APP_COMMAND_RESET_SESSION_REQUESTED, {}))
      gameShell.append(endWindow)
      emit(APP_UI_ADVENTURE_MAP_COVERED, {})
      restart.focus?.()
    }

    function stopInput(event) {
      if (endWindow && !isLoadOpen && !endWindow.contains(event.target)) {
        event.preventDefault()
        event.stopImmediatePropagation()
      }
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: () => {
            endWindow?.remove()
            endWindow = null
            isLoadOpen = false
          }
        },
        { type: APP_UI_GAME_ENDED, handler: (event) => showEnd(event.detail) },
        {
          type: APP_UI_ADVENTURE_MAP_UNCOVERED,
          handler: () => {
            if (endWindow && isLoadOpen) {
              isLoadOpen = false
              emit(APP_UI_ADVENTURE_MAP_COVERED, {})
              endWindow.querySelector('.game-end__restart')?.focus?.()
            }
          }
        }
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
    id: 'game-end-view',
    phase: 'view',
    consumes: [APP_FACT_WORLD_READY, APP_UI_GAME_ENDED, APP_UI_ADVENTURE_MAP_UNCOVERED],
    produces: [
      APP_COMMAND_RESET_SESSION_REQUESTED,
      APP_UI_ADVENTURE_MAP_COVERED,
      APP_UI_SAVED_GAMES_OPENED
    ]
  }
)
