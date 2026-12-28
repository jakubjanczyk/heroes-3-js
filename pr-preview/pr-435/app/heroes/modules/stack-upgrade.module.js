import { upgradeOfStack, viewingPlayersArmy } from '../../../game/heroes/state/armies.js'
import { resourcesOf } from '../../../game/heroes/state/kingdoms.js'
import { canAfford } from '../../../game/heroes/treasury.js'
import { viewingPlayer } from '../../../game/state/queries.js'
import {
  APP_FACT_WORLD_READY,
  APP_UI_INTERACTION_MODAL_CONFIRMED,
  APP_UI_NOTICE_OPENED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_STACK_UPGRADE_REQUESTED,
  APP_FACT_HERO_ARMY_CHANGED,
  APP_FACT_RESOURCES_SPENT,
  APP_FACT_TOWN_GARRISON_CHANGED
} from '../events.js'
import { describeGains } from '../presentation/visit-rewards.js'

const UPGRADE_SUBJECT = 'stack-upgrade'
const PAY_QUESTION =
  'In order to properly train your troops, you will have to spend some gold. Do you still wish them to be upgraded?'
const CANT_AFFORD = 'You cannot afford to upgrade this creature.'

export const registerStackUpgradeModule = defineModule(
  ({ emit, emitAll, state }) => {
    let definitions = {}

    function canPay(cost) {
      const current = state.get()
      return canAfford(resourcesOf(current, viewingPlayer(current)), cost)
    }

    function ask({ heroId, townId, slot }) {
      const upgrade = upgradeOfStack(state.get(), { heroId, townId, slot }, definitions)
      if (!upgrade) {
        return
      }
      const isAffordable = canPay(upgrade.cost)
      emit(APP_UI_NOTICE_OPENED, {
        title: null,
        message: isAffordable ? PAY_QUESTION : CANT_AFFORD,
        isQuestion: isAffordable,
        rewards: describeGains([{ type: 'resources', resources: upgrade.cost }], definitions),
        subject: isAffordable ? { kind: UPGRADE_SUBJECT, heroId, townId, slot } : null
      })
    }

    function armyChanged({ heroId, townId }, army) {
      return heroId
        ? { type: APP_FACT_HERO_ARMY_CHANGED, detail: { heroId, army } }
        : { type: APP_FACT_TOWN_GARRISON_CHANGED, detail: { entityId: townId, garrison: army } }
    }

    function upgrade(request) {
      const current = state.get()
      const found = upgradeOfStack(current, request, definitions)
      if (!found || !canPay(found.cost)) {
        return
      }
      const army = viewingPlayersArmy(current, request).army.map((stack, slot) =>
        slot === request.slot ? { ...stack, creature: found.creature } : stack
      )
      emitAll([
        {
          type: APP_FACT_RESOURCES_SPENT,
          detail: {
            player: viewingPlayer(current),
            resources: found.cost,
            reason: 'army.upgrade',
            entityId: request.heroId ?? request.townId
          }
        },
        armyChanged(request, army)
      ])
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            definitions = event.detail.definitions ?? {}
          }
        },
        {
          type: APP_COMMAND_STACK_UPGRADE_REQUESTED,
          handler: ({ detail }) => ask(detail)
        },
        {
          type: APP_UI_INTERACTION_MODAL_CONFIRMED,
          handler: ({ detail: { choice, subject } }) => {
            if (subject?.kind === UPGRADE_SUBJECT && choice === 'yes') {
              upgrade(subject)
            }
          }
        }
      ]
    }
  },
  {
    id: 'stack-upgrade',
    phase: 'domain',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_COMMAND_STACK_UPGRADE_REQUESTED,
      APP_UI_INTERACTION_MODAL_CONFIRMED
    ],
    produces: [
      APP_FACT_RESOURCES_SPENT,
      APP_FACT_HERO_ARMY_CHANGED,
      APP_FACT_TOWN_GARRISON_CHANGED,
      APP_UI_NOTICE_OPENED
    ]
  }
)
