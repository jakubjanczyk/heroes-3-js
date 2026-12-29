import { carriesGrail, withoutGrail } from '../../../game/heroes/artifacts.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import { builtIn, townOwner, townTile } from '../../../game/heroes/state/towns.js'
import { GRAIL_BUILDING, HOME_OF_THE_GRAIL_QUESTION } from '../../../game/heroes/town-grail.js'
import { activePlayer, heroIdAt } from '../../../game/state/queries.js'
import { APP_UI_INTERACTION_MODAL_CONFIRMED, APP_UI_NOTICE_OPENED } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_TOWN_GRAIL_HOME_REQUESTED,
  APP_COMMAND_TOWN_HALL_OPEN_REQUESTED,
  APP_FACT_HERO_ARTIFACTS_CHANGED,
  APP_FACT_TOWN_BUILDING_BUILT,
  APP_UI_TOWN_HALL_OPENED
} from '../events.js'

const GRAIL_SUBJECT = 'town.grail'

export const registerTownGrailModule = defineModule(
  ({ emit, emitAll, state }) => {
    function heroBringingGrail(townId) {
      const current = state.get()
      if (
        townOwner(current, townId) !== activePlayer(current) ||
        builtIn(current, townId).has(GRAIL_BUILDING)
      ) {
        return null
      }
      const hero = heroById(current, heroIdAt(current, townTile(current, townId)))
      return carriesGrail(hero?.artifacts) ? hero : null
    }

    function requestHall(townId) {
      if (!heroBringingGrail(townId)) {
        emit(APP_UI_TOWN_HALL_OPENED, { entityId: townId })
        return
      }
      emit(APP_UI_NOTICE_OPENED, {
        title: null,
        message: HOME_OF_THE_GRAIL_QUESTION,
        isQuestion: true,
        subject: { kind: GRAIL_SUBJECT, townId }
      })
    }

    function answer({ choice, subject: { townId } }) {
      const hero = choice === 'yes' ? heroBringingGrail(townId) : null
      if (!hero) {
        emit(APP_UI_TOWN_HALL_OPENED, { entityId: townId })
        return
      }
      settleGrail(hero, townId)
    }

    function settleWithoutAsking({ heroId, townId }) {
      const hero = heroBringingGrail(townId)
      if (hero?.id === heroId) {
        settleGrail(hero, townId)
      }
    }

    function settleGrail(hero, townId) {
      emitAll([
        {
          type: APP_FACT_HERO_ARTIFACTS_CHANGED,
          detail: { heroId: hero.id, artifacts: withoutGrail(hero.artifacts) }
        },
        {
          type: APP_FACT_TOWN_BUILDING_BUILT,
          detail: { entityId: townId, buildingId: GRAIL_BUILDING }
        }
      ])
    }

    return {
      subscriptions: [
        {
          type: APP_COMMAND_TOWN_GRAIL_HOME_REQUESTED,
          handler: ({ detail }) => settleWithoutAsking(detail)
        },
        {
          type: APP_COMMAND_TOWN_HALL_OPEN_REQUESTED,
          handler: ({ detail }) => requestHall(detail.entityId)
        },
        {
          type: APP_UI_INTERACTION_MODAL_CONFIRMED,
          handler: ({ detail }) => {
            if (detail.subject?.kind === GRAIL_SUBJECT) {
              answer(detail)
            }
          }
        }
      ]
    }
  },
  {
    id: 'town-grail',
    phase: 'domain',
    consumes: [
      APP_COMMAND_TOWN_GRAIL_HOME_REQUESTED,
      APP_COMMAND_TOWN_HALL_OPEN_REQUESTED,
      APP_UI_INTERACTION_MODAL_CONFIRMED
    ],
    produces: [
      APP_FACT_HERO_ARTIFACTS_CHANGED,
      APP_FACT_TOWN_BUILDING_BUILT,
      APP_UI_NOTICE_OPENED,
      APP_UI_TOWN_HALL_OPENED
    ]
  }
)
