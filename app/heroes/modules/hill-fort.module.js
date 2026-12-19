import { hillFortUpgrade } from '../../../game/heroes/creature-upgrade.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import { resourcesOf } from '../../../game/heroes/state/kingdoms.js'
import { canAfford } from '../../../game/heroes/treasury.js'
import { heroIdAt, heroOwner, viewingPlayer } from '../../../game/state/queries.js'
import {
  APP_COMMAND_HILL_FORT_OPEN_REQUESTED,
  APP_COMMAND_HILL_FORT_UPGRADE_REQUESTED,
  APP_FACT_HERO_ARMY_CHANGED,
  APP_FACT_RESOURCES_SPENT,
  APP_FACT_WORLD_READY,
  APP_UI_HILL_FORT_UPDATED,
  APP_UI_NOTICE_OPENED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'

const ALREADY_UPGRADED = 'This creature is already upgraded.'
const CANT_AFFORD = 'You cannot afford to upgrade this creature.'
const ALL_ALREADY_UPGRADED = 'All creatures are already upgraded.'
const CANT_AFFORD_ALL = 'You cannot afford to upgrade all creatures.'
const GOLD = 'GOLD_PILE'

function addCosts(costs) {
  const total = {}
  for (const cost of costs) {
    for (const [resourceType, amount] of Object.entries(cost)) {
      total[resourceType] = (total[resourceType] ?? 0) + amount
    }
  }
  return total
}

export const registerHillFortModule = defineModule(
  ({ emit, emitAll, state }) => {
    let definitions = {}
    let forts = new Map()

    function visitorOf(entityId) {
      const current = state.get()
      const fort = forts.get(entityId)
      const heroId = fort && heroIdAt(current, fort.tile)
      if (!heroId || heroOwner(current, heroId) !== viewingPlayer(current)) {
        return null
      }
      const hero = heroById(current, heroId)
      return hero ? { fort, heroId, hero } : null
    }

    function upgradesOf({ fort, hero }) {
      const upgradeCostPercent = definitions.hillForts[fort.type].upgradeCostPercent
      return (hero.army ?? []).map((stack) =>
        stack
          ? hillFortUpgrade({ stack, monsters: definitions.monsters, upgradeCostPercent })
          : null
      )
    }

    function canPay(cost) {
      const current = state.get()
      return canAfford(resourcesOf(current, viewingPlayer(current)), cost)
    }

    function resourceLine(resourceType, amount) {
      return { resource: resourceType, name: definitions.resources[resourceType].name, amount }
    }

    function describeCost(cost) {
      const resourceTypes = Object.keys(cost)
      const others = resourceTypes.filter((resourceType) => resourceType !== GOLD)
      return [GOLD, ...others].map((resourceType) =>
        resourceLine(resourceType, cost[resourceType] ?? 0)
      )
    }

    function describeStack(stack, upgrade) {
      if (!stack) {
        return null
      }
      const creature = definitions.monsters[stack.creature]
      return {
        name: creature.namePlural ?? creature.name,
        singularName: creature.name,
        count: stack.count,
        cost: upgrade ? describeCost(upgrade.cost) : null
      }
    }

    function describeTotal(upgrades) {
      const total = addCosts(upgrades.filter(Boolean).map((upgrade) => upgrade.cost))
      return Object.keys(definitions.resources).map((resourceType) =>
        total[resourceType] ? resourceLine(resourceType, total[resourceType]) : null
      )
    }

    function show(entityId) {
      const visitor = visitorOf(entityId)
      if (!visitor) {
        return
      }
      const upgrades = upgradesOf(visitor)
      emit(APP_UI_HILL_FORT_UPDATED, {
        entityId,
        title: definitions.hillForts[visitor.fort.type].name,
        heroName: visitor.hero.name ?? definitions.hero?.name,
        slots: (visitor.hero.army ?? []).map((stack, slot) => describeStack(stack, upgrades[slot])),
        total: describeTotal(upgrades)
      })
    }

    function notify(message) {
      emit(APP_UI_NOTICE_OPENED, { title: null, message, isQuestion: false, subject: null })
    }

    function pay(visitor, upgrades) {
      const army = visitor.hero.army.map((stack, slot) =>
        upgrades[slot] ? { ...stack, creature: upgrades[slot].creature } : stack
      )
      emitAll([
        {
          type: APP_FACT_RESOURCES_SPENT,
          detail: {
            player: viewingPlayer(state.get()),
            resources: addCosts(upgrades.filter(Boolean).map((upgrade) => upgrade.cost)),
            reason: 'army.upgrade',
            entityId: visitor.heroId
          }
        },
        { type: APP_FACT_HERO_ARMY_CHANGED, detail: { heroId: visitor.heroId, army } }
      ])
    }

    function upgradeOne(visitor, upgrades, slot) {
      const upgrade = upgrades[slot]
      if (!visitor.hero.army?.[slot]) {
        return
      }
      if (!upgrade) {
        notify(ALREADY_UPGRADED)
      } else if (!canPay(upgrade.cost)) {
        notify(CANT_AFFORD)
      } else {
        pay(
          visitor,
          upgrades.map((candidate, index) => (index === slot ? candidate : null))
        )
      }
    }

    function upgradeAll(visitor, upgrades) {
      if (!upgrades.some(Boolean)) {
        notify(ALL_ALREADY_UPGRADED)
      } else if (!canPay(addCosts(upgrades.filter(Boolean).map((upgrade) => upgrade.cost)))) {
        notify(CANT_AFFORD_ALL)
      } else {
        pay(visitor, upgrades)
      }
    }

    function upgrade({ entityId, slot }) {
      const visitor = visitorOf(entityId)
      if (!visitor) {
        return
      }
      const upgrades = upgradesOf(visitor)
      if (slot === 'all') {
        upgradeAll(visitor, upgrades)
      } else {
        upgradeOne(visitor, upgrades, slot)
      }
      show(entityId)
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            definitions = event.detail.definitions ?? {}
            forts = new Map(
              (event.detail.scenario?.entities ?? [])
                .filter((entity) => entity.kind === 'HILL_FORT')
                .map((entity) => [entity.id, entity])
            )
          }
        },
        {
          type: APP_COMMAND_HILL_FORT_OPEN_REQUESTED,
          handler: (event) => show(event.detail.entityId)
        },
        {
          type: APP_COMMAND_HILL_FORT_UPGRADE_REQUESTED,
          handler: (event) => upgrade(event.detail)
        }
      ]
    }
  },
  {
    id: 'hill-fort',
    phase: 'domain',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_COMMAND_HILL_FORT_OPEN_REQUESTED,
      APP_COMMAND_HILL_FORT_UPGRADE_REQUESTED
    ],
    produces: [
      APP_FACT_RESOURCES_SPENT,
      APP_FACT_HERO_ARMY_CHANGED,
      APP_UI_HILL_FORT_UPDATED,
      APP_UI_NOTICE_OPENED
    ]
  }
)
