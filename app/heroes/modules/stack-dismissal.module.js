import { canDismissStack, dismissStack } from '../../../game/heroes/army-exchange.js'
import { viewingPlayersArmy } from '../../../game/heroes/state/armies.js'
import { APP_UI_INTERACTION_MODAL_CONFIRMED, APP_UI_NOTICE_OPENED } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_STACK_DISMISS_REQUESTED,
  APP_FACT_GARRISON_CREATURES_CHANGED,
  APP_FACT_HERO_ARMY_CHANGED,
  APP_FACT_MINE_GARRISON_CHANGED,
  APP_FACT_TOWN_GARRISON_CHANGED
} from '../events.js'
import { stationedArmyChanged } from '../stationed-army-fact.js'

const DISMISS_SUBJECT = 'stack-dismissal'
const DISMISS_QUESTION = 'Are you sure you want to dismiss this army?'

export const registerStackDismissalModule = defineModule(
  ({ emit, state }) => {
    function dismissal(request) {
      const owned = viewingPlayersArmy(state.get(), request)
      const allowed = owned?.army?.[request.slot] && canDismissStack(owned.army, owned)
      return allowed ? dismissStack(owned.army, request.slot) : null
    }

    function ask({ heroId, townId, garrisonId, slot }) {
      if (!dismissal({ heroId, townId, garrisonId, slot })) {
        return
      }
      emit(APP_UI_NOTICE_OPENED, {
        title: null,
        message: DISMISS_QUESTION,
        isQuestion: true,
        subject: { kind: DISMISS_SUBJECT, heroId, townId, garrisonId, slot }
      })
    }

    function dismiss(request) {
      const army = dismissal(request)
      if (!army) {
        return
      }
      if (request.heroId) {
        emit(APP_FACT_HERO_ARMY_CHANGED, { heroId: request.heroId, army })
      } else if (request.garrisonId) {
        const { type, detail } = stationedArmyChanged(state.get(), {
          entityId: request.garrisonId,
          garrison: army
        })
        emit(type, detail)
      } else {
        emit(APP_FACT_TOWN_GARRISON_CHANGED, { entityId: request.townId, garrison: army })
      }
    }

    return {
      subscriptions: [
        {
          type: APP_COMMAND_STACK_DISMISS_REQUESTED,
          handler: ({ detail }) => ask(detail)
        },
        {
          type: APP_UI_INTERACTION_MODAL_CONFIRMED,
          handler: ({ detail: { choice, subject } }) => {
            if (subject?.kind === DISMISS_SUBJECT && choice === 'yes') {
              dismiss(subject)
            }
          }
        }
      ]
    }
  },
  {
    id: 'stack-dismissal',
    phase: 'domain',
    consumes: [APP_COMMAND_STACK_DISMISS_REQUESTED, APP_UI_INTERACTION_MODAL_CONFIRMED],
    produces: [
      APP_FACT_GARRISON_CREATURES_CHANGED,
      APP_FACT_HERO_ARMY_CHANGED,
      APP_FACT_MINE_GARRISON_CHANGED,
      APP_FACT_TOWN_GARRISON_CHANGED,
      APP_UI_NOTICE_OPENED
    ]
  }
)
