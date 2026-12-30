import { isTown } from '../../../game/heroes/entity-kinds.js'
import { describeSecondarySkill } from '../../../game/heroes/secondary-skills.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import { resourcesOf } from '../../../game/heroes/state/kingdoms.js'
import { builtIn, townType } from '../../../game/heroes/state/towns.js'
import { universitySkillsOf } from '../../../game/heroes/state/universities.js'
import { townBuildingsCatalogue } from '../../../game/heroes/town-buildings.js'
import {
  rollUniversitySkills,
  UNIVERSITY_COST,
  universitySkillStates
} from '../../../game/heroes/university.js'
import { heroIdAt, heroOwner, viewingPlayer } from '../../../game/state/queries.js'
import { APP_FACT_WORLD_READY } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_UNIVERSITY_LEARN_REQUESTED,
  APP_COMMAND_UNIVERSITY_OPEN_REQUESTED,
  APP_FACT_HERO_SECONDARY_SKILL_LEARNED,
  APP_FACT_RESOURCES_SPENT,
  APP_FACT_UNIVERSITY_SKILLS_ROLLED,
  APP_UI_UNIVERSITY_UPDATED
} from '../events.js'

const LEARNED_LEVEL = 'BASIC'

export const registerUniversityModule = defineModule(
  ({ emit, emitAll, config, state }) => {
    const random = typeof config?.random === 'function' ? config.random : Math.random
    let definitions = {}
    let townsById = new Map()
    let universitiesById = new Map()

    function universityIn(townId) {
      const current = state.get()
      const { buildings } = townBuildingsCatalogue(definitions, townType(current, townId))
      const built = builtIn(current, townId)
      return [...built].map((id) => buildings[id]).find((building) => building?.university)
    }

    function townUniversity(townId) {
      const town = townsById.get(townId)
      const building = town && universityIn(townId)
      return building ? { tile: town.tile, name: building.name, skills: building.university } : null
    }

    function mapUniversity(entityId) {
      const entity = universitiesById.get(entityId)
      if (!entity) {
        return null
      }
      const definition = definitions.universities?.[entity.type]
      return {
        tile: entity.tile,
        name: definition?.name,
        skills: universitySkillsOf(state.get(), entityId) ?? entity.skills ?? null
      }
    }

    function visitorOf(entityId) {
      const current = state.get()
      const university = townUniversity(entityId) ?? mapUniversity(entityId)
      const heroId = university && heroIdAt(current, university.tile)
      if (!heroId || heroOwner(current, heroId) !== viewingPlayer(current)) {
        return null
      }
      const hero = heroById(current, heroId)
      return hero ? { university, heroId, hero } : null
    }

    function rollFor(entityId) {
      const entity = universitiesById.get(entityId)
      if (!entity || universitySkillsOf(state.get(), entityId)) {
        return
      }
      const definition = definitions.universities?.[entity.type] ?? {}
      const allSkills = Object.keys(definitions.secondarySkills ?? {})
      const skills =
        entity.skills ??
        rollUniversitySkills({
          skills: allSkills,
          count: definition.skillCount ?? 4,
          neverOffers: definition.neverOffers,
          random
        })
      emit(APP_FACT_UNIVERSITY_SKILLS_ROLLED, {
        entityId,
        skills: allSkills.filter((skill) => skills.includes(skill))
      })
    }

    function goldOf() {
      const current = state.get()
      return resourcesOf(current, viewingPlayer(current))?.GOLD_PILE ?? 0
    }

    function statesOf({ university, hero }) {
      return universitySkillStates({
        hero,
        heroClass: definitions.heroClasses?.[hero.heroClass] ?? null,
        skills: university.skills
      })
    }

    function describe({ skill, state: skillState }) {
      const { name, title, description } = describeSecondarySkill(
        { skill, level: LEARNED_LEVEL },
        definitions
      )
      return { skill, name, title, description, state: skillState }
    }

    function show(entityId) {
      const visitor = visitorOf(entityId)
      if (!visitor) {
        return
      }
      emit(APP_UI_UNIVERSITY_UPDATED, {
        entityId,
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
            universitiesById = new Map(
              (event.detail.scenario?.entities ?? [])
                .filter((entity) => entity.kind === 'UNIVERSITY')
                .map((entity) => [entity.id, entity])
            )
          }
        },
        {
          type: APP_COMMAND_UNIVERSITY_OPEN_REQUESTED,
          handler: (event) => {
            rollFor(event.detail.entityId)
            show(event.detail.entityId)
          }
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
      APP_FACT_UNIVERSITY_SKILLS_ROLLED,
      APP_FACT_RESOURCES_SPENT,
      APP_FACT_HERO_SECONDARY_SKILL_LEARNED,
      APP_UI_UNIVERSITY_UPDATED
    ]
  }
)
