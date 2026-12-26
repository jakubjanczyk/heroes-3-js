import { describeCreatureWindow } from '../../../game/heroes/creature-window.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import { heroIdsOf, heroTile, viewingPlayer } from '../../../game/state/queries.js'
import {
  APP_COMMAND_CAMERA_CENTER_ON_TILE,
  APP_COMMAND_HERO_BACKPACK_SCROLL_REQUESTED,
  APP_COMMAND_HERO_SELECT_REQUESTED,
  APP_FACT_ENTITY_REMOVED,
  APP_FACT_HERO_ARMY_CHANGED,
  APP_FACT_HERO_ARTIFACTS_CHANGED,
  APP_FACT_WORLD_READY,
  APP_UI_ADVENTURE_MAP_COVERED,
  APP_UI_ADVENTURE_MAP_UNCOVERED,
  APP_UI_ADVENTURE_SPELL_PICKED,
  APP_UI_HERO_SCREEN_OPEN_REQUESTED,
  APP_UI_NOTICE_OPENED,
  APP_UI_SPELL_BOOK_OPEN_REQUESTED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import { renderArtifactPopup, renderDescriptionPopup } from '../presentation/artifacts.js'
import { renderCreatureWindow, showCreatureWindowUnder } from '../presentation/creature-window.js'
import {
  describeHeroPartMessage,
  explainedPartAt,
  renderHeroPartPopup
} from '../presentation/hero-explanations.js'
import { createHoldPopup } from '../presentation/hold-popup.js'
import {
  FIRST_ARTIFACT_LIST,
  showArtifactList
} from '../presentation/kingdom-overview-artifacts.js'
import { renderHeroRow } from '../presentation/kingdom-overview-hero-row.js'

const PLACES_SHOWN = 4
const DEFAULT_LONG_PRESS_MS = 500

function statusSourceAt(target) {
  return target?.closest?.('[data-status]') ?? null
}

export const registerKingdomOverviewViewModule = defineModule(
  ({ emit, env, config, state }) => {
    const document = env.document
    const gameShell = document?.querySelector('.game-shell')
    const button = document?.getElementById('kingdom-overview-button')
    let definitions = {}
    let overview = null
    let popup = null
    const pickedArtifactLists = new Map()

    function renderHero(heroId) {
      return renderHeroRow(document, {
        hero: heroById(state.get(), heroId),
        definitions,
        shownArtifacts: pickedArtifactLists.get(heroId) ?? FIRST_ARTIFACT_LIST
      })
    }

    function heroOfRowAt(target) {
      const { heroId } = target.closest('.kingdom-overview__row').dataset
      return heroById(state.get(), heroId)
    }

    function renderCreaturePopup(slot) {
      const hero = heroOfRowAt(slot)
      const stack = hero.army[[...slot.parentElement.children].indexOf(slot)]
      return renderCreatureWindow(document, describeCreatureWindow({ ...stack, hero, definitions }))
    }

    function closePopup() {
      popup?.remove()
      popup = null
    }

    function renderPopupFor(source) {
      if (explainedPartAt(source)) {
        return renderHeroPartPopup(document, source, heroOfRowAt(source), definitions)
      }
      if (source.dataset.artifact) {
        return renderArtifactPopup(document, source.dataset.artifact, definitions)
      }
      if (source.dataset.help) {
        return renderDescriptionPopup(document, { description: source.dataset.help })
      }
      return source.querySelector('.army-slot__creature') && renderCreaturePopup(source)
    }

    function openPopup(target) {
      closePopup()
      const source = target.closest('[data-explains], [data-artifact], [data-help], .army-slot')
      popup = source && renderPopupFor(source)
      if (!popup) {
        return false
      }
      showCreatureWindowUnder(gameShell, source, popup)
      return true
    }

    const holdPopup = createHoldPopup({
      window: env.window,
      longPressMs: config?.longPressMs ?? DEFAULT_LONG_PRESS_MS,
      open: openPopup,
      close: closePopup
    })

    function showStatus(text) {
      const statusBar = overview?.querySelector('.kingdom-overview__status-bar')
      if (statusBar) {
        statusBar.textContent = text
      }
    }

    function onMouseOver(event) {
      showStatus(statusSourceAt(event.target)?.dataset.status ?? '')
    }

    function renderEmptyPlace() {
      const place = document.createElement('li')
      place.className = 'kingdom-overview__row kingdom-overview__row--empty'
      return place
    }

    function showHeroes() {
      if (!overview) {
        return
      }
      const heroes = heroIdsOf(state.get(), viewingPlayer(state.get())).map(renderHero)
      const emptyPlaces = Array.from(
        { length: Math.max(0, PLACES_SHOWN - heroes.length) },
        renderEmptyPlace
      )
      overview.querySelector('.kingdom-overview__rows').replaceChildren(...heroes, ...emptyPlaces)
    }

    function open() {
      if (!gameShell || overview) {
        return
      }
      overview = document
        .getElementById('kingdom-overview-template')
        .content.firstElementChild.cloneNode(true)
      showHeroes()
      overview.addEventListener('mouseover', onMouseOver)
      overview.addEventListener('mouseleave', () => showStatus(''))
      for (const { type, handler, options } of holdPopup.subscriptionsOn(overview)) {
        overview.addEventListener(type, handler, options)
      }
      gameShell.append(overview)
      overview.focus()
      emit(APP_UI_ADVENTURE_MAP_COVERED, {})
    }

    function removeOverview() {
      holdPopup.release()
      overview?.remove()
      overview = null
      pickedArtifactLists.clear()
    }

    function close() {
      if (overview) {
        removeOverview()
        emit(APP_UI_ADVENTURE_MAP_UNCOVERED, {})
      }
    }

    function selectHero(heroId) {
      emit(APP_COMMAND_HERO_SELECT_REQUESTED, { heroId })
      const tile = heroTile(state.get(), heroId)
      if (tile) {
        emit(APP_COMMAND_CAMERA_CENTER_ON_TILE, { tile })
      }
    }

    function pickArtifactList(button) {
      const row = button.closest('.kingdom-overview__row')
      const listName = button.dataset.showsArtifacts
      pickedArtifactLists.set(row.dataset.heroId, listName)
      showArtifactList(row, listName)
    }

    // The scroll draws the rows anew, so the focus goes back to the arrow for the next Enter.
    function scrollBackpack(arrow) {
      const { direction } = arrow.dataset
      const { heroId } = arrow.closest('.kingdom-overview__row').dataset
      emit(APP_COMMAND_HERO_BACKPACK_SCROLL_REQUESTED, { heroId, direction })
      overview.querySelector(`[data-hero-id="${heroId}"] [data-direction="${direction}"]`)?.focus()
    }

    const clickActions = {
      '.kingdom-overview__close': close,
      '.kingdom-overview__portrait': (portrait) => {
        selectHero(heroOfRowAt(portrait).id)
        emit(APP_UI_HERO_SCREEN_OPEN_REQUESTED, {})
      },
      '[data-shows-artifacts]': pickArtifactList,
      '.kingdom-overview__backpack-arrow': scrollBackpack,
      '.kingdom-overview__spell-book-button': (spellBook) => {
        const { id: heroId } = heroOfRowAt(spellBook)
        selectHero(heroId)
        emit(APP_UI_SPELL_BOOK_OPEN_REQUESTED, { heroId })
      },
      '[data-explains]': (part) =>
        emit(APP_UI_NOTICE_OPENED, describeHeroPartMessage(part, heroOfRowAt(part), definitions))
    }

    function onClick(event) {
      if (!overview?.contains(event.target)) {
        return
      }
      event.stopPropagation()
      for (const [selector, act] of Object.entries(clickActions)) {
        const clicked = event.target.closest(selector)
        if (clicked) {
          act(clicked)
          return
        }
      }
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            definitions = event.detail.definitions
          }
        },
        { type: APP_FACT_HERO_ARMY_CHANGED, handler: showHeroes },
        { type: APP_FACT_HERO_ARTIFACTS_CHANGED, handler: showHeroes },
        { type: APP_FACT_ENTITY_REMOVED, handler: showHeroes },
        { type: APP_UI_ADVENTURE_SPELL_PICKED, handler: close }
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
        ...holdPopup.windowSubscriptions
      ],
      dispose: removeOverview
    }
  },
  {
    id: 'kingdom-overview-view',
    phase: 'view',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_FACT_ENTITY_REMOVED,
      APP_FACT_HERO_ARMY_CHANGED,
      APP_FACT_HERO_ARTIFACTS_CHANGED,
      APP_UI_ADVENTURE_SPELL_PICKED
    ],
    produces: [
      APP_COMMAND_CAMERA_CENTER_ON_TILE,
      APP_COMMAND_HERO_BACKPACK_SCROLL_REQUESTED,
      APP_COMMAND_HERO_SELECT_REQUESTED,
      APP_UI_ADVENTURE_MAP_COVERED,
      APP_UI_ADVENTURE_MAP_UNCOVERED,
      APP_UI_HERO_SCREEN_OPEN_REQUESTED,
      APP_UI_NOTICE_OPENED,
      APP_UI_SPELL_BOOK_OPEN_REQUESTED
    ]
  }
)
