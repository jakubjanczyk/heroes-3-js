import { isTown } from '../../../game/domain/entity-queries.js'
import { describeSecondarySkill } from '../../../game/heroes/secondary-skills.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import { resourcesOf } from '../../../game/heroes/state/kingdoms.js'
import { builtIn, townType } from '../../../game/heroes/state/towns.js'
import { townBuildingsCatalogue } from '../../../game/heroes/town-buildings.js'
import { UNIVERSITY_COST, universitySkillStates } from '../../../game/heroes/university.js'
import { heroIdAt, heroOwner, viewingPlayer } from '../../../game/state/queries.js'
import {
  APP_COMMAND_UNIVERSITY_LEARN_REQUESTED,
  APP_COMMAND_UNIVERSITY_OPEN_REQUESTED,
  APP_FACT_HERO_SECONDARY_SKILL_LEARNED,
  APP_FACT_RESOURCES_SPENT,
  APP_FACT_WORLD_READY,
  APP_UI_UNIVERSITY_UPDATED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'

const LEARNED_LEVEL = 'BASIC'

export const registerUniversityModule = defineModule(
  ({ emit, emitAll, state }) => {
    let definitions = {}
    let townsById = new Map()

    function universityIn(townId) {
      const current = state.get()
      const { buildings } = townBuildingsCatalogue(definitions, townType(current, townId))
      const built = builtIn(current, townId)
      return [...built].map((id) => buildings[id]).find((building) => building?.university)
    }

    function visitorOf(townId) {
      const current = state.get()
      const town = townsById.get(townId)
      const university = town && universityIn(townId)
      const heroId = university && heroIdAt(current, town.tile)
      if (!heroId || heroOwner(current, heroId) !== viewingPlayer(current)) {
        return null
      }
      const hero = heroById(current, heroId)
      return hero ? { university, heroId, hero } : null
    }

    function goldOf() {
      const current = state.get()
      return resourcesOf(current, viewingPlayer(current))?.GOLD_PILE ?? 0
    }

    function statesOf({ university, hero }) {
      return universitySkillStates({
        hero,
        heroClass: definitions.heroClasses?.[hero.heroClass] ?? null,
        skills: university.university
      })
    }

    function describe({ skill, state: skillState }) {
      const { name, title, description } = describeSecondarySkill(
        { skill, level: LEARNED_LEVEL },
        definitions
      )
      return { skill, name, title, description, state: skillState }
    }

    function show(townId) {
      const visitor = visitorOf(townId)
      if (!visitor) {
        return
      }
      emit(APP_UI_UNIVERSITY_UPDATED, {
        entityId: townId,
        heroId: visitor.heroId,
        title: visitor.university.name,
        cost: UNIVERSITY_COST.GOLD_PILE,
        canAfford: goldOf() >= UNIVERSITY_COST.GOLD_PILE,
        skills: statesOf(visitor).map(describe)
      })
    }

    function learn({ entityId, heroId, skill }) {
      const visitor = visitorOf(entityId)
      if (!visitor || visitor.heroId !== heroId || goldOf() < UNIVERSITY_COST.GOLD_PILE) {
        return
      }
      const offered = statesOf(visitor).find((candidate) => candidate.skill === skill)
      if (offered?.state !== 'learnable') {
        return
      }
      emitAll([
        {
          type: APP_FACT_RESOURCES_SPENT,
          detail: {
            player: viewingPlayer(state.get()),
            resources: { ...UNIVERSITY_COST },
            reason: 'university',
            entityId: heroId
          }
        },
        {
          type: APP_FACT_HERO_SECONDARY_SKILL_LEARNED,
          detail: { heroId, skill, level: LEARNED_LEVEL }
        }
      ])
      show(entityId)
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            definitions = event.detail.definitions ?? {}
            townsById = new Map(
              (event.detail.scenario?.entities ?? []).filter(isTown).map((town) => [town.id, town])
            )
          }
        },
        {
          type: APP_COMMAND_UNIVERSITY_OPEN_REQUESTED,
          handler: (event) => show(event.detail.entityId)
        },
        {
          type: APP_COMMAND_UNIVERSITY_LEARN_REQUESTED,
          handler: (event) => learn(event.detail)
        }
      ]
    }
  },
  {
    id: 'university',
    phase: 'domain',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_COMMAND_UNIVERSITY_OPEN_REQUESTED,
      APP_COMMAND_UNIVERSITY_LEARN_REQUESTED
    ],
    produces: [
      APP_FACT_RESOURCES_SPENT,
      APP_FACT_HERO_SECONDARY_SKILL_LEARNED,
      APP_UI_UNIVERSITY_UPDATED
    ]
  }
)
