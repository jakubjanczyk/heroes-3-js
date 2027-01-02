import { describeCreatureWindow } from '../../../game/heroes/creature-window.js'
import { getTownName } from '../../../game/heroes/entity-behaviors/town.js'
import { isTown } from '../../../game/heroes/entity-kinds.js'
import { getGarrison, getHeroArmy } from '../../../game/heroes/hero-army.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import { portalOfferOf, townCreaturesOf } from '../../../game/heroes/state/town-creatures.js'
import {
  builtIn,
  townGarrison,
  townType,
  viewingPlayersTownIds
} from '../../../game/heroes/state/towns.js'
import { describeTownBox, townBuildingsCatalogue } from '../../../game/heroes/town-buildings.js'
import { heroIdAt, heroIdsOf, heroTile, viewingPlayer } from '../../../game/state/queries.js'
import {
  APP_COMMAND_CAMERA_CENTER_ON_TILE,
  APP_COMMAND_HERO_SELECT_REQUESTED,
  APP_FACT_ENTITY_REMOVED,
  APP_FACT_WORLD_READY,
  APP_UI_ADVENTURE_MAP_COVERED,
  APP_UI_ADVENTURE_MAP_UNCOVERED,
  APP_UI_NOTICE_OPENED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import { ensureStyle } from '../../ui/lazy-style.js'
import {
  APP_COMMAND_HERO_BACKPACK_SCROLL_REQUESTED,
  APP_COMMAND_TOWN_OPEN_REQUESTED,
  APP_COMMAND_TOWN_RECRUIT_REQUESTED,
  APP_FACT_HERO_ARMY_CHANGED,
  APP_FACT_HERO_ARTIFACTS_CHANGED,
  APP_FACT_TOWN_CREATURES_RECRUITED,
  APP_FACT_TOWN_GARRISON_CHANGED,
  APP_FACT_TOWN_LEFT,
  APP_UI_ADVENTURE_SPELL_PICKED,
  APP_UI_HERO_SCREEN_OPEN_REQUESTED,
  APP_UI_OBJECT_INFO_DISMISSED,
  APP_UI_OBJECT_INFO_REQUESTED,
  APP_UI_SPELL_BOOK_OPEN_REQUESTED,
  APP_UI_TOWN_MESSAGE_OPENED
} from '../events.js'
import { renderArtifactPopup, renderDescriptionPopup } from '../presentation/artifacts.js'
import { renderBuildingPopup } from '../presentation/building-popup.js'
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
import { DEFAULT_HERO_NAME, renderHeroRow } from '../presentation/kingdom-overview-hero-row.js'
import {
  renderForHirePopup,
  renderGrowthPopup
} from '../presentation/kingdom-overview-town-popups.js'
import { RECRUITS_FROM_PORTAL, renderTownRow } from '../presentation/kingdom-overview-town-row.js'
import { openRecruitWindow } from '../presentation/recruit-window.js'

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
    let isObjectInfoShown = false
    let recruitWindow = null
    let townsById = new Map()
    let shownList = 'heroes'
    const pickedArtifactLists = new Map()

    function renderHero(heroId) {
      return renderHeroRow(document, {
        hero: heroById(state.get(), heroId),
        definitions,
        shownArtifacts: pickedArtifactLists.get(heroId) ?? FIRST_ARTIFACT_LIST
      })
    }

    function visitingHeroOf(townId) {
      return heroById(state.get(), heroIdAt(state.get(), townsById.get(townId).tile))
    }

    function townBoxOf(townId) {
      return describeTownBox({
        catalogue: townBuildingsCatalogue(definitions, townType(state.get(), townId)),
        built: builtIn(state.get(), townId)
      })
    }

    function describeVisitingHero(townId) {
      const hero = visitingHeroOf(townId)
      return (
        hero && {
          name: hero.name ?? DEFAULT_HERO_NAME,
          army: getHeroArmy({ entity: hero, definitions })
        }
      )
    }

    function renderTown(townId) {
      const current = state.get()
      return renderTownRow(document, {
        townId,
        name: getTownName({ entity: townsById.get(townId), definitions }),
        ...townBoxOf(townId),
        garrison: getGarrison({
          entity: { garrison: townGarrison(current, townId) },
          definitions
        }),
        visitingHero: describeVisitingHero(townId),
        creatures: townCreaturesOf(current, townId, definitions),
        portalOffer: portalOfferOf(current, townId, definitions)
      })
    }

    const renderRowsOf = {
      heroes: () => heroIdsOf(state.get(), viewingPlayer(state.get())).map(renderHero),
      towns: () => viewingPlayersTownIds(state.get()).map(renderTown)
    }

    function heroOfRowAt(target) {
      const { heroId } = target.closest('.kingdom-overview__row').dataset
      return heroById(state.get(), heroId)
    }

    function townIdOfRowAt(target) {
      return target.closest('.kingdom-overview__row').dataset.townId
    }

    function renderCreaturePopup(slot, army, hero) {
      const stack = army[[...slot.parentElement.children].indexOf(slot)]
      return (
        stack &&
        renderCreatureWindow(document, describeCreatureWindow({ ...stack, hero, definitions }))
      )
    }

    function renderTownBuildingPopup(townId, building) {
      return building.name && renderBuildingPopup(document, building, townType(state.get(), townId))
    }

    function offerOf(creatureButton) {
      const townId = townIdOfRowAt(creatureButton)
      const { recruitsFrom } = creatureButton.dataset
      return recruitsFrom === RECRUITS_FROM_PORTAL
        ? portalOfferOf(state.get(), townId, definitions)
        : townCreaturesOf(state.get(), townId, definitions)[Number(recruitsFrom) - 1]
    }

    const townPopups = {
      '.kingdom-overview__hall': (_, townId) =>
        renderTownBuildingPopup(townId, townBoxOf(townId).hall),
      '.kingdom-overview__fort': (_, townId) =>
        renderTownBuildingPopup(townId, townBoxOf(townId).fort),
      '[data-town-list="garrison"] > .army-slot': (slot, townId) =>
        renderCreaturePopup(slot, townGarrison(state.get(), townId)),
      '[data-town-list="visitingArmy"] > .army-slot': (slot, townId) => {
        const hero = visitingHeroOf(townId)
        return hero && renderCreaturePopup(slot, hero.army ?? [], hero)
      },
      '[data-town-list="growth"] [data-recruits-from]': (button) =>
        renderGrowthPopup(document, offerOf(button)),
      '[data-town-list="forHire"] [data-recruits-from]': (button) =>
        renderForHirePopup(document, offerOf(button))
    }

    function closePopup() {
      popup?.remove()
      popup = null
      if (isObjectInfoShown) {
        isObjectInfoShown = false
        emit(APP_UI_OBJECT_INFO_DISMISSED, {})
      }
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
      const townPart = Object.keys(townPopups).find((selector) => source.matches(selector))
      if (townPart) {
        return townPopups[townPart](source, townIdOfRowAt(source))
      }
      const hero = heroOfRowAt(source)
      return renderCreaturePopup(source, hero.army ?? [], hero)
    }

    function showVisitingHeroInfo(place, pointer) {
      const hero = visitingHeroOf(townIdOfRowAt(place))
      if (!hero) {
        return false
      }
      isObjectInfoShown = true
      emit(APP_UI_OBJECT_INFO_REQUESTED, { entityId: hero.id, pointer })
      return true
    }

    function openPopup(target, pointer) {
      closePopup()
      const visitingHeroPlace = target.closest('button.kingdom-overview__hero-place')
      if (visitingHeroPlace) {
        return showVisitingHeroInfo(visitingHeroPlace, pointer)
      }
      const source = target.closest(
        [
          '[data-explains], [data-artifact], [data-help], .kingdom-overview__army > .army-slot',
          ...Object.keys(townPopups)
        ].join()
      )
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

    function showList() {
      if (!overview) {
        return
      }
      for (const part of overview.querySelectorAll('[data-list]')) {
        part.hidden = part.dataset.list !== shownList
      }
      for (const button of overview.querySelectorAll('[data-shows-list]')) {
        button.disabled = button.dataset.showsList === shownList
      }
      const rows = renderRowsOf[shownList]()
      const emptyPlaces = Array.from(
        { length: Math.max(0, PLACES_SHOWN - rows.length) },
        renderEmptyPlace
      )
      overview
        .querySelector(`.kingdom-overview__rows[data-list="${shownList}"]`)
        .replaceChildren(...rows, ...emptyPlaces)
    }

    // The overview takes the focus from the button clicked, so Enter closes the top screen.
    function pickList(button) {
      shownList = button.dataset.showsList
      showList()
      overview.focus()
    }

    function openTown(picture) {
      const entityId = townIdOfRowAt(picture)
      overview.focus()
      emit(APP_COMMAND_TOWN_OPEN_REQUESTED, { entityId })
    }

    function openRecruitWindowFor(creatureButton) {
      const townId = townIdOfRowAt(creatureButton)
      const { recruitsFrom } = creatureButton.dataset
      const source =
        recruitsFrom === RECRUITS_FROM_PORTAL
          ? { source: 'portal' }
          : { tier: Number(recruitsFrom) }
      recruitWindow = openRecruitWindow({
        document,
        container: gameShell,
        offer: offerOf(creatureButton),
        onRecruit: ({ creature, count }) =>
          emit(APP_COMMAND_TOWN_RECRUIT_REQUESTED, {
            entityId: townId,
            ...source,
            creature,
            count
          }),
        onCancel: closeRecruitWindow
      })
    }

    function closeRecruitWindow() {
      if (recruitWindow) {
        recruitWindow.close()
        recruitWindow = null
        overview.focus()
      }
    }

    function showRecruitMessage(message) {
      if (recruitWindow) {
        emit(APP_UI_NOTICE_OPENED, { title: null, message })
      }
    }

    function open() {
      if (!gameShell || overview) {
        return
      }
      ensureStyle(document, './game/ui/kingdom-overview.css')
      overview = document
        .getElementById('kingdom-overview-template')
        .content.firstElementChild.cloneNode(true)
      showList()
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
      closeRecruitWindow()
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

    function openHeroScreenOf(heroId) {
      selectHero(heroId)
      emit(APP_UI_HERO_SCREEN_OPEN_REQUESTED, {})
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
      '.kingdom-overview__portrait': (portrait) => openHeroScreenOf(heroOfRowAt(portrait).id),
      'button.kingdom-overview__hero-place': (place) =>
        openHeroScreenOf(visitingHeroOf(townIdOfRowAt(place)).id),
      '[data-shows-list]': pickList,
      '.kingdom-overview__town-picture': openTown,
      '[data-recruits-from]': openRecruitWindowFor,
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
            const towns = event.detail.scenario.entities.filter(isTown)
            townsById = new Map(towns.map((town) => [town.id, town]))
          }
        },
        { type: APP_FACT_HERO_ARMY_CHANGED, handler: showList },
        { type: APP_FACT_HERO_ARTIFACTS_CHANGED, handler: showList },
        { type: APP_FACT_ENTITY_REMOVED, handler: showList },
        { type: APP_FACT_TOWN_LEFT, handler: showList },
        { type: APP_FACT_TOWN_GARRISON_CHANGED, handler: showList },
        {
          type: APP_FACT_TOWN_CREATURES_RECRUITED,
          handler: () => {
            closeRecruitWindow()
            showList()
          }
        },
        {
          type: APP_UI_TOWN_MESSAGE_OPENED,
          handler: (event) => showRecruitMessage(event.detail.message)
        },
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
      APP_FACT_TOWN_CREATURES_RECRUITED,
      APP_FACT_TOWN_GARRISON_CHANGED,
      APP_FACT_TOWN_LEFT,
      APP_UI_ADVENTURE_SPELL_PICKED,
      APP_UI_TOWN_MESSAGE_OPENED
    ],
    produces: [
      APP_COMMAND_CAMERA_CENTER_ON_TILE,
      APP_COMMAND_HERO_BACKPACK_SCROLL_REQUESTED,
      APP_COMMAND_HERO_SELECT_REQUESTED,
      APP_COMMAND_TOWN_OPEN_REQUESTED,
      APP_COMMAND_TOWN_RECRUIT_REQUESTED,
      APP_UI_ADVENTURE_MAP_COVERED,
      APP_UI_ADVENTURE_MAP_UNCOVERED,
      APP_UI_HERO_SCREEN_OPEN_REQUESTED,
      APP_UI_NOTICE_OPENED,
      APP_UI_OBJECT_INFO_DISMISSED,
      APP_UI_OBJECT_INFO_REQUESTED,
      APP_UI_SPELL_BOOK_OPEN_REQUESTED
    ]
  }
)
