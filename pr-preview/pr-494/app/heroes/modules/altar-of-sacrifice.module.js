import {
  artifactsForAltar,
  creaturesForAltar,
  maySacrificeArtifacts,
  maySacrificeCreatures,
  sacrificeArtifacts,
  sacrificeCreatures
} from '../../../game/heroes/altar-of-sacrifice.js'
import { describeCreatureWindows } from '../../../game/heroes/creature-window.js'
import { experienceToNextLevel } from '../../../game/heroes/hero-experience.js'
import { learningPercentOf } from '../../../game/heroes/secondary-skills.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import { heroIdAt, heroOwner, viewingPlayer } from '../../../game/state/queries.js'
import { APP_FACT_WORLD_READY } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_ALTAR_CREATURES_SACRIFICE_REQUESTED,
  APP_COMMAND_ALTAR_SACRIFICE_REQUESTED,
  APP_COMMAND_HERO_EXPERIENCE_GAIN_REQUESTED,
  APP_COMMAND_MARKETPLACE_OPEN_REQUESTED,
  APP_FACT_HERO_ARMY_CHANGED,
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
      return heroById(current, heroId)
    }

    function creaturesOffer(hero) {
      const windows = describeCreatureWindows({ stacks: hero.army, hero, definitions })
      return {
        learningPercent: learningPercentOf(hero),
        stacks: creaturesForAltar(hero, definitions).map(
          (stack, slot) => stack && { ...stack, creatureWindow: windows[slot] }
        )
      }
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
        artifacts: maySacrificeArtifacts(hero, definitions)
          ? artifactsForAltar(hero, definitions)
          : null,
        creatures: maySacrificeCreatures(hero, definitions) ? creaturesOffer(hero) : null
      })
    }

    function gainExperience(entityId, heroId, amount) {
      emit(APP_COMMAND_HERO_EXPERIENCE_GAIN_REQUESTED, { heroId, amount })
      show(entityId)
    }

    function giveUpArtifacts({ entityId, places }) {
      const hero = visitorOf(entityId)
      const sacrificed =
        hero &&
        maySacrificeArtifacts(hero, definitions) &&
        sacrificeArtifacts(hero, places, definitions)
      if (sacrificed) {
        emit(APP_FACT_HERO_ARTIFACTS_CHANGED, { heroId: hero.id, artifacts: sacrificed.artifacts })
        gainExperience(entityId, hero.id, sacrificed.experience)
      }
    }

    function giveUpCreatures({ entityId, counts }) {
      const hero = visitorOf(entityId)
      const sacrificed =
        hero &&
        maySacrificeCreatures(hero, definitions) &&
        sacrificeCreatures(hero, counts, definitions)
      if (sacrificed) {
        emit(APP_FACT_HERO_ARMY_CHANGED, { heroId: hero.id, army: sacrificed.army })
        gainExperience(entityId, hero.id, sacrificed.experience)
      }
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
          handler: (event) => giveUpArtifacts(event.detail)
        },
        {
          type: APP_COMMAND_ALTAR_CREATURES_SACRIFICE_REQUESTED,
          handler: (event) => giveUpCreatures(event.detail)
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
      APP_COMMAND_ALTAR_SACRIFICE_REQUESTED,
      APP_COMMAND_ALTAR_CREATURES_SACRIFICE_REQUESTED
    ],
    produces: [
      APP_UI_ALTAR_UPDATED,
      APP_FACT_HERO_ARTIFACTS_CHANGED,
      APP_FACT_HERO_ARMY_CHANGED,
      APP_COMMAND_HERO_EXPERIENCE_GAIN_REQUESTED
    ]
  }
)
