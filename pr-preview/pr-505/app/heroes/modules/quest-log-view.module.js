import { exploredTileToBeat } from '../../../game/heroes/visitable-objects/quest-places.js'
import { playerQuests } from '../../../game/heroes/visitable-objects/quests.js'
import {
  APP_COMMAND_CAMERA_CENTER_ON_TILE,
  APP_FACT_TURN_ENDED,
  APP_FACT_WORLD_READY,
  APP_UI_ADVENTURE_MAP_COVERED,
  APP_UI_ADVENTURE_MAP_UNCOVERED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import { renderCaption, renderPicture } from '../../ui/captioned-picture.js'
import { ensureStyle } from '../../ui/lazy-style.js'
import {
  APP_FACT_MAP_OBJECT_VISITED,
  APP_FACT_QUEST_COMPLETED,
  APP_UI_QUEST_LOG_OPEN_REQUESTED,
  APP_UI_QUEST_LOG_PLACE_PICKED
} from '../events.js'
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
    let coversMap = false
    let canShowPlaces = false

    const quests = () => playerQuests(state.get(), entities, definitions)

    function renderButton() {
      if (button) {
        button.disabled = quests().length === 0
      }
    }

    function renderPlace(content, name, tile) {
      if (!tile || !canShowPlaces) {
        content.dataset.status = name
        return content
      }
      const place = document.createElement('button')
      place.type = 'button'
      place.className = 'quest-log__place'
      place.dataset.tileX = tile.x
      place.dataset.tileY = tile.y
      place.dataset.status = `${name}. Click to show on the map.`
      place.append(content)
      return place
    }

    function renderWanted(picture, isToBeat, tile) {
      const item = document.createElement('span')
      item.className = 'quest-log__wanted'
      item.setAttribute('role', 'img')
      item.setAttribute('aria-label', picture.label)
      const icon = renderPicture(document, picture)
      if (isToBeat) {
        item.setAttribute('aria-description', 'To be beaten')
        icon.classList.add('quest-log__picture--to-beat')
      }
      item.append(icon, ...renderCaption(document, { caption: [picture.label] }))
      return renderPlace(item, picture.label, tile)
    }

    function renderQuest({ entity, name, wanted, isToBeat }) {
      const row = document.createElement('tr')
      const giver = document.createElement('th')
      giver.scope = 'row'
      giver.dataset.status = name
      const box = document.createElement('span')
      box.className = 'quest-log__giver'
      box.textContent = name
      giver.append(renderPlace(box, name, entity.tile))
      const tileToBeat = exploredTileToBeat(state.get(), entities, entity.quest)
      const pictures = document.createElement('td')
      pictures.append(
        ...describeGains(wanted, definitions).map((picture) =>
          renderWanted(picture, isToBeat, tileToBeat)
        )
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

    function open({ overMap, showsPlaces }) {
      if (!gameShell || backdrop) {
        return
      }
      ensureStyle(document, './game/ui/quest-log.css')
      if (overMap) {
        // Sent before there is a log, which closes on hearing it from another screen.
        emit(APP_UI_ADVENTURE_MAP_COVERED, {})
      }
      coversMap = overMap
      canShowPlaces = showsPlaces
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
      if (coversMap) {
        emit(APP_UI_ADVENTURE_MAP_UNCOVERED, {})
      }
    }

    function showPlace({ tileX, tileY }) {
      close()
      emit(APP_UI_QUEST_LOG_PLACE_PICKED, {})
      emit(APP_COMMAND_CAMERA_CENTER_ON_TILE, { tile: { x: Number(tileX), y: Number(tileY) } })
    }

    function onClick(event) {
      if (!backdrop?.contains(event.target)) {
        return
      }
      event.stopPropagation()
      if (event.target.closest('[data-quest-log-action="close"]')) {
        close()
        return
      }
      const place = event.target.closest('.quest-log__place')
      if (place) {
        showPlace(place.dataset)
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
        { type: APP_UI_ADVENTURE_MAP_COVERED, handler: removeLog },
        {
          type: APP_UI_QUEST_LOG_OPEN_REQUESTED,
          handler: ({ detail: { showsPlaces } }) => open({ overMap: false, showsPlaces })
        }
      ],
      domSubscriptions: [
        {
          target: button,
          type: 'click',
          handler: (event) => {
            event.stopPropagation()
            open({ overMap: true, showsPlaces: true })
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
      APP_UI_ADVENTURE_MAP_COVERED,
      APP_UI_QUEST_LOG_OPEN_REQUESTED
    ],
    produces: [
      APP_COMMAND_CAMERA_CENTER_ON_TILE,
      APP_UI_ADVENTURE_MAP_COVERED,
      APP_UI_ADVENTURE_MAP_UNCOVERED,
      APP_UI_QUEST_LOG_PLACE_PICKED
    ]
  }
)
