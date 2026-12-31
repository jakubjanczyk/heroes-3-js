import { isHero } from '../../../game/domain/entity-queries.js'
import { startingArtifacts } from '../../../game/heroes/artifacts.js'
import { canGrailBeDugUp } from '../../../game/heroes/digging.js'
import { isTown } from '../../../game/heroes/entity-kinds.js'
import { getHeroArmy } from '../../../game/heroes/hero-army.js'
import { getHeroLuck, getHeroMorale } from '../../../game/heroes/morale-and-luck.js'
import { fullMovementPoints } from '../../../game/heroes/movement-points.js'
import { getHeroPrimarySkills } from '../../../game/heroes/primary-skills.js'
import { prisonersOf, prisonersStillHeld } from '../../../game/heroes/prisoners.js'
import { rollRumour, rumourText } from '../../../game/heroes/rumours.js'
import { startingSecondarySkills } from '../../../game/heroes/secondary-skills.js'
import { maxSpellPoints } from '../../../game/heroes/spell-points.js'
import { buriedGrail } from '../../../game/heroes/state/grail.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import { kingdomReports } from '../../../game/heroes/state/kingdom-report.js'
import { resourcesOf } from '../../../game/heroes/state/kingdoms.js'
import { tavernOf } from '../../../game/heroes/state/tavern.js'
import { builtIn, townOwner } from '../../../game/heroes/state/towns.js'
import {
  canHire,
  describeHeroForHire,
  HEROES_FOR_HIRE,
  heroPool,
  isBackFromBattle,
  rollHeroesForHire,
  startingTownTypes,
  withHeroesWhoLeft
} from '../../../game/heroes/tavern.js'
import { DEFAULT_PLAYER } from '../../../game/state/core-slices.js'
import {
  activePlayer,
  heroIdAt,
  heroIdsOf,
  heroMovementPoints,
  turnNumber
} from '../../../game/state/queries.js'
import { APP_FACT_HERO_HIRED, APP_FACT_HERO_SELECTED, APP_FACT_WORLD_READY } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_TAVERN_HIRE_REQUESTED,
  APP_COMMAND_TAVERN_OPEN_REQUESTED,
  APP_FACT_RESOURCES_SPENT,
  APP_FACT_TAVERN_HEROES_OFFERED,
  APP_FACT_TOWN_LEFT,
  APP_UI_TAVERN_UPDATED
} from '../events.js'

const HIRED_HERO_ID_PREFIX = 'hired-hero-'

// The tavern of a player's town: the two heroes their taverns offer this week, rolled the first
// time one opens, and hiring one of them.
export const registerTavernModule = defineModule(
  ({ emit, emitAll, config, state }) => {
    const random = typeof config?.random === 'function' ? config.random : Math.random
    let definitions = {}
    let entities = []
    let map = null
    let townsById = new Map()
    let pool = []
    let townTypesStartedAs = {}
    let scenarioRumours = []
    let openTownId = null

    function heroNamesOnMap(current) {
      const heroNames = Object.keys(current.heroes)
        .filter((heroId) => !current.heroes[heroId].removed)
        .map((heroId) => heroById(current, heroId)?.name)
      return [...heroNames, ...prisonersStillHeld(entities, current).map(({ name }) => name)]
    }

    function heroesWhoLeft(current) {
      return Object.keys(current.heroes)
        .filter((heroId) => current.heroes[heroId].removed)
        .map((heroId) => ({ id: heroId, name: heroById(current, heroId)?.name }))
    }

    function hasTavern(townId) {
      const current = state.get()
      return (
        townOwner(current, townId) === activePlayer(current) &&
        builtIn(current, townId).has('TAVERN')
      )
    }

    function offerHeroes({ player, kept, rumour, hiredName }) {
      return {
        type: APP_FACT_TAVERN_HEROES_OFFERED,
        detail: {
          player,
          heroes: rollHeroesForHire({
            pool: withHeroesWhoLeft(pool, heroesWhoLeft(state.get())),
            heroClasses: definitions.heroClasses,
            heroNamesOnMap: [...heroNamesOnMap(state.get()), ...(hiredName ? [hiredName] : [])],
            kept,
            isReplacement: Boolean(hiredName),
            startingTownType: townTypesStartedAs[player],
            random
          }),
          rumour
        }
      }
    }

    function hiringAllowed(townId) {
      const current = state.get()
      const player = townOwner(current, townId)
      return canHire({
        resources: resourcesOf(current, player),
        cost: definitions.tavern?.cost,
        heroCount: heroIdsOf(current, player).length,
        isHeroInTown: heroIdAt(current, townsById.get(townId).tile) !== null
      })
    }

    // A hero who was on the map before comes back as they left; a new one with what they start
    // with. Only a hero straight back from a battle keeps the spell points they had left.
    function heroAsHired(hero) {
      const returning = hero.heroId ? heroById(state.get(), hero.heroId) : null
      if (!returning) {
        return {
          ...hero,
          secondarySkills: startingSecondarySkills(hero, definitions),
          artifacts: startingArtifacts(hero.warMachines, definitions)
        }
      }
      return { ...returning, army: hero.army, ...refilledSpellPoints(hero, returning) }
    }

    function refilledSpellPoints(offered, returning) {
      return isBackFromBattle(offered)
        ? {}
        : { spellPoints: maxSpellPoints({ entity: returning, definitions }) }
    }

    function describeHero(offered, slot) {
      const hero = heroAsHired(offered)
      return {
        slot,
        name: hero.name,
        description: describeHeroForHire(hero, definitions),
        skills: getHeroPrimarySkills({ entity: hero, definitions }),
        morale: getHeroMorale({ entity: hero, definitions }),
        luck: getHeroLuck({ entity: hero, definitions }),
        spellPoints: hero.spellPoints ?? maxSpellPoints({ entity: hero, definitions }),
        army: getHeroArmy({ entity: hero, definitions })
      }
    }

    function showTavern() {
      const current = state.get()
      const offer = tavernOf(current, townOwner(current, openTownId))
      emit(APP_UI_TAVERN_UPDATED, {
        entityId: openTownId,
        rumour: rumourText(offer?.rumour, {
          definitions,
          scenarioRumours,
          grailTile: buriedGrail(current)?.tile,
          map
        }),
        heroes: (offer?.heroes ?? [])
          .map((hero, slot) => hero && describeHero(hero, slot))
          .filter(Boolean),
        cost: definitions.tavern?.cost?.GOLD_PILE ?? 0,
        canHire: hiringAllowed(openTownId)
      })
    }

    function open(townId) {
      if (!townsById.has(townId) || !hasTavern(townId)) {
        return
      }

      openTownId = townId
      const player = townOwner(state.get(), townId)
      const offer = tavernOf(state.get(), player)
      if (offer && !offer.unrolled) {
        showTavern()
        return
      }

      const kept = Array.from(
        { length: HEROES_FOR_HIRE },
        (_slot, index) => offer?.heroes[index] ?? null
      )
      emitAll([offerHeroes({ player, kept, rumour: rumourOfTheWeek() })])
    }

    function rumourOfTheWeek() {
      const current = state.get()
      return rollRumour({
        definitions,
        scenarioRumours,
        kingdoms: kingdomReports(current, definitions),
        isGrailHidden: canGrailBeDugUp(current),
        turnNumber: turnNumber(current),
        random
      })
    }

    // Hired back on the day they left, a hero has the movement points they had left.
    function movementPointsOnHiring(hero) {
      const current = state.get()
      if (hero.heroId && hero.turnNumber === turnNumber(current)) {
        return heroMovementPoints(current, hero.heroId)
      }
      const known = hero.heroId ? heroById(current, hero.heroId) : null
      const skills = known
        ? known.secondarySkills
        : startingSecondarySkills({ name: hero.name }, definitions)
      const max = fullMovementPoints(
        {
          name: hero.name,
          experience: known?.experience ?? hero.experience,
          army: hero.army,
          secondarySkills: skills
        },
        definitions
      )
      return { value: max, max }
    }

    function hire(townId, slot) {
      const current = state.get()
      const player = townOwner(current, townId)
      const offer = tavernOf(current, player)
      const hero = offer?.heroes[slot]
      if (!hero || !hasTavern(townId) || !hiringAllowed(townId)) {
        return
      }

      const heroId =
        hero.heroId ?? `${HIRED_HERO_ID_PREFIX}${Object.keys(current.heroes).length + 1}`
      const kept = offer.heroes.map((offered, index) => (index === slot ? null : offered))
      emitAll([
        {
          type: APP_FACT_RESOURCES_SPENT,
          detail: {
            player,
            resources: { ...definitions.tavern.cost },
            reason: 'tavern.hire',
            entityId: townId
          }
        },
        {
          type: APP_FACT_HERO_HIRED,
          detail: {
            heroId,
            player,
            tile: townsById.get(townId).tile,
            entityId: townId,
            name: hero.name,
            heroClass: hero.heroClass,
            army: hero.army,
            ...(hero.warMachines ? { warMachines: hero.warMachines } : {}),
            movementPoints: movementPointsOnHiring(hero),
            ...(hero.heroId ? refilledSpellPoints(hero, heroById(current, hero.heroId)) : {})
          }
        },
        offerHeroes({ player, kept, rumour: offer.rumour, hiredName: hero.name }),
        { type: APP_FACT_HERO_SELECTED, detail: { heroId, player } }
      ])
    }

    function showIfOpen() {
      if (openTownId) {
        showTavern()
      }
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            definitions = event.detail.definitions ?? {}
            entities = event.detail.scenario.entities
            map = event.detail.map
            scenarioRumours = event.detail.scenario.rumours ?? []
            townsById = new Map(entities.filter(isTown).map((town) => [town.id, town]))
            const heroesOnMap = entities
              .filter(isHero)
              .map(({ id }) => heroById(state.get(), id))
              .filter(Boolean)
            const startingHeroes = [...heroesOnMap, ...prisonersOf(entities)].map(
              ({ name, heroClass }) => ({ name, heroClass })
            )
            pool = heroPool(definitions.heroes, startingHeroes)
            townTypesStartedAs = startingTownTypes({
              towns: entities.filter((entity) => isTown(entity) && entity.owner),
              heroes: entities.filter(isHero).map(({ id, owner = DEFAULT_PLAYER }) => ({
                owner,
                heroClass: heroById(state.get(), id)?.heroClass
              })),
              heroClasses: definitions.heroClasses
            })
            openTownId = null
          }
        },
        {
          type: APP_COMMAND_TAVERN_OPEN_REQUESTED,
          handler: (event) => open(event.detail.entityId)
        },
        {
          type: APP_COMMAND_TAVERN_HIRE_REQUESTED,
          handler: (event) => {
            if (event.detail.entityId === openTownId) {
              hire(event.detail.entityId, event.detail.slot)
            }
          }
        },
        { type: APP_FACT_TAVERN_HEROES_OFFERED, handler: showIfOpen },
        { type: APP_FACT_RESOURCES_SPENT, handler: showIfOpen },
        {
          type: APP_FACT_HERO_HIRED,
          handler: () => {
            openTownId = null
          }
        },
        {
          type: APP_FACT_TOWN_LEFT,
          handler: () => {
            openTownId = null
          }
        }
      ]
    }
  },
  {
    id: 'tavern',
    phase: 'domain',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_COMMAND_TAVERN_OPEN_REQUESTED,
      APP_COMMAND_TAVERN_HIRE_REQUESTED,
      APP_FACT_TAVERN_HEROES_OFFERED,
      APP_FACT_RESOURCES_SPENT,
      APP_FACT_HERO_HIRED,
      APP_FACT_TOWN_LEFT
    ],
    produces: [
      APP_FACT_TAVERN_HEROES_OFFERED,
      APP_FACT_RESOURCES_SPENT,
      APP_FACT_HERO_HIRED,
      APP_FACT_HERO_SELECTED,
      APP_UI_TAVERN_UPDATED
    ]
  }
)
