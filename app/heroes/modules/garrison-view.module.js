import { APP_UI_ADVENTURE_MAP_COVERED, APP_UI_ADVENTURE_MAP_UNCOVERED } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_GARRISON_LEAVE_REQUESTED,
  APP_COMMAND_GARRISON_STACK_MOVE_REQUESTED,
  APP_COMMAND_GARRISON_STACK_SPLIT_REQUESTED,
  APP_COMMAND_STACK_DISMISS_REQUESTED,
  APP_UI_GARRISON_UPDATED
} from '../events.js'
import { createArmyRearranging } from '../presentation/army-rearranging.js'
import {
  openCreatureDialog,
  renderCreatureWindow,
  showCreatureWindowUnder
} from '../presentation/creature-window.js'
import { renderArmyStack } from '../presentation/hero-box.js'
import { showHeroPortrait } from '../presentation/hero-portrait.js'
import { createPlayerFlag } from '../presentation/player-flag.js'

const SELECT_TEXT = { garrison: 'Move %s', hero: 'Move %s' }

const PLACES = {
  GARRISON: { title: 'Garrison', armyLabel: 'Garrison' },
  MINE: { title: 'Leave Guards', armyLabel: 'Guards' }
}

function armySlotAt(target) {
  return target?.closest?.('.garrison-window__slots > .army-slot') ?? null
}

function slotPosition(slot) {
  const list = slot.parentElement
  return { army: list.dataset.army, slot: [...list.children].indexOf(slot) }
}

export const registerGarrisonViewModule = defineModule(
  ({ emit, env }) => {
    const document = env.document
    const gameShell = document?.querySelector('.game-shell')
    let backdrop = null
    let view = null
    let rearranging = null
    let stackDialog = null
    let creaturePopup = null

    function part(selector) {
      return backdrop.querySelector(selector)
    }

    function showStatus(text) {
      part('.garrison-window__status').textContent = text
    }

    function dismissRequestFor({ army, slot }) {
      if (army === 'garrison') {
        return view.creaturesStay ? null : { garrisonId: view.entityId, slot }
      }
      return view.hero.canDismiss ? { heroId: view.hero.id, slot } : null
    }

    function openStackDialog(position) {
      const shown = view.creatureWindows[position.army][position.slot]
      if (!shown) {
        return
      }
      const request = dismissRequestFor(position)
      stackDialog = openCreatureDialog({
        document,
        container: gameShell,
        view: shown,
        onDismiss: request ? () => emit(APP_COMMAND_STACK_DISMISS_REQUESTED, request) : null,
        onClose: () => {
          stackDialog = null
        }
      })
    }

    function closeStackDialog() {
      stackDialog?.close()
      stackDialog = null
    }

    function openCreaturePopup(slot) {
      closeCreaturePopup()
      const position = slotPosition(slot)
      const shown = view.creatureWindows[position.army][position.slot]
      if (shown) {
        creaturePopup = renderCreatureWindow(document, shown)
        showCreatureWindowUnder(gameShell, slot, creaturePopup)
      }
    }

    function closeCreaturePopup() {
      creaturePopup?.remove()
      creaturePopup = null
    }

    function fillSlots(armyName, army) {
      const slots = part(`[data-army="${armyName}"]`).children
      for (const [index, slot] of [...slots].entries()) {
        const stack = army[index]
        slot.replaceChildren(...(stack ? [renderArmyStack(document, stack)] : []))
      }
    }

    function showOwnerFlag() {
      const crest = createPlayerFlag(document, view.owner)
      crest.classList.add('garrison-window__crest')
      part('.garrison-window__crest').replaceWith(crest)
    }

    function render() {
      if (!view.creaturesStay) {
        showOwnerFlag()
      }
      const portrait = part('.garrison-window__portrait')
      portrait.setAttribute('aria-label', `${view.hero.name} portrait`)
      showHeroPortrait(portrait, view.hero.name)
      fillSlots('garrison', view.garrison)
      fillSlots('hero', view.hero.army)
      rearranging.showArmies({
        garrison: view.garrison,
        hero: view.hero.army,
        creaturesStay: view.creaturesStay
      })
    }

    function showPlace() {
      const { title, armyLabel } = PLACES[view.kind]
      part('.garrison-window').setAttribute('aria-label', title)
      part('.garrison-window__title').textContent = title
      part('[data-army="garrison"]').setAttribute('aria-label', armyLabel)
      for (const picture of backdrop.querySelectorAll('.garrison-window__picture')) {
        if (picture.dataset.kind !== view.kind) {
          picture.remove()
        }
      }
    }

    function open() {
      backdrop = document
        .getElementById('garrison-window-template')
        .content.firstElementChild.cloneNode(true)
      showPlace()
      gameShell.append(backdrop)
      rearranging = createArmyRearranging({
        document,
        container: backdrop,
        slotLists: backdrop.querySelectorAll('.garrison-window__slots'),
        splitButton: part('.garrison-window__split'),
        selectText: SELECT_TEXT,
        showStatus,
        onMove: (move) => emit(APP_COMMAND_GARRISON_STACK_MOVE_REQUESTED, move),
        onSplit: (split) => emit(APP_COMMAND_GARRISON_STACK_SPLIT_REQUESTED, split),
        onView: openStackDialog
      })
      part('.garrison-window').focus()
      emit(APP_UI_ADVENTURE_MAP_COVERED, {})
    }

    function show(detail) {
      if (!gameShell) {
        return
      }
      view = detail
      closeStackDialog()
      if (!backdrop) {
        open()
      }
      render()
    }

    function remove() {
      closeStackDialog()
      closeCreaturePopup()
      backdrop?.remove()
      backdrop = null
      rearranging = null
    }

    function close() {
      remove()
      emit(APP_COMMAND_GARRISON_LEAVE_REQUESTED, {})
      emit(APP_UI_ADVENTURE_MAP_UNCOVERED, {})
    }

    function onClick(event) {
      if (!backdrop?.contains(event.target)) {
        return
      }
      event.stopPropagation()
      const slot = armySlotAt(event.target)
      if (slot) {
        rearranging.clickSlot(slot, event)
      } else if (event.target.closest('.garrison-window__split')) {
        rearranging.toggleSplitMode()
      } else if (event.target.closest('.garrison-window__ok')) {
        close()
      }
    }

    function onMouseOver(event) {
      if (!backdrop?.contains(event.target)) {
        return
      }
      const slot = armySlotAt(event.target)
      if (slot) {
        rearranging.hoverSlot(slot)
      } else {
        showStatus(event.target.closest('[data-status]')?.dataset.status ?? '')
      }
    }

    function onMouseOut(event) {
      const slot = armySlotAt(event.target)
      if (slot && backdrop?.contains(slot) && armySlotAt(event.relatedTarget) !== slot) {
        rearranging.leaveSlot()
      }
    }

    function onPointerDown(event) {
      const slot = armySlotAt(event.target)
      if (event.button === 2 && slot && backdrop?.contains(slot)) {
        openCreaturePopup(slot)
      }
    }

    function onContextMenu(event) {
      if (backdrop?.contains(event.target)) {
        event.preventDefault()
      }
    }

    return {
      subscriptions: [{ type: APP_UI_GARRISON_UPDATED, handler: (event) => show(event.detail) }],
      domSubscriptions: [
        { target: gameShell, type: 'click', handler: onClick },
        { target: gameShell, type: 'mouseover', handler: onMouseOver },
        { target: gameShell, type: 'mouseout', handler: onMouseOut },
        { target: gameShell, type: 'pointerdown', handler: onPointerDown },
        { target: gameShell, type: 'contextmenu', handler: onContextMenu },
        { target: env.window, type: 'pointerup', handler: closeCreaturePopup },
        { target: env.window, type: 'pointercancel', handler: closeCreaturePopup }
      ],
      dispose: remove
    }
  },
  {
    id: 'garrison-view',
    phase: 'view',
    consumes: [APP_UI_GARRISON_UPDATED],
    produces: [
      APP_COMMAND_GARRISON_LEAVE_REQUESTED,
      APP_COMMAND_GARRISON_STACK_MOVE_REQUESTED,
      APP_COMMAND_GARRISON_STACK_SPLIT_REQUESTED,
      APP_COMMAND_STACK_DISMISS_REQUESTED,
      APP_UI_ADVENTURE_MAP_COVERED,
      APP_UI_ADVENTURE_MAP_UNCOVERED
    ]
  }
)
