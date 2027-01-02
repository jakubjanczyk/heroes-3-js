import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_TOWN_BUILD_REQUESTED,
  APP_COMMAND_TOWN_HALL_OPEN_REQUESTED,
  APP_FACT_TOWN_BUILDING_BUILT,
  APP_FACT_TOWN_LEFT,
  APP_UI_TOWN_HALL_OPENED,
  APP_UI_TOWN_UPDATED
} from '../events.js'
import { showBuildingArt } from '../presentation/building-picture.js'

const STATUS_TEXT = {
  built: () => 'Built',
  buildable: () => 'Can be built',
  missingRequirements: () => 'Requirements not met',
  builtToday: () => 'Already built here today',
  needsWater: () => 'Needs water nearby',
  onePerPlayer: (buildingName) => `Only one ${buildingName} per player`,
  notEnoughResources: () => 'Not enough resources'
}

function statusText(slot) {
  return STATUS_TEXT[slot.status]?.(slot.name) ?? ''
}

// Under a building's name: what it still needs, or why it cannot be built.
function buildingNote(slot) {
  if (slot.missingRequirements.length > 0) {
    return `Requires: ${slot.missingRequirements.join(', ')}`
  }

  return slot.status === 'buildable' ? '' : statusText(slot)
}

// The Hall opens from the town screen's Hall icon or the hall on its picture. Picking a building opens its window, and
// building closes the Hall, back to the town screen.
export const registerTownHallViewModule = defineModule(
  ({ emit, env }) => {
    const document = env.document
    const gameShell = document?.querySelector('.game-shell')
    let town = null
    let hall = null
    let buildingWindow = null
    let openBuildingId = null
    let buildingPopup = null

    function cloneTemplate(id) {
      return document.importNode(document.getElementById(id).content.firstElementChild, true)
    }

    function renderSlot(slot) {
      const item = cloneTemplate('town-hall-slot-template')
      item.classList.add(`town-hall__slot--${slot.status}`)
      const building = item.querySelector('.town-hall__building')
      building.dataset.buildingId = slot.buildingId
      showBuildingArt(item.querySelector('.town-hall__picture'), town.townType, slot.buildingId)
      building.title = statusText(slot)
      item.querySelector('.town-hall__name').textContent = slot.name
      const status = item.querySelector('.town-hall__status')
      status.id = `town-hall-status-${slot.buildingId}`
      status.textContent = statusText(slot)
      building.setAttribute('aria-describedby', status.id)
      return item
    }

    function renderRow(row) {
      const list = document.createElement('ul')
      list.className = 'town-hall__row'
      list.append(...row.map(renderSlot))
      return list
    }

    // A resource the player is short of shows in red, and says so to a screen reader.
    function renderCostItem({ resource, amount, isShort }) {
      const item = document.createElement('li')
      item.textContent = `${amount} ${resource}`
      if (isShort) {
        item.classList.add('building-window__cost-item--short')
        const note = document.createElement('span')
        note.className = 'visually-hidden'
        note.textContent = ' (not enough)'
        item.append(note)
      }
      return item
    }

    function slotOf(buildingId) {
      return town.hall.rows.flat().find((slot) => slot.buildingId === buildingId)
    }

    function fillBuildingWindow(window, slot) {
      window.setAttribute('aria-label', slot.name)
      showBuildingArt(
        window.querySelector('.building-window__picture'),
        town.townType,
        slot.buildingId
      )
      window.querySelector('.building-window__name').textContent = slot.name
      window.querySelector('.building-window__description').textContent = slot.description
      window.querySelector('.building-window__note').textContent = buildingNote(slot)
      window
        .querySelector('.building-window__cost')
        .replaceChildren(...slot.cost.map(renderCostItem))
    }

    function renderBuildingWindow() {
      const slot = slotOf(openBuildingId)
      if (!slot) {
        closeBuildingWindow()
        return
      }

      fillBuildingWindow(buildingWindow, slot)
      buildingWindow.querySelector('[data-building-action="build"]').disabled =
        slot.status !== 'buildable'
    }

    // Holding the right button on a slot shows its window without the buttons, until released.
    function openBuildingPopup(buildingId) {
      const slot = slotOf(buildingId)
      if (!slot) {
        return
      }
      closeBuildingPopup()
      buildingPopup = cloneTemplate('building-window-template')
      buildingPopup.setAttribute('role', 'tooltip')
      buildingPopup.removeAttribute('aria-modal')
      buildingPopup.classList.add('building-window--popup')
      buildingPopup.querySelector('.building-window__buttons').remove()
      fillBuildingWindow(buildingPopup, slot)
      hall.querySelector('.town-hall').append(buildingPopup)
    }

    function closeBuildingPopup() {
      buildingPopup?.remove()
      buildingPopup = null
    }

    function onPointerDown(event) {
      const slot = event.target.closest?.('.town-hall__building')
      if (event.button === 2 && slot && hall?.contains(slot)) {
        openBuildingPopup(slot.dataset.buildingId)
      }
    }

    function onContextMenu(event) {
      if (hall?.contains(event.target)) {
        event.preventDefault()
      }
    }

    function renderHall() {
      hall.querySelector('.town-hall__title').textContent = town.hall.title
      hall.querySelector('.town-hall__rows').replaceChildren(...town.hall.rows.map(renderRow))
      if (buildingWindow) {
        renderBuildingWindow()
      }
    }

    function openHall() {
      const townScreen = gameShell.querySelector('.town-screen')
      if (!town || !townScreen || hall) {
        return
      }

      hall = cloneTemplate('town-hall-template')
      townScreen.append(hall)
      renderHall()
    }

    function openBuildingWindow(buildingId) {
      openBuildingId = buildingId
      if (!buildingWindow) {
        buildingWindow = cloneTemplate('building-window-template')
        hall.querySelector('.town-hall').append(buildingWindow)
      }
      renderBuildingWindow()
    }

    function closeBuildingWindow() {
      buildingWindow?.remove()
      buildingWindow = null
      openBuildingId = null
    }

    function closeHall() {
      closeBuildingPopup()
      closeBuildingWindow()
      hall?.remove()
      hall = null
    }

    function onTownUpdated(update) {
      if (update.entityId !== town?.entityId) {
        closeHall()
      }

      town = update
      if (hall) {
        renderHall()
      }
    }

    function onClick(event) {
      const { target } = event
      if (target.closest('[data-town-action="hall"]')) {
        emit(APP_COMMAND_TOWN_HALL_OPEN_REQUESTED, { entityId: town.entityId })
      } else if (target.closest('[data-hall-action="close"]')) {
        closeHall()
      } else if (target.closest('[data-building-action="build"]')) {
        emit(APP_COMMAND_TOWN_BUILD_REQUESTED, {
          entityId: town.entityId,
          buildingId: openBuildingId
        })
      } else if (target.closest('[data-building-action="cancel"]')) {
        closeBuildingWindow()
      } else if (target.closest('.town-hall__building')) {
        openBuildingWindow(target.closest('.town-hall__building').dataset.buildingId)
      }
    }

    return {
      subscriptions: [
        { type: APP_UI_TOWN_UPDATED, handler: (event) => onTownUpdated(event.detail) },
        { type: APP_FACT_TOWN_BUILDING_BUILT, handler: closeHall },
        { type: APP_UI_TOWN_HALL_OPENED, handler: openHall },
        {
          type: APP_FACT_TOWN_LEFT,
          handler: () => {
            closeHall()
            town = null
          }
        }
      ],
      domSubscriptions: [
        { target: gameShell, type: 'click', handler: onClick },
        { target: gameShell, type: 'pointerdown', handler: onPointerDown },
        { target: gameShell, type: 'contextmenu', handler: onContextMenu },
        { target: env.window, type: 'pointerup', handler: closeBuildingPopup },
        { target: env.window, type: 'pointercancel', handler: closeBuildingPopup }
      ],
      dispose: closeHall
    }
  },
  {
    id: 'town-hall-view',
    phase: 'view',
    consumes: [
      APP_UI_TOWN_UPDATED,
      APP_UI_TOWN_HALL_OPENED,
      APP_FACT_TOWN_BUILDING_BUILT,
      APP_FACT_TOWN_LEFT
    ],
    produces: [APP_COMMAND_TOWN_BUILD_REQUESTED, APP_COMMAND_TOWN_HALL_OPEN_REQUESTED]
  }
)
