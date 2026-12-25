import { ARMY_SLOT_COUNT } from '../../../game/heroes/hero-army.js'
import { mostLots } from '../../../game/heroes/marketplace.js'
import { APP_UI_ADVENTURE_MAP_COVERED, APP_UI_ADVENTURE_MAP_UNCOVERED } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_BLACK_MARKET_PURCHASE_REQUESTED,
  APP_COMMAND_FREELANCERS_GUILD_OPEN_REQUESTED,
  APP_COMMAND_FREELANCERS_GUILD_SALE_REQUESTED,
  APP_COMMAND_MARKETPLACE_OPEN_REQUESTED,
  APP_COMMAND_MARKETPLACE_TRADE_REQUESTED,
  APP_FACT_TOWN_LEFT,
  APP_UI_MARKETPLACE_UPDATED,
  APP_UI_TOWN_UPDATED
} from '../events.js'
import { shortCreatureName } from '../presentation/short-creature-name.js'

const INSPECT_OUR_WARES =
  'Please inspect our fine wares.  If you feel like offering a trade, click on the items you wish to trade with and for.'
const QUITE_A_BARGAIN =
  'You have received quite a bargain.  I expect to make no profit on the deal.  Can I interest you in any of my other wares?'
const CLOSING_KEYS = new Set(['Escape', 'Enter'])

const MARKETPLACE = 'Marketplace'
const SWITCH_BUTTONS = { marketplace: MARKETPLACE, 'freelancers-guild': "Freelancer's Guild" }

const unitsOf = (amount) => (amount === 1 ? 'unit' : 'units')

// What one lot gives, and what it costs when that is more than one: "25", "1/10".
function rateText(rate) {
  if (!rate) {
    return 'n/a'
  }
  return rate.give === 1 ? String(rate.receive) : `${rate.receive}/${rate.give}`
}

export const registerMarketplaceViewModule = defineModule(
  ({ emit, env }) => {
    const document = env.document
    const gameShell = document?.querySelector('.game-shell')
    let townId = null
    let marketId = null
    let coversAdventureMap = false
    let marketWindow = null
    let market = null
    let given = null
    let received = null
    let hasTraded = false

    function part(selector) {
      return marketWindow.querySelector(selector)
    }

    const sellsCreatures = () => market.mode === 'creatures'
    const buysArtifacts = () => market.mode === 'artifacts'

    function pickedRate() {
      if (buysArtifacts()) {
        const price = market.prices[given]?.[received]
        return price ? { give: price, receive: 1 } : null
      }
      return given !== null && received ? market.rates[given]?.[received] : null
    }

    function pickedStack() {
      return market.stacks?.find((stack) => String(stack.slot) === given)
    }

    function heldOfGiven() {
      return sellsCreatures() ? (pickedStack()?.sellable ?? 0) : amountHeld(given)
    }

    function nameOf(resourceType) {
      return market.resources.find((resource) => resource.resourceType === resourceType)?.name
    }

    function amountHeld(resourceType) {
      return market.resources.find((resource) => resource.resourceType === resourceType)?.amount
    }

    function resourceButton({ resourceType, name }, side, text) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'marketplace__resource'
      button.dataset.resource = resourceType
      button.dataset.marketplaceSide = side
      button.setAttribute('aria-label', name)
      button.title = name
      const picked = side === 'give' ? given : received
      button.setAttribute('aria-pressed', String(resourceType === picked))
      const icon = document.createElement('span')
      icon.className = 'resource-icon marketplace__icon'
      icon.setAttribute('aria-hidden', 'true')
      const caption = document.createElement('span')
      caption.className = 'marketplace__caption'
      caption.textContent = text
      button.append(icon, caption)
      return button
    }

    function creatureOffer(rate) {
      const stack = pickedStack()
      const creatures = rate.give === 1 ? stack.name : stack.namePlural
      return `I can offer you ${rate.receive} ${unitsOf(rate.receive)} of ${nameOf(received)} for ${rate.give} ${creatures}.`
    }

    function merchantLine() {
      const rate = pickedRate()
      if (rate && buysArtifacts()) {
        return `I can offer you the ${market.artifacts[received].name} for ${rate.give} ${unitsOf(rate.give)} of ${nameOf(given)}.`
      }
      if (rate && sellsCreatures()) {
        return creatureOffer(rate)
      }
      if (rate) {
        return `I can offer you ${rate.receive} ${unitsOf(rate.receive)} of ${nameOf(received)} for ${rate.give} ${unitsOf(rate.give)} of ${nameOf(given)}.`
      }
      return hasTraded ? QUITE_A_BARGAIN : INSPECT_OUR_WARES
    }

    function renderShowcase(selector, resourceType, amount) {
      const showcase = part(selector)
      showcase.dataset.resource = resourceType ?? ''
      showcase.querySelector('.marketplace__showcase-amount').textContent =
        amount === null ? '' : String(amount)
    }

    function renderArtifactDeal() {
      const rate = pickedRate()
      renderShowcase('[data-showcase="give"]', rate && given, rate ? rate.give : null)
      renderShowcase('[data-showcase="receive"]', null, rate && market.artifacts[received].name)
      part('[data-marketplace-action="trade"]').disabled = mostLots(rate, amountHeld(given)) === 0
    }

    function renderDeal() {
      if (buysArtifacts()) {
        renderArtifactDeal()
        return
      }
      const rate = pickedRate()
      const slider = part('.count-slider__range')
      slider.max = String(mostLots(rate, heldOfGiven()))
      slider.value = String(Math.min(Number(slider.value), Number(slider.max)))
      const lots = Number(slider.value)
      renderShowcase(
        '[data-showcase="give"]',
        rate && !sellsCreatures() && given,
        rate ? rate.give * lots : null
      )
      renderShowcase(
        '[data-showcase="receive"]',
        rate && received,
        rate ? rate.receive * lots : null
      )
      part('[data-marketplace-action="trade"]').disabled = !rate || lots === 0
    }

    function stackButton(stack) {
      const button = resourceButton(
        { resourceType: '', name: stack.name },
        'give',
        String(stack.count)
      )
      button.dataset.slot = String(stack.slot)
      button.dataset.creature = stack.creature
      const picture = button.querySelector('.marketplace__icon')
      picture.className = 'marketplace__icon marketplace__creature'
      picture.dataset.creatureLabel = shortCreatureName(stack.name)
      button.setAttribute('aria-pressed', String(String(stack.slot) === given))
      return button
    }

    function emptySlot() {
      const slot = document.createElement('span')
      slot.className = 'marketplace__resource marketplace__resource--empty'
      const icon = document.createElement('span')
      icon.className = 'marketplace__icon'
      const caption = document.createElement('span')
      caption.className = 'marketplace__caption'
      slot.append(icon, caption)
      return slot
    }

    function creatureSlots() {
      return Array.from({ length: ARMY_SLOT_COUNT }, (_, slot) => {
        const stack = market.stacks.find((candidate) => candidate.slot === slot)
        return stack ? stackButton(stack) : emptySlot()
      })
    }

    function artifactButton({ name }, index) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'marketplace__resource marketplace__artifact'
      button.dataset.marketplaceSide = 'receive'
      button.dataset.artifactIndex = String(index)
      button.setAttribute('aria-label', name)
      button.title = name
      button.setAttribute('aria-pressed', String(String(index) === received))
      const label = document.createElement('span')
      label.className = 'marketplace__artifact-name'
      label.textContent = name
      const price = document.createElement('span')
      price.className = 'marketplace__caption'
      price.setAttribute('aria-label', 'Price')
      price.textContent = String(market.prices[given]?.[index] ?? '')
      button.append(label, price)
      return button
    }

    function offers() {
      if (buysArtifacts()) {
        return market.artifacts.map((artifact, index) =>
          artifact ? artifactButton(artifact, index) : emptySlot()
        )
      }
      return market.resources.map((resource) =>
        resourceButton(
          resource,
          'receive',
          given !== null ? rateText(market.rates[given]?.[resource.resourceType]) : ''
        )
      )
    }

    function renderGivePanel() {
      const panel = part('[data-marketplace-panel="give"]')
      const title = sellsCreatures() ? `${market.heroName}'s Creatures` : 'Kingdom Resources'
      panel.setAttribute('aria-label', title)
      part('.marketplace__half--give .marketplace__subtitle').textContent = title
      panel.replaceChildren(
        ...(sellsCreatures()
          ? creatureSlots()
          : market.resources.map((resource) =>
              resourceButton(resource, 'give', String(resource.amount))
            ))
      )
    }

    function renderSwitch() {
      part('[data-marketplace-action="switch"]')?.remove()
      const label = SWITCH_BUTTONS[market.switchTo]
      if (!label) {
        return
      }
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'building-window__button marketplace__switch'
      button.dataset.marketplaceAction = 'switch'
      button.setAttribute('aria-label', label)
      button.title = label
      button.textContent = label
      part('.marketplace__buttons').prepend(button)
    }

    function render() {
      renderGivePanel()
      renderSwitch()
      part('[data-marketplace-panel="receive"]').replaceChildren(...offers())
      part('.marketplace__merchant').textContent = merchantLine()
      renderDeal()
    }

    function setLots(lots) {
      part('.count-slider__range').value = String(lots)
      renderDeal()
    }

    function close() {
      marketWindow?.remove()
      marketWindow = null
      market = null
      marketId = null
      if (coversAdventureMap) {
        coversAdventureMap = false
        emit(APP_UI_ADVENTURE_MAP_UNCOVERED, {})
      }
    }

    function clearPicks() {
      given = null
      received = null
      part('.count-slider__range').value = '0'
    }

    function mount(update) {
      given = null
      received = null
      hasTraded = false
      marketWindow = document
        .getElementById('marketplace-template')
        .content.firstElementChild.cloneNode(true)
      const title = update.title ?? MARKETPLACE
      if (update.mode === 'artifacts') {
        part('.marketplace').classList.add('marketplace--artifacts')
        part('.marketplace__quantity').hidden = true
        part('[data-marketplace-action="max"]').hidden = true
      }
      part('.marketplace').setAttribute('aria-label', title)
      part('.window-title').textContent = title
      const townScreen = gameShell.querySelector('.town-screen')
      ;(townScreen ?? gameShell).append(marketWindow)
      part('.marketplace').focus()
      if (!townScreen) {
        coversAdventureMap = true
        emit(APP_UI_ADVENTURE_MAP_COVERED, {})
      }
    }

    function open(update) {
      if (marketWindow && (update.entityId !== marketId || update.mode !== market.mode)) {
        close()
      }
      market = update
      marketId = update.entityId
      if (!marketWindow) {
        mount(update)
      }
      if (update.traded) {
        hasTraded = true
        clearPicks()
      }
      render()
    }

    function pick(button) {
      if (button.dataset.marketplaceSide === 'give') {
        given = sellsCreatures() ? button.dataset.slot : button.dataset.resource
      } else {
        received = button.dataset.artifactIndex ?? button.dataset.resource
      }
      part('.count-slider__range').value = '0'
      render()
    }

    const actions = {
      fewer: () => setLots(Number(part('.count-slider__range').value) - 1),
      more: () => setLots(Number(part('.count-slider__range').value) + 1),
      max: () => setLots(part('.count-slider__range').max),
      trade: () => {
        const lots = Number(part('.count-slider__range').value)
        if (buysArtifacts()) {
          emit(APP_COMMAND_BLACK_MARKET_PURCHASE_REQUESTED, {
            entityId: marketId,
            index: Number(received),
            given
          })
          return
        }
        if (sellsCreatures()) {
          emit(APP_COMMAND_FREELANCERS_GUILD_SALE_REQUESTED, {
            entityId: marketId,
            slot: Number(given),
            received,
            lots
          })
          return
        }
        emit(APP_COMMAND_MARKETPLACE_TRADE_REQUESTED, {
          entityId: marketId,
          given,
          received,
          lots
        })
      },
      switch: () =>
        emit(
          market.switchTo === 'marketplace'
            ? APP_COMMAND_MARKETPLACE_OPEN_REQUESTED
            : APP_COMMAND_FREELANCERS_GUILD_OPEN_REQUESTED,
          { entityId: marketId }
        ),
      done: close
    }

    function onClick(event) {
      const { target } = event
      if (target.closest('[data-town-action="marketplace"]')) {
        emit(APP_COMMAND_MARKETPLACE_OPEN_REQUESTED, { entityId: townId })
        return
      }
      if (target.closest('[data-town-action="freelancers-guild"]')) {
        emit(APP_COMMAND_FREELANCERS_GUILD_OPEN_REQUESTED, { entityId: townId })
        return
      }
      if (!marketWindow?.contains(target)) {
        return
      }
      const resource = target.closest('[data-marketplace-side]')
      const action = target.closest('[data-marketplace-action]')?.dataset.marketplaceAction
      if (resource) {
        pick(resource)
      } else if (action) {
        actions[action]()
      }
    }

    function onInput(event) {
      if (marketWindow?.contains(event.target)) {
        renderDeal()
      }
    }

    function onKeyDown(event) {
      const isForMessageOnTop = Boolean(event.target.closest('dialog[open]'))
      if (marketWindow && !isForMessageOnTop && CLOSING_KEYS.has(event.key)) {
        event.preventDefault()
        event.stopPropagation()
        close()
      }
    }

    return {
      subscriptions: [
        {
          type: APP_UI_TOWN_UPDATED,
          handler: (event) => {
            if (event.detail.entityId !== townId) {
              close()
            }
            townId = event.detail.entityId
          }
        },
        { type: APP_UI_MARKETPLACE_UPDATED, handler: (event) => open(event.detail) },
        {
          type: APP_FACT_TOWN_LEFT,
          handler: () => {
            close()
            townId = null
          }
        }
      ],
      domSubscriptions: [
        { target: gameShell, type: 'click', handler: onClick },
        { target: gameShell, type: 'input', handler: onInput },
        { target: gameShell, type: 'keydown', handler: onKeyDown }
      ],
      dispose: close
    }
  },
  {
    id: 'marketplace-view',
    phase: 'view',
    consumes: [APP_UI_TOWN_UPDATED, APP_UI_MARKETPLACE_UPDATED, APP_FACT_TOWN_LEFT],
    produces: [
      APP_COMMAND_BLACK_MARKET_PURCHASE_REQUESTED,
      APP_COMMAND_FREELANCERS_GUILD_OPEN_REQUESTED,
      APP_COMMAND_FREELANCERS_GUILD_SALE_REQUESTED,
      APP_COMMAND_MARKETPLACE_OPEN_REQUESTED,
      APP_COMMAND_MARKETPLACE_TRADE_REQUESTED,
      APP_UI_ADVENTURE_MAP_COVERED,
      APP_UI_ADVENTURE_MAP_UNCOVERED
    ]
  }
)
