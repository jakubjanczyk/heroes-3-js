import { APP_UI_ADVENTURE_MAP_COVERED, APP_UI_ADVENTURE_MAP_UNCOVERED } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_SKELETON_TRANSFORMER_OPEN_REQUESTED,
  APP_COMMAND_SKELETON_TRANSFORMER_REQUESTED,
  APP_FACT_TOWN_LEFT,
  APP_UI_SKELETON_TRANSFORMER_OPENED,
  APP_UI_TOWN_UPDATED
} from '../events.js'
import { renderArmyStack } from '../presentation/hero-box.js'

const ARMY_SLOTS = 7

export const registerSkeletonTransformerViewModule = defineModule(
  ({ emit, env }) => {
    const document = env.document
    const gameShell = document?.querySelector('.game-shell')
    let backdrop = null
    let offer = null
    let inTransformer = new Set()
    let openTownId = null

    function part(selector) {
      return backdrop.querySelector(selector)
    }

    function renderStack(slot, name, count) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'army-slot skeleton-transformer__stack'
      button.dataset.slot = String(slot)
      button.setAttribute('aria-label', `${name} ${count}`)
      button.append(renderArmyStack(document, { name, count }))
      return button
    }

    function renderSlot(slot, isInTransformer) {
      const item = document.createElement('li')
      item.className = 'skeleton-transformer__slot'
      const stack = offer.stacks.find((candidate) => candidate.slot === slot)
      if (stack && inTransformer.has(slot) === isInTransformer) {
        const name = isInTransformer ? stack.becomes : stack.name
        item.append(renderStack(slot, name, stack.count))
      }
      return item
    }

    function renderArea(isInTransformer) {
      return Array.from({ length: ARMY_SLOTS }, (_, slot) => renderSlot(slot, isInTransformer))
    }

    function render() {
      part('[data-transformer-area="holding"]').replaceChildren(...renderArea(false))
      part('[data-transformer-area="transformer"]').replaceChildren(...renderArea(true))
      part('[data-transformer-action="convert"]').disabled = inTransformer.size === 0
    }

    function open(detail) {
      if (!gameShell) {
        return
      }
      offer = detail
      inTransformer = new Set()
      if (!backdrop) {
        backdrop = document
          .getElementById('skeleton-transformer-template')
          .content.firstElementChild.cloneNode(true)
        gameShell.append(backdrop)
        part('.skeleton-transformer').focus()
        emit(APP_UI_ADVENTURE_MAP_COVERED, {})
      }
      render()
    }

    function close() {
      backdrop?.remove()
      backdrop = null
      emit(APP_UI_ADVENTURE_MAP_UNCOVERED, {})
    }

    function toggle(slot) {
      if (inTransformer.has(slot)) {
        inTransformer.delete(slot)
      } else {
        inTransformer.add(slot)
      }
      render()
    }

    function convert() {
      if (inTransformer.size === 0) {
        return
      }
      emit(APP_COMMAND_SKELETON_TRANSFORMER_REQUESTED, {
        townId: offer.townId,
        heroId: offer.heroId,
        slots: [...inTransformer]
      })
    }

    function act(action) {
      if (action === 'move-all') {
        inTransformer = new Set(offer.stacks.map(({ slot }) => slot))
        render()
      } else if (action === 'convert') {
        convert()
      } else if (action === 'cancel') {
        close()
      }
    }

    function onClick(event) {
      if (openTownId && event.target.closest('[data-town-action="skeleton-transformer"]')) {
        emit(APP_COMMAND_SKELETON_TRANSFORMER_OPEN_REQUESTED, { entityId: openTownId })
        return
      }
      if (!backdrop?.contains(event.target)) {
        return
      }
      event.stopPropagation()
      const stack = event.target.closest('.skeleton-transformer__stack')
      if (stack) {
        toggle(Number(stack.dataset.slot))
        return
      }
      act(event.target.closest('[data-transformer-action]')?.dataset.transformerAction)
    }

    function onKeyDown(event) {
      if (!backdrop) {
        return
      }
      if (event.key === 'Escape') {
        event.stopPropagation()
        close()
      } else if (event.key === 'Enter') {
        event.stopPropagation()
        convert()
      }
    }

    return {
      subscriptions: [
        { type: APP_UI_SKELETON_TRANSFORMER_OPENED, handler: (event) => open(event.detail) },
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
        { target: env.window, type: 'keydown', handler: onKeyDown }
      ],
      dispose: () => {
        backdrop?.remove()
        backdrop = null
      }
    }
  },
  {
    id: 'skeleton-transformer-view',
    phase: 'view',
    consumes: [APP_UI_SKELETON_TRANSFORMER_OPENED, APP_UI_TOWN_UPDATED, APP_FACT_TOWN_LEFT],
    produces: [
      APP_UI_ADVENTURE_MAP_COVERED,
      APP_UI_ADVENTURE_MAP_UNCOVERED,
      APP_COMMAND_SKELETON_TRANSFORMER_OPEN_REQUESTED,
      APP_COMMAND_SKELETON_TRANSFORMER_REQUESTED
    ]
  }
)
