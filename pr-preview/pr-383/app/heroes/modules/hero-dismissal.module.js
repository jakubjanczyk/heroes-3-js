import { canDismissHero } from '../../../game/heroes/hero-dismissal.js'
import {
  APP_FACT_ENTITY_REMOVED,
  APP_UI_INTERACTION_MODAL_CONFIRMED,
  APP_UI_NOTICE_OPENED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import { APP_COMMAND_HERO_DISMISS_REQUESTED } from '../events.js'

const DISMISS_SUBJECT = 'hero-dismissal'
const DISMISS_QUESTION = 'Are you sure you want to dismiss this Hero?'

export const registerHeroDismissalModule = defineModule(
  ({ emit, state }) => ({
    subscriptions: [
      {
        type: APP_COMMAND_HERO_DISMISS_REQUESTED,
        handler: ({ detail: { heroId } }) => {
          if (canDismissHero(state.get(), heroId)) {
            emit(APP_UI_NOTICE_OPENED, {
              title: null,
              message: DISMISS_QUESTION,
              isQuestion: true,
              subject: { kind: DISMISS_SUBJECT, heroId }
            })
          }
        }
      },
      {
        type: APP_UI_INTERACTION_MODAL_CONFIRMED,
        handler: ({ detail: { choice, subject } }) => {
          const isDismissal = subject?.kind === DISMISS_SUBJECT && choice === 'yes'
          if (isDismissal && canDismissHero(state.get(), subject.heroId)) {
            emit(APP_FACT_ENTITY_REMOVED, { entityId: subject.heroId })
          }
        }
      }
    ]
  }),
  {
    id: 'hero-dismissal',
    phase: 'domain',
    consumes: [APP_COMMAND_HERO_DISMISS_REQUESTED, APP_UI_INTERACTION_MODAL_CONFIRMED],
    produces: [APP_FACT_ENTITY_REMOVED, APP_UI_NOTICE_OPENED]
  }
)
