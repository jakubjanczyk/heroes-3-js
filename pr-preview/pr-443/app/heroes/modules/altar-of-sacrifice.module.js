import {
  artifactsForAltar,
  maySacrificeArtifacts,
  sacrificeArtifacts
} from '../../../game/heroes/altar-of-sacrifice.js'
import { experienceToNextLevel } from '../../../game/heroes/hero-experience.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import { heroIdAt, heroOwner, viewingPlayer } from '../../../game/state/queries.js'
import { APP_FACT_WORLD_READY } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_ALTAR_SACRIFICE_REQUESTED,
  APP_COMMAND_HERO_EXPERIENCE_GAIN_REQUESTED,
  APP_COMMAND_MARKETPLACE_OPEN_REQUESTED,
  APP_FACT_HERO_ARTIFACTS_CHANGED,
  APP_UI_ALTAR_UPDATED
} from '../events.js'

export const registerAltarOfSacrificeModule = defineModule(
  ({ emit, state }) => {
    let definitions = {}
    let altars = new Map()

    function visitorOf(entityId) {
      const current = state.get()
      const heroId = altars.has(entityId) && heroIdAt(current, altars.get(entityId).tile)
      if (!heroId || heroOwner(current, heroId) !== viewingPlayer(current)) {
        return null
      }
      const hero = heroById(current, heroId)
      return hero && maySacrificeArtifacts(hero, definitions) ? hero : null
    }

    function show(entityId) {
      const hero = visitorOf(entityId)
      if (!hero) {
        return
      }
      emit(APP_UI_ALTAR_UPDATED, {
        entityId,
        heroName: hero.name,
        experienceToNextLevel: experienceToNextLevel(hero.experience),
        artifacts: artifactsForAltar(hero, definitions)
      })
    }

    function sacrifice({ entityId, places }) {
      const hero = visitorOf(entityId)
      const sacrificed = hero && sacrificeArtifacts(hero, places, definitions)
      if (!sacrificed) {
        return
      }
      emit(APP_FACT_HERO_ARTIFACTS_CHANGED, { heroId: hero.id, artifacts: sacrificed.artifacts })
      emit(APP_COMMAND_HERO_EXPERIENCE_GAIN_REQUESTED, {
        heroId: hero.id,
        amount: sacrificed.experience
      })
      show(entityId)
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            definitions = event.detail.definitions ?? {}
            altars = new Map(
              event.detail.scenario.entities
                .filter(
                  ({ kind, type }) => kind === 'MARKET' && definitions.markets?.[type]?.sacrifices
                )
                .map((entity) => [entity.id, entity])
            )
          }
        },
        {
          type: APP_COMMAND_MARKETPLACE_OPEN_REQUESTED,
          handler: (event) => show(event.detail.entityId)
        },
        {
          type: APP_COMMAND_ALTAR_SACRIFICE_REQUESTED,
          handler: (event) => sacrifice(event.detail)
        }
      ]
    }
  },
  {
    id: 'altar-of-sacrifice',
    phase: 'domain',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_COMMAND_MARKETPLACE_OPEN_REQUESTED,
      APP_COMMAND_ALTAR_SACRIFICE_REQUESTED
    ],
    produces: [
      APP_UI_ALTAR_UPDATED,
      APP_FACT_HERO_ARTIFACTS_CHANGED,
      APP_COMMAND_HERO_EXPERIENCE_GAIN_REQUESTED
    ]
  }
)
