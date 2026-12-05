import {
  APP_COMMAND_SKELETON_TRANSFORMER_OPEN_REQUESTED,
  APP_COMMAND_SKELETON_TRANSFORMER_REQUESTED,
  APP_FACT_TOWN_LEFT,
  APP_UI_ADVENTURE_MAP_COVERED,
  APP_UI_ADVENTURE_MAP_UNCOVERED,
  APP_UI_SKELETON_TRANSFORMER_OPENED,
  APP_UI_TOWN_UPDATED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'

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

    function renderStack({ slot, name, count }) {
      const item = document.createElement('li')
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'skeleton-transformer__stack'
      button.dataset.slot = String(slot)
      button.textContent = `${name} ${count}`
      item.append(button)
      return item
    }

    function render() {
      const inArea = (isInTransformer) =>
        offer.stacks
          .filter(({ slot }) => inTransformer.has(slot) === isInTransformer)
          .map(renderStack)
      part('[data-transformer-area="holding"]').replaceChildren(...inArea(false))
      part('[data-transformer-area="transformer"]').replaceChildren(...inArea(true))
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
