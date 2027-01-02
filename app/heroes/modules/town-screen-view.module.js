import { describeAvailableCreatures } from '../../../game/heroes/creature-recruitment.js'
import { FORT_CHAIN, HALL_CHAIN } from '../../../game/heroes/town-buildings.js'
import { APP_UI_ADVENTURE_MAP_COVERED, APP_UI_ADVENTURE_MAP_UNCOVERED } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_STACK_DISMISS_REQUESTED,
  APP_COMMAND_STACK_UPGRADE_REQUESTED,
  APP_COMMAND_TOWN_LEAVE_REQUESTED,
  APP_COMMAND_TOWN_OPEN_REQUESTED,
  APP_COMMAND_TOWN_STACK_MOVE_REQUESTED,
  APP_COMMAND_TOWN_STACK_SPLIT_REQUESTED,
  APP_FACT_TOWN_LEFT,
  APP_UI_HERO_SCREEN_OPEN_REQUESTED,
  APP_UI_TOWN_UPDATED
} from '../events.js'
import { prepareCastle, prepareRampart, releaseCastle, releaseRampart } from '../gradients/towns.js'
import { prepareUnits, releaseUnitMotion } from '../gradients/units.js'
import { createArmyRearranging } from '../presentation/army-rearranging.js'
import { showBuildingArt } from '../presentation/building-picture.js'
import { renderBuildingPopup } from '../presentation/building-popup.js'
import {
  castleBuilding,
  castleGround,
  townLandscapePicture
} from '../presentation/castle-landscape.js'
import {
  openCreatureDialog,
  renderCreatureWindow,
  showCreatureWindowUnder
} from '../presentation/creature-window.js'
import { renderArmyStack, showArmySlot } from '../presentation/hero-box.js'
import { rampartBuilding, rampartGround } from '../presentation/rampart-landscape.js'
import { townArt } from '../presentation/town-art.js'
import { renderTownList } from '../presentation/town-list.js'

const TOWN_CACHE_MS = 60_000
const NO_ARMY = []
const SVG_NS = 'http://www.w3.org/2000/svg'
// The size of a town picture, which the town's `picture` data places buildings on.
const PICTURE_VIEW_BOX = '0 0 800 374'

// For a building the art has no drawing of yet.
function placeholderArt() {
  return '<rect width="40" height="40" fill="#e6e2d6" stroke="#2a221c"/>'
}

function housesShownWith(picture, art) {
  const standing = new Set(picture.map(({ buildingId }) => buildingId))
  return art.houses.filter(({ hallsShowingThem }) =>
    hallsShowingThem.some((hall) => standing.has(hall))
  )
}

function buildingAt(target) {
  return target?.closest?.('.town-building') ?? null
}

// The panel's icons, buttons and creatures, which name themselves in the status bar.
function statusSourceAt(target) {
  return target?.closest?.('[data-status]') ?? null
}

function armySlotAt(target) {
  return target?.closest?.('.town-panel__slots > .army-slot') ?? null
}

export const registerTownScreenViewModule = defineModule(
  ({ emit, env, screen }) => {
    const document = env.document
    const gameShell = document?.querySelector('.game-shell')
    const adventurePanel = gameShell?.querySelector('.adventure-panel')
    let townScreen = null
    let pendingTown = null
    let landscape = null
    let highlands = null
    let coversMap = false
    let rearranging = null
    let isVisitingHeroFramed = false
    let shownTownId = null
    let creatureWindows = { garrison: [], hero: [] }
    let pictureBuildings = new Map()
    let cachedTown = null
    let evictionTimer
    const layouts = new WeakMap()
    let buildingPopup = null
    let upgrades = { garrison: [], hero: [] }
    let creatureWindow = null
    let stackDialog = null
    let shownVisitingHero = null

    function upgradeButtonOf(army, slot) {
      const name = upgrades[army]?.[slot]
      const request =
        army === 'garrison'
          ? { townId: shownTownId, slot }
          : { heroId: shownVisitingHero?.id, slot }
      return name && { name, onUpgrade: () => emit(APP_COMMAND_STACK_UPGRADE_REQUESTED, request) }
    }

    function openStackDialog({ army, slot }) {
      const view = creatureWindows[army]?.[slot]
      if (!view) {
        return
      }
      const dismissRequest =
        army === 'garrison'
          ? { townId: shownTownId, slot }
          : shownVisitingHero?.canDismiss && { heroId: shownVisitingHero.id, slot }
      stackDialog = {
        army,
        slot,
        view,
        window: openCreatureDialog({
          document,
          container: gameShell,
          view,
          onDismiss: dismissRequest
            ? () => emit(APP_COMMAND_STACK_DISMISS_REQUESTED, dismissRequest)
            : null,
          upgrade: upgradeButtonOf(army, slot),
          onClose: () => {
            stackDialog = null
          }
        })
      }
    }

    function closeStackDialog() {
      stackDialog?.window.close()
      stackDialog = null
    }

    // The window goes once its stack has changed, such as when it was dismissed.
    function closeStackDialogIfChanged() {
      const shown = stackDialog && creatureWindows[stackDialog.army]?.[stackDialog.slot]
      const isSameStack =
        shown?.name === stackDialog?.view.name && shown?.count === stackDialog?.view.count
      if (stackDialog && !isSameStack) {
        closeStackDialog()
      }
    }

    function openCreatureWindow(slot) {
      closeCreatureWindow()
      closeBuildingPopup()
      const list = slot.parentElement
      const army = list.getAttribute('aria-label') === 'Garrison' ? 'garrison' : 'hero'
      const view = creatureWindows[army]?.[[...list.children].indexOf(slot)]
      if (view) {
        creatureWindow = renderCreatureWindow(document, view)
        showCreatureWindowUnder(gameShell, slot, creatureWindow)
      }
    }

    function closeCreatureWindow() {
      creatureWindow?.remove()
      creatureWindow = null
    }

    function fillSlots(list, army) {
      list.querySelectorAll('.army-slot').forEach((slot, index) => {
        const stack = army[index]
        showArmySlot(document, slot, stack)
      })
    }

    function recruitButton({ name, count, action }) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'creature-growth__recruit'
      Object.assign(button.dataset, action)
      button.setAttribute('aria-label', `Recruit ${name}`)
      button.title = `Recruit ${name}`
      button.append(renderArmyStack(document, { name, count }))
      return button
    }

    // The Portal of Summoning's creature, with how many it offers rather than a growth, takes the
    // first frame no tier fills; the eighth frame shows only then.
    function frameContents(creatures, portalOffer) {
      const frames = Array.from({ length: 8 }, (_, index) => {
        const tier = creatures[index]
        return tier
          ? {
              status: describeAvailableCreatures(tier),
              button: {
                name: tier.name,
                count: `+${tier.growth}`,
                action: { recruitTier: String(index + 1) }
              }
            }
          : null
      })
      const free = frames.indexOf(null)
      if (portalOffer && free >= 0) {
        const { name } = portalOffer.recruits[0]
        frames[free] = {
          status: `${portalOffer.available} ${name} available`,
          button: {
            name,
            count: String(portalOffer.available),
            action: { townAction: 'summoning-portal' }
          }
        }
      }
      return frames
    }

    function showCreatures(creatures, summoningPortal) {
      const frames = frameContents(creatures, summoningPortal?.offer)
      townScreen.querySelectorAll('.creature-growth').forEach((slot, index) => {
        const frame = frames[index]
        if (slot.classList.contains('creature-growth--spare') && frame) {
          slot.removeAttribute('aria-hidden')
        } else if (slot.classList.contains('creature-growth--spare')) {
          slot.setAttribute('aria-hidden', 'true')
        }
        if (!frame) {
          slot.removeAttribute('data-status')
          slot.replaceChildren()
          return
        }
        slot.dataset.status = frame.status
        slot.replaceChildren(recruitButton(frame.button))
      })
    }

    // Named after the town's fort, which shows its level; the frame stays empty without one.
    function showFortIcon(fort) {
      const icon = townScreen.querySelector('.town-panel__fort')
      icon.hidden = !fort
      icon.setAttribute('aria-label', fort?.name ?? '')
      icon.title = fort?.name ?? ''
      icon.dataset.status = fort?.name ?? ''
      icon.dataset.level = String(fort?.level ?? 0)
    }

    function showPanelArt(townType, hall, fort) {
      const picture = townScreen.querySelector('.town-panel__picture')
      picture.replaceChildren()
      if (townType !== 'CASTLE' && townType !== 'RAMPART') return
      const site = FORT_CHAIN[fort?.level - 1] ?? HALL_CHAIN[hall.level - 1]
      const frame = document.createElement('span')
      frame.className = 'town-hall__picture'
      showBuildingArt(frame, townType, site)
      picture.append(frame)
    }

    function showHallIcon(hall) {
      const icon = townScreen.querySelector('.town-panel__hall')
      icon.setAttribute('aria-label', hall.name)
      icon.title = hall.name
      icon.dataset.status = hall.name
      icon.dataset.level = String(hall.level)
    }

    function createPicture(art) {
      const picture = document.createElementNS(SVG_NS, 'svg')
      picture.setAttribute('class', 'town-screen__picture')
      picture.setAttribute('viewBox', PICTURE_VIEW_BOX)
      picture.setAttribute('preserveAspectRatio', 'xMidYMid meet')
      picture.innerHTML = `<g role="img" aria-label="${art.backdropName}">${art.backdrop()}</g><g class="town-screen__houses"></g><g class="town-screen__buildings"></g>`
      return picture
    }

    // What a building opens is marked as on the panel's buttons, so the Hall, Fort and recruit
    // windows open from the picture as from the panel.
    function renderBuilding({ buildingId, name, x, y, action }, art, drawBuilding) {
      const building = drawBuilding
        ? drawBuilding(document, buildingId, x, y)
        : document.createElementNS(SVG_NS, 'g')
      building.setAttribute('class', 'town-building')
      building.setAttribute('role', 'button')
      building.setAttribute('tabindex', '0')
      building.setAttribute('aria-label', name)
      building.dataset.buildingId = buildingId
      if (!drawBuilding) {
        building.setAttribute('transform', `translate(${x} ${y})`)
        building.innerHTML = (art.buildings[buildingId] ?? placeholderArt)()
      }
      if (action?.opens === 'recruit') {
        building.setAttribute('data-recruit-tier', String(action.tier))
      } else if (action) {
        building.setAttribute('data-town-action', action.opens)
      }
      if (action?.opens === 'message') {
        building.setAttribute('data-town-message', action.message)
      }
      return building
    }

    function renderHouses({ x, y, art }) {
      const houses = document.createElementNS(SVG_NS, 'g')
      houses.setAttribute('role', 'img')
      houses.setAttribute('aria-label', 'Village houses')
      houses.setAttribute('transform', `translate(${x} ${y})`)
      houses.innerHTML = art()
      return houses
    }

    function mountPicture(view, townType, drawBuilding, art, picture) {
      if (view.dataset.townType !== townType) {
        view.dataset.townType = townType
        view.classList.toggle('has-landscape', Boolean(drawBuilding))
        view.replaceChildren(
          drawBuilding
            ? townLandscapePicture(document, townType, art.backdropName)
            : createPicture(art)
        )
      }
      if (!drawBuilding) {
        view
          .querySelector('.town-screen__houses')
          .replaceChildren(...housesShownWith(picture, art).map(renderHouses))
      }
    }

    function showPicture(buildings, townType) {
      const view = townScreen.querySelector('.town-screen__view')
      const art = townArt(townType)
      const drawBuilding = { CASTLE: castleBuilding, RAMPART: highlands && rampartBuilding }[
        townType
      ]
      mountPicture(view, townType, drawBuilding, art, buildings)
      const layer = view.querySelector('.town-screen__buildings')
      pictureBuildings = new Map(buildings.map((building) => [building.buildingId, building]))
      // Troop counts and popup details can change without altering a single button.
      const layout =
        drawBuilding &&
        JSON.stringify(buildings.map(({ buildingId, name, action }) => [buildingId, name, action]))
      if (layout && layouts.get(layer) === layout) return
      if (layout) layouts.set(layer, layout)
      layer.replaceChildren(
        ...buildings.map((building) => renderBuilding(building, art, drawBuilding))
      )
      if (townType === 'CASTLE') castleGround(layer, buildings)
      if (drawBuilding === rampartBuilding)
        rampartGround(layer, housesShownWith(buildings, art).length)
    }

    function openBuildingPopup(buildingElement) {
      closeBuildingPopup()
      const building = pictureBuildings.get(buildingElement.dataset.buildingId)
      if (building) {
        const { townType } = buildingElement.closest('[data-town-type]').dataset
        buildingPopup = renderBuildingPopup(document, building, townType)
        showCreatureWindowUnder(gameShell, buildingElement, buildingPopup)
      }
    }

    function closeBuildingPopup() {
      buildingPopup?.remove()
      buildingPopup = null
    }

    function frameVisitingHero(framed) {
      isVisitingHeroFramed = framed
      const hero = townScreen.querySelector('.town-panel__hero--visiting')
      if (framed) {
        hero.setAttribute('aria-current', 'true')
      } else {
        hero.removeAttribute('aria-current')
      }
    }

    // The first click frames the visiting hero and the second opens the hero screen.
    function clickVisitingHero() {
      if (isVisitingHeroFramed) {
        frameVisitingHero(false)
        emit(APP_UI_HERO_SCREEN_OPEN_REQUESTED, {})
        return
      }
      rearranging.unselect()
      frameVisitingHero(true)
    }

    function showStatus(text) {
      townScreen.querySelector('.town-screen__status-bar').textContent = text
    }

    function showVisitingHero(visitingHero) {
      const hero = townScreen.querySelector('.town-panel__hero--visiting')
      const name = visitingHero?.name ?? ''
      hero.disabled = !name
      if (name) {
        hero.setAttribute('aria-label', name)
        hero.dataset.status = name
      } else {
        hero.removeAttribute('aria-label')
        hero.removeAttribute('data-status')
      }
      hero.title = name
      hero.textContent = name.charAt(0)
      fillSlots(
        townScreen.querySelector('[aria-label="Visiting hero army"]'),
        visitingHero?.army ?? NO_ARMY
      )
    }

    function preloadLandscape(type) {
      const art = type === 'CASTLE' ? prepareCastle(document) : prepareRampart(document)
      if (!art) return null
      art.onLoad = () => {
        if (pendingTown?.townType === type) presentTown(pendingTown)
      }
      art.onError = () => {
        if (pendingTown?.townType === type) cancelPendingTown()
      }
      return art
    }

    function clearPendingTown() {
      pendingTown = null
      gameShell?.removeAttribute('aria-busy')
    }

    function cancelPendingTown() {
      if (!pendingTown) return
      clearPendingTown()
      if (townScreen) {
        emit(APP_COMMAND_TOWN_OPEN_REQUESTED, { entityId: shownTownId })
      } else {
        emit(APP_COMMAND_TOWN_LEAVE_REQUESTED, {})
      }
    }

    function townLandscape(type) {
      if (type === 'CASTLE') {
        if (!landscape || landscape.state === 'failed') landscape = preloadLandscape(type)
        return landscape
      }
      if (type === 'RAMPART') {
        if (!highlands || highlands.state === 'failed') highlands = preloadLandscape(type)
        return highlands
      }
    }

    function presentTown(town) {
      if (!gameShell) return
      prepareUnits(document)
      const painting = townLandscape(town.townType)
      if (painting?.state === 'pending') {
        pendingTown = town
        gameShell.setAttribute('aria-busy', 'true')
        return
      }
      clearPendingTown()
      showTown(town)
    }

    function releaseUnusedLandscapes(keepType = null) {
      if (keepType !== 'CASTLE' && landscape) {
        releaseCastle(document)
        landscape = null
      }
      if (keepType !== 'RAMPART' && highlands) {
        releaseRampart(document)
        highlands = null
      }
    }

    function discardCachedTown(keepType = null) {
      clearTimeout(evictionTimer)
      cachedTown?.screen.remove()
      cachedTown = null
      if (!townScreen) releaseUnusedLandscapes(keepType)
    }

    function openTownScreen(entityId, townType) {
      if (cachedTown && cachedTown.entityId === entityId) {
        clearTimeout(evictionTimer)
        const element = cachedTown.screen
        cachedTown = null
        element.className = 'town-screen'
        element.removeAttribute('inert')
        element.removeAttribute('aria-hidden')
        element.setAttribute('aria-modal', 'true')
        return element
      }
      discardCachedTown(townType)
      const element = document
        .getElementById('town-screen-template')
        .content.firstElementChild.cloneNode(true)
      gameShell.append(element)
      return element
    }

    function cacheTownScreen() {
      if (
        document.hidden ||
        !townScreen.querySelector('.has-landscape') ||
        townScreen.querySelector('[role="dialog"], [role="alertdialog"]')
      ) {
        townScreen.remove()
        releaseUnusedLandscapes()
        return
      }
      if (townScreen.contains(document.activeElement)) document.activeElement.blur()
      showStatus('')
      townScreen.removeAttribute('aria-modal')
      townScreen.setAttribute('inert', '')
      townScreen.setAttribute('aria-hidden', 'true')
      townScreen.className = 'town-screen--cached'
      cachedTown = { entityId: shownTownId, screen: townScreen }
      evictionTimer = setTimeout(() => discardCachedTown(), TOWN_CACHE_MS)
    }

    function showTown({
      entityId,
      name,
      garrison,
      visitingHero,
      ownedTowns,
      goldIncome,
      hallIcon,
      creatures,
      summoningPortal,
      fort,
      picture,
      townType,
      creatureWindows: windows,
      upgrades: stackUpgrades
    }) {
      shownTownId = entityId
      creatureWindows = windows ?? { garrison: [], hero: [] }
      upgrades = stackUpgrades ?? { garrison: [], hero: [] }
      shownVisitingHero = visitingHero
      closeStackDialogIfChanged()
      if (!townScreen) {
        townScreen = openTownScreen(entityId, townType)
        adventurePanel?.setAttribute('inert', '')
        rearranging = createArmyRearranging({
          document,
          container: townScreen,
          slotLists: townScreen.querySelectorAll('.town-panel__slots'),
          splitButton: townScreen.querySelector('.town-panel__split'),
          showStatus,
          onMove: (move) =>
            emit(APP_COMMAND_TOWN_STACK_MOVE_REQUESTED, { entityId: shownTownId, ...move }),
          onSplit: (split) =>
            emit(APP_COMMAND_TOWN_STACK_SPLIT_REQUESTED, { entityId: shownTownId, ...split }),
          onView: openStackDialog
        })
        if (!screen.isMapCovered()) {
          coversMap = true
          emit(APP_UI_ADVENTURE_MAP_COVERED, {})
        }
      }

      townScreen.querySelector('.town-panel__name').textContent = name
      townScreen.querySelector('.town-panel__income').textContent = String(goldIncome)
      showHallIcon(hallIcon)
      fillSlots(townScreen.querySelector('[aria-label="Garrison"]'), garrison)
      showPicture(picture, townType)
      showCreatures(creatures, summoningPortal)
      showFortIcon(fort)
      showPanelArt(townType, hallIcon, fort)
      showVisitingHero(visitingHero)
      rearranging.showArmies(visitingHero ? { garrison, hero: visitingHero.army } : { garrison })
      frameVisitingHero(false)
      renderTownList(townScreen.querySelector('.town-panel__town-list'), document, {
        towns: ownedTowns,
        selectedTownId: entityId
      })
      for (const town of townScreen.querySelectorAll('.town-list__town')) {
        town.dataset.status = town.getAttribute('aria-label')
      }
    }

    function closeTown() {
      clearPendingTown()
      releaseUnitMotion(document)
      if (!townScreen) {
        releaseUnusedLandscapes()
        return
      }

      closeCreatureWindow()
      closeBuildingPopup()
      closeStackDialog()
      cacheTownScreen()
      adventurePanel?.removeAttribute('inert')
      townScreen = null
      rearranging = null
      isVisitingHeroFramed = false
      if (coversMap) {
        coversMap = false
        emit(APP_UI_ADVENTURE_MAP_UNCOVERED, {})
      }
    }

    return {
      subscriptions: [
        { type: APP_UI_TOWN_UPDATED, handler: (event) => presentTown(event.detail) },
        { type: APP_FACT_TOWN_LEFT, handler: closeTown }
      ],
      domSubscriptions: [
        {
          target: document,
          type: 'visibilitychange',
          handler: () => {
            if (document.hidden) discardCachedTown()
          }
        },
        {
          target: gameShell,
          type: 'pointerdown',
          options: { capture: true },
          handler: (event) => {
            if (pendingTown && !event.target.closest('.town-screen .town-list__town'))
              cancelPendingTown()
          }
        },
        {
          target: env.window,
          type: 'keydown',
          options: { capture: true },
          handler: cancelPendingTown
        },
        {
          target: gameShell,
          type: 'pointerdown',
          handler: (event) => {
            if (event.button !== 2 || !townScreen?.contains(event.target)) {
              return
            }
            const slot = armySlotAt(event.target)
            const building = buildingAt(event.target)
            if (slot) {
              openCreatureWindow(slot)
            } else if (building) {
              openBuildingPopup(building)
            }
          }
        },
        {
          target: gameShell,
          type: 'contextmenu',
          handler: (event) => {
            const target = armySlotAt(event.target) ?? buildingAt(event.target)
            if (townScreen?.contains(target)) {
              event.preventDefault()
            }
          }
        },
        { target: env.window, type: 'pointerup', handler: closeCreatureWindow },
        { target: env.window, type: 'pointercancel', handler: closeCreatureWindow },
        { target: env.window, type: 'pointerup', handler: closeBuildingPopup },
        { target: env.window, type: 'pointercancel', handler: closeBuildingPopup },
        {
          target: gameShell,
          type: 'mouseover',
          handler: (event) => {
            if (!townScreen?.contains(event.target)) {
              return
            }

            const slot = armySlotAt(event.target)
            if (slot) {
              rearranging.hoverSlot(slot)
              return
            }
            const named = buildingAt(event.target)?.getAttribute('aria-label')
            showStatus(named ?? statusSourceAt(event.target)?.dataset.status ?? '')
          }
        },
        {
          target: gameShell,
          type: 'mouseout',
          handler: (event) => {
            if (!townScreen?.contains(event.target)) {
              return
            }

            const building = buildingAt(event.target)
            if (building && buildingAt(event.relatedTarget) !== building) {
              showStatus('')
            }
            const slot = armySlotAt(event.target)
            if (slot && armySlotAt(event.relatedTarget) !== slot) {
              rearranging.leaveSlot()
            }
            const source = statusSourceAt(event.target)
            if (source && statusSourceAt(event.relatedTarget) !== source) {
              showStatus('')
            }
          }
        },
        {
          target: gameShell,
          type: 'focusin',
          handler: (event) => {
            const building = buildingAt(event.target)
            if (building && townScreen?.contains(building)) {
              showStatus(building.getAttribute('aria-label'))
            }
          }
        },
        {
          // SVG buildings need keyboard activation. Castle buildings use native buttons.
          target: gameShell,
          type: 'keydown',
          handler: (event) => {
            const building = buildingAt(event.target)
            if (building?.namespaceURI === SVG_NS && (event.key === 'Enter' || event.key === ' ')) {
              event.preventDefault()
              building.dispatchEvent(new env.window.MouseEvent('click', { bubbles: true }))
            }
          }
        },
        {
          target: gameShell,
          type: 'click',
          handler: (event) => {
            if (!townScreen?.contains(event.target)) {
              return
            }

            event.stopPropagation()
            if (event.target.closest('[data-town-action="leave"]')) {
              emit(APP_COMMAND_TOWN_LEAVE_REQUESTED, {})
              return
            }

            if (event.target.closest('.town-panel__split')) {
              rearranging.toggleSplitMode()
              return
            }

            if (event.target.closest('.town-panel__hero--visiting')) {
              clickVisitingHero()
              return
            }

            const armySlot = armySlotAt(event.target)
            if (armySlot) {
              frameVisitingHero(false)
              rearranging.clickSlot(armySlot, event)
              return
            }

            const town = event.target.closest('.town-list__town')
            if (town) {
              emit(APP_COMMAND_TOWN_OPEN_REQUESTED, { entityId: town.dataset.entityId })
            }
          }
        }
      ],
      dispose: () => {
        clearPendingTown()
        closeStackDialog()
        if (townScreen) adventurePanel?.removeAttribute('inert')
        townScreen?.remove()
        townScreen = null
        discardCachedTown()
        releaseUnusedLandscapes()
        releaseUnitMotion(document)
      }
    }
  },
  {
    id: 'town-screen-view',
    phase: 'view',
    consumes: [APP_UI_TOWN_UPDATED, APP_FACT_TOWN_LEFT],
    produces: [
      APP_COMMAND_TOWN_LEAVE_REQUESTED,
      APP_COMMAND_TOWN_OPEN_REQUESTED,
      APP_COMMAND_TOWN_STACK_MOVE_REQUESTED,
      APP_COMMAND_TOWN_STACK_SPLIT_REQUESTED,
      APP_COMMAND_STACK_DISMISS_REQUESTED,
      APP_COMMAND_STACK_UPGRADE_REQUESTED,
      APP_UI_ADVENTURE_MAP_COVERED,
      APP_UI_ADVENTURE_MAP_UNCOVERED,
      APP_UI_HERO_SCREEN_OPEN_REQUESTED
    ]
  }
)
