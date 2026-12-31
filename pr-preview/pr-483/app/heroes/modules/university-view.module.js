import { APP_UI_ADVENTURE_MAP_COVERED, APP_UI_ADVENTURE_MAP_UNCOVERED } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_UNIVERSITY_LEARN_REQUESTED,
  APP_COMMAND_UNIVERSITY_OPEN_REQUESTED,
  APP_FACT_TOWN_LEFT,
  APP_UI_TOWN_UPDATED,
  APP_UI_UNIVERSITY_UPDATED
} from '../events.js'
import { renderDescriptionPopup } from '../presentation/artifacts.js'
import { renderSecondarySkillIcon } from '../presentation/secondary-skill-icon.js'

const LABEL_BY_STATE = Object.freeze({
  known: 'known',
  banned: 'cannot learn',
  full: 'cannot learn',
  learnable: 'can learn'
})

const STATUS_BY_STATE = Object.freeze({
  known: () => 'Your hero already knows this skill.',
  banned: () => 'Your hero cannot learn this skill.',
  full: () => 'Your hero cannot learn any more skills.',
  learnable: (skill) => `Purchase ${skill.title}`
})

function tuitionText(skill, cost) {
  return `With a subtle smile and a raised eyebrow, the clerk informs you, "Tuition for learning ${skill.title} is ${cost} gold."`
}

export const registerUniversityViewModule = defineModule(
  ({ emit, env }) => {
    const document = env.document
    const gameShell = document?.querySelector('.game-shell')
    let backdrop = null
    let confirm = null
    let popup = null
    let view = null
    let openTownId = null

    function part(root, selector) {
      return root.querySelector(selector)
    }

    function element(tag, className, text = '') {
      const node = document.createElement(tag)
      node.className = className
      node.textContent = text
      return node
    }

    function renderSkill(skill) {
      const item = element('li', 'university__slot')
      const button = element('button', `university__skill university__skill--${skill.state}`)
      button.type = 'button'
      button.dataset.skill = skill.skill
      button.dataset.statusText = STATUS_BY_STATE[skill.state](skill)
      button.setAttribute('aria-label', `${skill.name}, ${LABEL_BY_STATE[skill.state]}`)
      button.append(
        element('span', 'university__name', skill.name),
        renderSecondarySkillIcon(document, skill),
        element('span', 'university__level', 'Basic')
      )
      item.append(button)
      return item
    }

    function skillOf(skillId) {
      return view.skills.find((skill) => skill.skill === skillId)
    }

    function render() {
      part(backdrop, '.university__title').textContent = view.title
      part(backdrop, '.university').setAttribute('aria-label', view.title)
      part(backdrop, '[data-university="skills"]').replaceChildren(...view.skills.map(renderSkill))
    }

    function open(detail) {
      if (!gameShell) {
        return
      }
      view = detail
      closeConfirm()
      if (!backdrop) {
        backdrop = document
          .getElementById('university-template')
          .content.firstElementChild.cloneNode(true)
        gameShell.append(backdrop)
        part(backdrop, '.university').focus()
        emit(APP_UI_ADVENTURE_MAP_COVERED, {})
      }
      render()
    }

    function close() {
      if (!backdrop) {
        return
      }
      closeConfirm()
      backdrop.remove()
      backdrop = null
      view = null
      emit(APP_UI_ADVENTURE_MAP_UNCOVERED, {})
    }

    function openConfirm(skill) {
      confirm = document
        .getElementById('university-confirm-template')
        .content.firstElementChild.cloneNode(true)
      confirm.setAttribute('aria-label', skill.title)
      confirm.dataset.skill = skill.skill
      part(confirm, '[data-university-confirm="picture"]').append(
        renderSecondarySkillIcon(document, skill)
      )
      part(confirm, '[data-university-confirm="name"]').textContent = skill.name
      part(confirm, '[data-university-confirm="cost"]').textContent = String(view.cost)
      part(confirm, '[data-university-confirm="speech"]').textContent = tuitionText(
        skill,
        view.cost
      )
      const purchase = part(confirm, '[data-university-confirm="purchase"]')
      purchase.disabled = !view.canAfford
      purchase.title = `Purchase ${skill.title}`
      backdrop.append(confirm)
      confirm.focus()
    }

    function closeConfirm() {
      confirm?.remove()
      confirm = null
    }

    function purchase() {
      if (!confirm || !view.canAfford) {
        return
      }
      emit(APP_COMMAND_UNIVERSITY_LEARN_REQUESTED, {
        entityId: view.entityId,
        heroId: view.heroId,
        skill: confirm.dataset.skill
      })
    }

    function onConfirmClick(event) {
      if (event.target.closest('[data-university-confirm="purchase"]')) {
        purchase()
      } else if (event.target.closest('[data-university-confirm="cancel"]')) {
        closeConfirm()
      }
    }

    function onUniversityClick(event) {
      const skillButton = event.target.closest('.university__skill')
      const skill = skillButton && skillOf(skillButton.dataset.skill)
      if (skill?.state === 'learnable') {
        openConfirm(skill)
      } else if (event.target.closest('[data-university="ok"]')) {
        close()
      }
    }

    function onClick(event) {
      if (!backdrop && openTownId && event.target.closest('[data-town-action="university"]')) {
        emit(APP_COMMAND_UNIVERSITY_OPEN_REQUESTED, { entityId: openTownId })
        return
      }
      if (!backdrop?.contains(event.target)) {
        return
      }
      event.stopPropagation()
      if (confirm) {
        onConfirmClick(event)
      } else {
        onUniversityClick(event)
      }
    }

    function onMouseOver(event) {
      if (backdrop?.contains(event.target)) {
        part(backdrop, '.university__status').textContent =
          event.target.closest('[data-status-text]')?.dataset.statusText ?? ''
      }
    }

    function openPopup(event) {
      const skillButton = backdrop?.contains(event.target)
        ? event.target.closest('.university__skill, [data-university-confirm="picture"]')
        : null
      if (event.button !== 2 || !skillButton) {
        return
      }
      const skill = skillOf(skillButton.dataset.skill ?? confirm?.dataset.skill)
      closePopup()
      popup = renderDescriptionPopup(document, skill)
      gameShell.append(popup)
    }

    function closePopup() {
      popup?.remove()
      popup = null
    }

    function onContextMenu(event) {
      if (backdrop?.contains(event.target)) {
        event.preventDefault()
      }
    }

    function onKeyDown(event) {
      if (!backdrop) {
        return
      }
      event.stopPropagation()
      if (confirm && event.key === 'Escape') {
        closeConfirm()
      } else if (confirm && event.key === 'Enter') {
        purchase()
      } else if (event.key === 'Escape' || event.key === 'Enter') {
        close()
      }
    }

    return {
      subscriptions: [
        { type: APP_UI_UNIVERSITY_UPDATED, handler: (event) => open(event.detail) },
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
        { target: gameShell, type: 'mouseover', handler: onMouseOver },
        { target: gameShell, type: 'pointerdown', handler: openPopup },
        { target: gameShell, type: 'contextmenu', handler: onContextMenu },
        { target: env.window, type: 'pointerup', handler: closePopup },
        { target: env.window, type: 'pointercancel', handler: closePopup },
        { target: env.window, type: 'keydown', handler: onKeyDown }
      ],
      dispose: () => {
        closePopup()
        backdrop?.remove()
        backdrop = null
      }
    }
  },
  {
    id: 'university-view',
    phase: 'view',
    consumes: [APP_UI_UNIVERSITY_UPDATED, APP_UI_TOWN_UPDATED, APP_FACT_TOWN_LEFT],
    produces: [
      APP_UI_ADVENTURE_MAP_COVERED,
      APP_UI_ADVENTURE_MAP_UNCOVERED,
      APP_COMMAND_UNIVERSITY_OPEN_REQUESTED,
      APP_COMMAND_UNIVERSITY_LEARN_REQUESTED
    ]
  }
)
