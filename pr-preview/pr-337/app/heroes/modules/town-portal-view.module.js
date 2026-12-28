import { TOWN_PORTAL_PROMPT } from '../../../game/heroes/adventure-spells.js'
import { TOWN_GATE_PROMPT } from '../../../game/heroes/town-gate.js'
import { APP_UI_ADVENTURE_MAP_COVERED, APP_UI_ADVENTURE_MAP_UNCOVERED } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_HERO_ADVENTURE_SPELL_CAST_REQUESTED,
  APP_COMMAND_TOWN_GATE_OPEN_REQUESTED,
  APP_COMMAND_TOWN_GATE_REQUESTED,
  APP_FACT_TOWN_LEFT,
  APP_UI_TOWN_GATE_TOWNS_OFFERED,
  APP_UI_TOWN_PORTAL_TOWNS_OFFERED,
  APP_UI_TOWN_UPDATED
} from '../events.js'

export const registerTownPortalViewModule = defineModule(
  ({ emit, env }) => {
    const document = env.document
    const gameShell = document?.querySelector('.game-shell')
    let backdrop = null
    let offer = null
    let pickedTownId = null
    let openTownId = null

    function part(selector) {
      return backdrop.querySelector(selector)
    }

    function renderTown({ id, name }) {
      const item = document.createElement('li')
      item.className = 'town-portal__town'
      item.setAttribute('role', 'option')
      item.setAttribute('aria-selected', 'false')
      item.dataset.town = id
      item.textContent = name
      return item
    }

    const portal = {
      title: 'Town Portal',
      prompt: TOWN_PORTAL_PROMPT,
      go: ({ heroId, spellId }, townId) => [
        APP_COMMAND_HERO_ADVENTURE_SPELL_CAST_REQUESTED,
        { heroId, spellId, townId }
      ]
    }
    const gate = {
      title: 'Town Gate',
      prompt: TOWN_GATE_PROMPT,
      go: ({ heroId, townId }, toTownId) => [
        APP_COMMAND_TOWN_GATE_REQUESTED,
        { heroId, townId, toTownId }
      ]
    }

    function open(detail, kind) {
      if (!gameShell || backdrop) {
        return
      }
      offer = { ...detail, kind }
      pickedTownId = null
      backdrop = document
        .getElementById('town-portal-template')
        .content.firstElementChild.cloneNode(true)
      part('.town-portal').setAttribute('aria-label', kind.title)
      part('.town-portal__title').textContent = kind.title
      part('.town-portal__prompt').textContent = kind.prompt
      part('.town-portal__towns').replaceChildren(...detail.towns.map(renderTown))
      gameShell.append(backdrop)
      part('.town-portal').focus()
      emit(APP_UI_ADVENTURE_MAP_COVERED, {})
    }

    function close() {
      backdrop?.remove()
      backdrop = null
      emit(APP_UI_ADVENTURE_MAP_UNCOVERED, {})
    }

    function pick(townId) {
      pickedTownId = townId
      for (const town of backdrop.querySelectorAll('.town-portal__town')) {
        town.setAttribute('aria-selected', String(town.dataset.town === townId))
      }
      part('[data-town-portal-action="go"]').disabled = false
    }

    function go() {
      const [type, detail] = offer.kind.go(offer, pickedTownId)
      close()
      emit(type, detail)
    }

    function onClick(event) {
      if (openTownId && event.target.closest('[data-town-action="town-gate"]')) {
        emit(APP_COMMAND_TOWN_GATE_OPEN_REQUESTED, { entityId: openTownId })
        return
      }
      if (!backdrop?.contains(event.target)) {
        return
      }
      event.stopPropagation()
      const town = event.target.closest('.town-portal__town')
      const action = event.target.closest('[data-town-portal-action]')?.dataset.townPortalAction
      if (town) {
        pick(town.dataset.town)
      } else if (action === 'go' && pickedTownId) {
        go()
      } else if (action === 'cancel') {
        close()
      }
    }

    function onKeyDown(event) {
      if (!backdrop) {
        return
      }
      if (event.key === 'Escape') {
        event.stopPropagation()
        close()
      } else if (event.key === 'Enter' && pickedTownId) {
        event.stopPropagation()
        go()
      }
    }

    return {
      subscriptions: [
        { type: APP_UI_TOWN_PORTAL_TOWNS_OFFERED, handler: (event) => open(event.detail, portal) },
        { type: APP_UI_TOWN_GATE_TOWNS_OFFERED, handler: (event) => open(event.detail, gate) },
        {
          type: APP_UI_TOWN_UPDATED,
          handler: (event) => {
            openTownId = event.detail.entityId
          }
        },
        {
          type: APP_FACT_TOWN_LEFT,
          handler: () => {
            openTownId = null
          }
        }
      ],
      domSubscriptions: [
        { target: gameShell, type: 'click', handler: onClick },
        {
          target: gameShell,
          type: 'dblclick',
          handler: (event) => {
            if (backdrop?.contains(event.target) && event.target.closest('.town-portal__town')) {
              go()
            }
          }
        },
        { target: env.window, type: 'keydown', handler: onKeyDown }
      ],
      dispose: () => {
        backdrop?.remove()
        backdrop = null
      }
    }
  },
  {
    id: 'town-portal-view',
    phase: 'view',
    consumes: [
      APP_UI_TOWN_PORTAL_TOWNS_OFFERED,
      APP_UI_TOWN_GATE_TOWNS_OFFERED,
      APP_UI_TOWN_UPDATED,
      APP_FACT_TOWN_LEFT
    ],
    produces: [
      APP_UI_ADVENTURE_MAP_COVERED,
      APP_UI_ADVENTURE_MAP_UNCOVERED,
      APP_COMMAND_HERO_ADVENTURE_SPELL_CAST_REQUESTED,
      APP_COMMAND_TOWN_GATE_OPEN_REQUESTED,
      APP_COMMAND_TOWN_GATE_REQUESTED
    ]
  }
)
