import { canDismissStack, dismissStack } from '../../../game/heroes/army-exchange.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import { townGarrison, townOwner } from '../../../game/heroes/state/towns.js'
import { heroOwner, viewingPlayer } from '../../../game/state/queries.js'
import {
  APP_COMMAND_STACK_DISMISS_REQUESTED,
  APP_FACT_HERO_ARMY_CHANGED,
  APP_FACT_TOWN_GARRISON_CHANGED,
  APP_UI_INTERACTION_MODAL_CONFIRMED,
  APP_UI_NOTICE_OPENED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'

const DISMISS_SUBJECT = 'stack-dismissal'
const DISMISS_QUESTION = 'Are you sure you want to dismiss this army?'

export const registerStackDismissalModule = defineModule(
  ({ emit, state }) => {
    function armyOf({ heroId, townId }) {
      const current = state.get()
      const player = viewingPlayer(current)
      if (heroId) {
        const hero = heroById(current, heroId)
        return hero && heroOwner(current, heroId) === player
          ? { army: hero.army, isHero: true }
          : null
      }
      return townOwner(current, townId) === player
        ? { army: townGarrison(current, townId), isHero: false }
        : null
    }

    function dismissal(request) {
      const owned = armyOf(request)
      const allowed = owned?.army?.[request.slot] && canDismissStack(owned.army, owned)
      return allowed ? dismissStack(owned.army, request.slot) : null
    }

    function ask({ heroId, townId, slot }) {
      if (!dismissal({ heroId, townId, slot })) {
        return
      }
      emit(APP_UI_NOTICE_OPENED, {
        title: null,
        message: DISMISS_QUESTION,
        isQuestion: true,
        subject: { kind: DISMISS_SUBJECT, heroId, townId, slot }
      })
    }

    function dismiss(request) {
      const army = dismissal(request)
      if (!army) {
        return
      }
      if (request.heroId) {
        emit(APP_FACT_HERO_ARMY_CHANGED, { heroId: request.heroId, army })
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
    produces: [APP_FACT_HERO_ARMY_CHANGED, APP_FACT_TOWN_GARRISON_CHANGED, APP_UI_NOTICE_OPENED]
  }
)
