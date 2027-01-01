import { describeStack } from '../../../game/heroes/hero-army.js'
import { rollRefugees } from '../../../game/heroes/refugee-camp.js'
import { refugeesAt } from '../../../game/heroes/state/refugee-camps.js'
import { heroOwner, viewingPlayer } from '../../../game/state/queries.js'
import {
  APP_FACT_WORLD_READY,
  APP_UI_INTERACTION_MODAL_CONFIRMED,
  APP_UI_NOTICE_OPENED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_REFUGEE_CAMP_VISIT_REQUESTED,
  APP_FACT_REFUGEE_CAMP_CREATURE_ROLLED,
  APP_UI_DWELLING_RECRUIT_OPEN_REQUESTED
} from '../events.js'

const RECRUIT_SUBJECT = 'refugee-camp'
const DESERTED = 'The camp is deserted.  Perhaps you should try next week.'

export const registerRefugeeCampModule = defineModule(
  ({ emit, config, state }) => {
    const random = typeof config?.random === 'function' ? config.random : Math.random
    let definitions = {}

    function rollFor(entityId) {
      if (refugeesAt(state.get(), entityId)) {
        return
      }
      const rolled = rollRefugees({ monsters: definitions.monsters ?? {}, random })
      if (rolled) {
        emit(APP_FACT_REFUGEE_CAMP_CREATURE_ROLLED, { entityId, ...rolled })
      }
    }

    function visit({ heroId, entityId }) {
      if (heroOwner(state.get(), heroId) !== viewingPlayer(state.get())) {
        return
      }
      rollFor(entityId)
      const refugees = refugeesAt(state.get(), entityId)
      if (!refugees?.available) {
        emit(APP_UI_NOTICE_OPENED, { title: null, message: DESERTED })
        return
      }
      const { pluralName } = describeStack({ creature: refugees.creature }, definitions)
      emit(APP_UI_NOTICE_OPENED, {
        title: null,
        message: `Would you like to recruit ${pluralName}?`,
        isQuestion: true,
        subject: { kind: RECRUIT_SUBJECT, heroId, entityId }
      })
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
          type: APP_COMMAND_REFUGEE_CAMP_VISIT_REQUESTED,
          handler: ({ detail }) => visit(detail)
        },
        {
          type: APP_UI_INTERACTION_MODAL_CONFIRMED,
          handler: ({ detail: { choice, subject } }) => {
            if (subject?.kind === RECRUIT_SUBJECT && choice === 'yes') {
              const { heroId, entityId } = subject
              emit(APP_UI_DWELLING_RECRUIT_OPEN_REQUESTED, { heroId, entityId })
            }
          }
        }
      ]
    }
  },
  {
    id: 'refugee-camp',
    phase: 'domain',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_COMMAND_REFUGEE_CAMP_VISIT_REQUESTED,
      APP_UI_INTERACTION_MODAL_CONFIRMED
    ],
    produces: [
      APP_FACT_REFUGEE_CAMP_CREATURE_ROLLED,
      APP_UI_DWELLING_RECRUIT_OPEN_REQUESTED,
      APP_UI_NOTICE_OPENED
    ]
  }
)
