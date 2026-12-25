import { playerQuests } from '../../../game/heroes/visitable-objects/quests.js'
import {
  APP_FACT_MAP_OBJECT_VISITED,
  APP_FACT_QUEST_COMPLETED,
  APP_FACT_TURN_ENDED,
  APP_FACT_WORLD_READY,
  APP_UI_ADVENTURE_MAP_COVERED,
  APP_UI_ADVENTURE_MAP_UNCOVERED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import { renderCaption, renderPicture } from '../../ui/captioned-picture.js'
import { describeGains } from '../presentation/visit-rewards.js'

const ROWS_SHOWN = 5

export const registerQuestLogViewModule = defineModule(
  ({ emit, env, state }) => {
    const document = env.document
    const gameShell = document?.querySelector('.game-shell')
    const button = document?.getElementById('quest-log-button')
    let definitions = {}
    let entities = []
    let backdrop = null

    const quests = () => playerQuests(state.get(), entities, definitions)

    function renderButton() {
      if (button) {
        button.disabled = quests().length === 0
      }
    }

    function renderWanted(picture, isToBeat) {
      const item = document.createElement('span')
      item.className = 'quest-log__wanted'
      item.setAttribute('role', 'img')
      item.setAttribute('aria-label', picture.label)
      item.dataset.status = picture.label
      const icon = renderPicture(document, picture)
      if (isToBeat) {
        item.setAttribute('aria-description', 'To be beaten')
        icon.classList.add('quest-log__picture--to-beat')
      }
      item.append(icon, ...renderCaption(document, { caption: [picture.label] }))
      return item
    }

    function renderQuest({ name, wanted, isToBeat }) {
      const row = document.createElement('tr')
      const giver = document.createElement('th')
      giver.scope = 'row'
      giver.dataset.status = name
      const box = document.createElement('span')
      box.className = 'quest-log__giver'
      box.textContent = name
      giver.append(box)
      const pictures = document.createElement('td')
      pictures.append(
        ...describeGains(wanted, definitions).map((picture) => renderWanted(picture, isToBeat))
      )
      row.append(giver, pictures)
      return row
    }

    function renderEmptyRow() {
      const row = document.createElement('tr')
      row.setAttribute('aria-hidden', 'true')
      row.append(document.createElement('td'), document.createElement('td'))
      return row
    }

    function open() {
      if (!gameShell || backdrop) {
        return
      }
      // Sent before there is a log, which closes on hearing it from another screen.
      emit(APP_UI_ADVENTURE_MAP_COVERED, {})
      backdrop = document
        .getElementById('quest-log-template')
        .content.firstElementChild.cloneNode(true)
      const rows = quests().map(renderQuest)
      const emptyRows = Array.from(
        { length: Math.max(0, ROWS_SHOWN - rows.length) },
        renderEmptyRow
      )
      backdrop.querySelector('tbody').append(...rows, ...emptyRows)
      gameShell.append(backdrop)
      backdrop.querySelector('.quest-log').focus()
    }

    function removeLog() {
      backdrop?.remove()
      backdrop = null
    }

    function close() {
      removeLog()
      emit(APP_UI_ADVENTURE_MAP_UNCOVERED, {})
    }

    function onClick(event) {
      if (!backdrop?.contains(event.target)) {
        return
      }
      event.stopPropagation()
      if (event.target.closest('[data-quest-log-action="close"]')) {
        close()
      }
    }

    function onMouseOver(event) {
      if (backdrop?.contains(event.target)) {
        backdrop.querySelector('.quest-log__status').textContent =
          event.target.closest('[data-status]')?.dataset.status ?? ''
      }
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            definitions = event.detail.definitions
            entities = event.detail.scenario.entities
            renderButton()
          }
        },
        { type: APP_FACT_MAP_OBJECT_VISITED, handler: renderButton },
        { type: APP_FACT_QUEST_COMPLETED, handler: renderButton },
        { type: APP_FACT_TURN_ENDED, handler: renderButton },
        { type: APP_UI_ADVENTURE_MAP_COVERED, handler: removeLog }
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
        { target: gameShell, type: 'click', handler: onClick },
        { target: gameShell, type: 'mouseover', handler: onMouseOver }
      ],
      dispose: removeLog
    }
  },
  {
    id: 'quest-log-view',
    phase: 'view',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_FACT_MAP_OBJECT_VISITED,
      APP_FACT_QUEST_COMPLETED,
      APP_FACT_TURN_ENDED,
      APP_UI_ADVENTURE_MAP_COVERED
    ],
    produces: [APP_UI_ADVENTURE_MAP_COVERED, APP_UI_ADVENTURE_MAP_UNCOVERED]
  }
)
