import { ALTAR_CAPACITY } from '../../../game/heroes/altar-of-sacrifice.js'
import {
  APP_UI_ADVENTURE_MAP_COVERED,
  APP_UI_ADVENTURE_MAP_UNCOVERED,
  APP_UI_NOTICE_OPENED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_ALTAR_SACRIFICE_REQUESTED,
  APP_COMMAND_MARKETPLACE_OPEN_REQUESTED,
  APP_FACT_HERO_SECONDARY_SKILL_LEARNED,
  APP_UI_ALTAR_UPDATED
} from '../events.js'
import { renderDescriptionPopup } from '../presentation/artifacts.js'
import { showCreatureWindowUnder } from '../presentation/creature-window.js'
import { createHoldPopup } from '../presentation/hold-popup.js'

const CANNOT_SACRIFICE = 'You cannot sacrifice that'

export const registerAltarOfSacrificeViewModule = defineModule(
  ({ emit, env, config }) => {
    const document = env.document
    const gameShell = document?.querySelector('.game-shell')
    let backdrop = null
    let popup = null
    let view = null
    let placed = []
    const holdPopup = createHoldPopup({
      window: env.window,
      longPressMs: config?.longPressMs ?? 500,
      open: openPopup,
      close: closePopup
    })

    const part = (name) => backdrop.querySelector(`[data-altar="${name}"]`)

    function artifactItem(artifact) {
      const item = document.createElement('li')
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'altar__artifact'
      button.dataset.artifactIndex = String(view.artifacts.indexOf(artifact))
      const name = document.createElement('span')
      name.className = 'altar__artifact-name'
      name.textContent = artifact.name
      const experience = document.createElement('span')
      experience.textContent = artifact.experience ? `${artifact.experience} exp` : ''
      button.setAttribute(
        'aria-label',
        [artifact.name, experience.textContent].filter(Boolean).join(', ')
      )
      button.append(name, experience)
      item.append(button)
      return item
    }

    function emptyPlace() {
      const item = document.createElement('li')
      item.className = 'altar__artifact altar__artifact--empty'
      item.setAttribute('aria-hidden', 'true')
      return item
    }

    function render() {
      const total = placed.reduce((sum, { experience }) => sum + experience, 0)
      const heroTitle = `${view.heroName}'s Artifacts`
      part('hero-title').textContent = heroTitle
      part('hero').setAttribute('aria-label', heroTitle)
      part('hero').replaceChildren(
        ...view.artifacts.filter((artifact) => !placed.includes(artifact)).map(artifactItem)
      )
      part('altar').replaceChildren(
        ...placed.map(artifactItem),
        ...Array.from({ length: ALTAR_CAPACITY - placed.length }, emptyPlace)
      )
      part('next-level').textContent = String(view.experienceToNextLevel)
      part('total').textContent = String(total)
      backdrop.querySelector('[data-altar-action="sacrifice"]').disabled = placed.length === 0
    }

    function open(detail) {
      if (!gameShell) {
        return
      }
      view = detail
      placed = []
      if (!backdrop) {
        backdrop = document
          .getElementById('altar-of-sacrifice-template')
          .content.firstElementChild.cloneNode(true)
        for (const { type, handler, options } of holdPopup.subscriptionsOn(backdrop)) {
          backdrop.addEventListener(type, handler, options)
        }
        gameShell.append(backdrop)
        backdrop.querySelector('.altar').focus()
        emit(APP_UI_ADVENTURE_MAP_COVERED, {})
      }
      render()
    }

    function close() {
      holdPopup.release()
      backdrop.remove()
      backdrop = null
      view = null
      emit(APP_UI_ADVENTURE_MAP_UNCOVERED, {})
    }

    function place(artifacts) {
      const added = artifacts.filter(
        (artifact) => artifact.experience && !placed.includes(artifact)
      )
      placed = [...placed, ...added].slice(0, ALTAR_CAPACITY)
      render()
    }

    function move(artifact) {
      if (placed.includes(artifact)) {
        placed = placed.filter((candidate) => candidate !== artifact)
        render()
      } else if (artifact.experience) {
        place([artifact])
      } else {
        emit(APP_UI_NOTICE_OPENED, { title: null, message: CANNOT_SACRIFICE })
      }
    }

    const actions = {
      all: () => place(view.artifacts),
      backpack: () => place(view.artifacts.filter((artifact) => !artifact.place.slot)),
      sacrifice: () =>
        emit(APP_COMMAND_ALTAR_SACRIFICE_REQUESTED, {
          entityId: view.entityId,
          places: placed.map((artifact) => artifact.place)
        }),
      done: close
    }

    function artifactAt(target) {
      const button = backdrop?.contains(target) && target.closest('[data-artifact-index]')
      return button ? view.artifacts[Number(button.dataset.artifactIndex)] : null
    }

    function onClick(event) {
      if (!backdrop?.contains(event.target)) {
        return
      }
      event.stopPropagation()
      const artifact = artifactAt(event.target)
      const action = event.target.closest('[data-altar-action]')?.dataset.altarAction
      if (artifact) {
        move(artifact)
      } else if (action) {
        actions[action]()
      }
    }

    function openPopup(target) {
      const artifact = artifactAt(target)
      if (!artifact) {
        return false
      }
      closePopup()
      popup = renderDescriptionPopup(document, {
        title: artifact.name,
        description: artifact.description
      })
      showCreatureWindowUnder(gameShell, target.closest('[data-artifact-index]'), popup)
      return true
    }

    function closePopup() {
      popup?.remove()
      popup = null
    }

    return {
      subscriptions: [
        { type: APP_UI_ALTAR_UPDATED, handler: (event) => open(event.detail) },
        {
          // Learning raises what every artifact gives.
          type: APP_FACT_HERO_SECONDARY_SKILL_LEARNED,
          handler: () => {
            if (view) {
              emit(APP_COMMAND_MARKETPLACE_OPEN_REQUESTED, { entityId: view.entityId })
            }
          }
        }
      ],
      domSubscriptions: [
        { target: gameShell, type: 'click', handler: onClick },
        ...holdPopup.windowSubscriptions
      ],
      dispose: () => {
        holdPopup.release()
        backdrop?.remove()
        backdrop = null
      }
    }
  },
  {
    id: 'altar-of-sacrifice-view',
    phase: 'view',
    consumes: [APP_UI_ALTAR_UPDATED, APP_FACT_HERO_SECONDARY_SKILL_LEARNED],
    produces: [
      APP_COMMAND_ALTAR_SACRIFICE_REQUESTED,
      APP_COMMAND_MARKETPLACE_OPEN_REQUESTED,
      APP_UI_ADVENTURE_MAP_COVERED,
      APP_UI_ADVENTURE_MAP_UNCOVERED,
      APP_UI_NOTICE_OPENED
    ]
  }
)
