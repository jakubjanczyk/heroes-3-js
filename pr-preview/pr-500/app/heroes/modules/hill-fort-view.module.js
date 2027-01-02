import { APP_UI_ADVENTURE_MAP_COVERED, APP_UI_ADVENTURE_MAP_UNCOVERED } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import { APP_COMMAND_HILL_FORT_UPGRADE_REQUESTED, APP_UI_HILL_FORT_UPDATED } from '../events.js'
import { renderArmyStack } from '../presentation/hero-box.js'
import { showHeroPortrait } from '../presentation/hero-portrait.js'

const ARMY_SLOTS = 7
const COST_BOXES = 2

export const registerHillFortViewModule = defineModule(
  ({ emit, env }) => {
    const document = env.document
    const gameShell = document?.querySelector('.game-shell')
    let backdrop = null
    let view = null

    function part(selector) {
      return backdrop.querySelector(selector)
    }

    function element(tag, className, text = '') {
      const node = document.createElement(tag)
      node.className = className
      node.textContent = text
      return node
    }

    function costBox(line) {
      const box = element('li', 'hill-fort__cost')
      if (!line) {
        return box
      }
      const isFree = line.amount === 0
      box.setAttribute('aria-label', isFree ? 'Free' : `${line.name} ${line.amount}`)
      box.dataset.resource = line.resource
      const icon = element('span', 'resource-icon')
      icon.setAttribute('aria-hidden', 'true')
      icon.title = line.name
      box.append(icon, element('span', 'hill-fort__amount', isFree ? 'Free' : String(line.amount)))
      return box
    }

    function renderStack(stack) {
      const item = element('li', 'army-slot hill-fort__stack')
      if (stack) {
        item.append(renderArmyStack(document, { name: stack.name, count: stack.count }))
      }
      return item
    }

    function renderCosts(stack) {
      const item = element('li', 'hill-fort__costs')
      const boxes = element('ul', 'hill-fort__cost-boxes')
      const lines = stack?.cost ?? []
      boxes.append(...Array.from({ length: COST_BOXES }, (_, index) => costBox(lines[index])))
      item.append(boxes)
      return item
    }

    function upgradeText(stack) {
      return stack ? `Upgrade ${stack.count === 1 ? stack.singularName : stack.name}.` : ''
    }

    function renderButton(stack, slot) {
      const item = element('li', 'hill-fort__button-slot')
      const button = element('button', 'hill-fort__upgrade')
      button.type = 'button'
      button.dataset.slot = String(slot)
      const isUpgraded = Boolean(stack) && !stack.cost
      button.classList.toggle('hill-fort__upgrade--done', isUpgraded)
      button.setAttribute('aria-label', isUpgraded ? 'Upgraded' : 'Upgrade')
      button.dataset.statusText = isUpgraded ? '' : upgradeText(stack)
      button.disabled = !stack || isUpgraded
      button.append(isUpgraded ? checkMark() : arrows(1))
      item.append(button)
      return item
    }

    function checkMark() {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      svg.setAttribute('viewBox', '0 0 24 16')
      svg.setAttribute('aria-hidden', 'true')
      svg.classList.add('hill-fort__check')
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      path.setAttribute('d', 'M5 8.5 L9.5 13 L19 3')
      svg.append(path)
      return svg
    }

    function arrows(count) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      svg.setAttribute('viewBox', `0 0 ${count * 12} 16`)
      svg.setAttribute('aria-hidden', 'true')
      svg.classList.add('hill-fort__arrows')
      for (let index = 0; index < count; index += 1) {
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
        const left = index * 12
        path.setAttribute(
          'd',
          `M${left + 6} 1 L${left + 11} 7 L${left + 8} 7 L${left + 8} 15 L${left + 4} 15 L${left + 4} 7 L${left + 1} 7 Z`
        )
        svg.append(path)
      }
      return svg
    }

    function slots() {
      return Array.from({ length: ARMY_SLOTS }, (_, slot) => view.slots[slot] ?? null)
    }

    function render() {
      part('.hill-fort__title').textContent = view.title
      const portrait = part('.hill-fort__portrait')
      portrait.setAttribute('aria-label', `${view.heroName} portrait`)
      showHeroPortrait(portrait, view.heroName)
      part('[data-hill-fort="army"]').replaceChildren(...slots().map(renderStack))
      part('[data-hill-fort="costs"]').replaceChildren(...slots().map(renderCosts))
      part('[data-hill-fort="buttons"]').replaceChildren(...slots().map(renderButton))
      part('[data-hill-fort="total"]').replaceChildren(...view.total.map(costBox))
    }

    function open(detail) {
      if (!gameShell) {
        return
      }
      view = detail
      if (!backdrop) {
        backdrop = document
          .getElementById('hill-fort-template')
          .content.firstElementChild.cloneNode(true)
        gameShell.append(backdrop)
        part('[data-hill-fort="upgrade-all"]').prepend(arrows(3))
        part('.hill-fort').focus()
        emit(APP_UI_ADVENTURE_MAP_COVERED, {})
      }
      render()
    }

    function close() {
      if (!backdrop) {
        return
      }
      backdrop.remove()
      backdrop = null
      view = null
      emit(APP_UI_ADVENTURE_MAP_UNCOVERED, {})
    }

    function requestUpgrade(slot) {
      emit(APP_COMMAND_HILL_FORT_UPGRADE_REQUESTED, { entityId: view.entityId, slot })
    }

    function onClick(event) {
      if (!backdrop?.contains(event.target)) {
        return
      }
      event.stopPropagation()
      const upgrade = event.target.closest('.hill-fort__upgrade')
      if (upgrade) {
        requestUpgrade(Number(upgrade.dataset.slot))
      } else if (event.target.closest('[data-hill-fort="upgrade-all"]')) {
        requestUpgrade('all')
      } else if (event.target.closest('[data-hill-fort="ok"]')) {
        close()
      }
    }

    function onMouseOver(event) {
      if (backdrop?.contains(event.target)) {
        part('.hill-fort__status').textContent =
          event.target.closest('[data-status-text]')?.dataset.statusText || '(Upgrade creatures)'
      }
    }

    function onKeyDown(event) {
      if (backdrop && (event.key === 'Escape' || event.key === 'Enter')) {
        event.stopPropagation()
        close()
      }
    }

    return {
      subscriptions: [{ type: APP_UI_HILL_FORT_UPDATED, handler: (event) => open(event.detail) }],
      domSubscriptions: [
        { target: gameShell, type: 'click', handler: onClick },
        { target: gameShell, type: 'mouseover', handler: onMouseOver },
        { target: env.window, type: 'keydown', handler: onKeyDown }
      ],
      dispose: () => {
        backdrop?.remove()
        backdrop = null
      }
    }
  },
  {
    id: 'hill-fort-view',
    phase: 'view',
    consumes: [APP_UI_HILL_FORT_UPDATED],
    produces: [
      APP_UI_ADVENTURE_MAP_COVERED,
      APP_UI_ADVENTURE_MAP_UNCOVERED,
      APP_COMMAND_HILL_FORT_UPGRADE_REQUESTED
    ]
  }
)
