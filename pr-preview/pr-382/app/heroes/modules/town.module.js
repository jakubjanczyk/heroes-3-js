import { sameTile } from '../../../engine/tile-utils.js'
import { isTown } from '../../../game/domain/entity-queries.js'
import { canDismissStack, moveStack, splitStack } from '../../../game/heroes/army-exchange.js'
import {
  addToArmy,
  describeRecruit,
  describeTownCreatures
} from '../../../game/heroes/creature-recruitment.js'
import { describeCreatureWindows } from '../../../game/heroes/creature-window.js'
import { getTownName } from '../../../game/heroes/entity-behaviors/town.js'
import { describeFort } from '../../../game/heroes/fort-window.js'
import { getHeroArmy, getTownGarrison } from '../../../game/heroes/hero-army.js'
import { upgradeOfStack } from '../../../game/heroes/state/armies.js'
import { buildingContextOf } from '../../../game/heroes/state/building-context.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import { resourcesOf } from '../../../game/heroes/state/kingdoms.js'
import { flaggedDwellingsOf } from '../../../game/heroes/state/map-objects.js'
import {
  availableCreatures,
  builtIn,
  dailyIncomeOf,
  hasBuiltToday,
  isDefendedAgainst,
  producedThisWeek,
  summoningPortalOf,
  townGarrison,
  townIdsOf,
  townOwner,
  townType
} from '../../../game/heroes/state/towns.js'
import { NOTHING_TO_SUMMON } from '../../../game/heroes/summoning-portal.js'
import {
  BUILDING_STATUS,
  buildingStatus,
  describeHall,
  describeTownBox,
  isTownNextToWater,
  townBuildingsCatalogue
} from '../../../game/heroes/town-buildings.js'
import { describeTownPicture } from '../../../game/heroes/town-picture.js'
import { activePlayer, heroIdAt, heroOwner, viewingPlayer } from '../../../game/state/queries.js'
import {
  APP_COMMAND_TILE_CLICKED,
  APP_COMMAND_TOWN_BUILD_REQUESTED,
  APP_COMMAND_TOWN_GARRISON_STACK_MOVE_REQUESTED,
  APP_COMMAND_TOWN_LEAVE_REQUESTED,
  APP_COMMAND_TOWN_OPEN_REQUESTED,
  APP_COMMAND_TOWN_RECRUIT_REQUESTED,
  APP_COMMAND_TOWN_STACK_MOVE_REQUESTED,
  APP_COMMAND_TOWN_STACK_SPLIT_REQUESTED,
  APP_FACT_ENTITY_REMOVED,
  APP_FACT_HERO_ARMY_CHANGED,
  APP_FACT_HERO_CREATURES_SOLD,
  APP_FACT_HERO_HIRED,
  APP_FACT_INTERACTION_REACHED,
  APP_FACT_MOVE_FINISHED,
  APP_FACT_MOVE_STARTED,
  APP_FACT_RESOURCES_SPENT,
  APP_FACT_TOWN_BUILDING_BUILT,
  APP_FACT_TOWN_CAPTURED,
  APP_FACT_TOWN_CREATURES_RECRUITED,
  APP_FACT_TOWN_GARRISON_CHANGED,
  APP_FACT_TOWN_LEFT,
  APP_FACT_TOWN_OPENED,
  APP_FACT_TOWN_VISITED,
  APP_FACT_WORLD_READY,
  APP_UI_ADVENTURE_MAP_COVERED,
  APP_UI_ADVENTURE_MAP_UNCOVERED,
  APP_UI_HERO_SELECTED,
  APP_UI_INTERACTION_MODAL_CLOSED,
  APP_UI_INTERACTION_MODAL_OPENED,
  APP_UI_SYSTEM_OPTIONS_CLOSED,
  APP_UI_SYSTEM_OPTIONS_OPENED,
  APP_UI_TOWN_MESSAGE_OPENED,
  APP_UI_TOWN_SELECTED,
  APP_UI_TOWN_UPDATED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import { createMapObjects } from '../map-objects.js'

const NO_ROOM_IN_GARRISON = 'There is no room in the garrison for this army.'

export const registerTownModule = defineModule(
  ({ emit, emitAll, state }) => {
    const mapObjects = createMapObjects(state)
    let townsById = new Map()
    let townIdsNextToWater = new Set()
    let definitions = {}
    let openTownId = null
    let selectedTownId = null
    // As for moving the hero, map clicks count only while nothing covers the map and the hero
    // stands still.
    const mapBlockers = new Set()

    function isActivePlayersTown(townId) {
      const current = state.get()
      return townOwner(current, townId) === activePlayer(current)
    }

    function nameOf(townId) {
      return getTownName({ entity: townsById.get(townId), definitions })
    }

    function treasuryOf(townId) {
      return resourcesOf(state.get(), townOwner(state.get(), townId))
    }

    function buildingContext(townId) {
      return buildingContextOf(state.get(), townId, {
        isNextToWater: townIdsNextToWater.has(townId)
      })
    }

    function catalogueOf(townId) {
      return townBuildingsCatalogue(definitions, townsById.get(townId)?.type)
    }

    function flaggedDwellingsOfOwner(townId) {
      const current = state.get()
      return flaggedDwellingsOf(current, townOwner(current, townId), definitions)
    }

    function creaturesOf(townId) {
      return describeTownCreatures({
        buildings: catalogueOf(townId).buildings,
        built: builtIn(state.get(), townId),
        monsters: definitions.monsters,
        resources: definitions.resources,
        available: availableCreatures(state.get(), townId),
        treasury: treasuryOf(townId),
        flaggedDwellings: flaggedDwellingsOfOwner(townId)
      })
    }

    function portalOfferOf(townId) {
      const portal = summoningPortalOf(state.get(), townId)
      if (!portal) {
        return null
      }
      return {
        available: portal.count,
        recruits: [
          describeRecruit({
            creature: portal.creature,
            monsters: definitions.monsters,
            resources: definitions.resources,
            available: portal.count,
            treasury: treasuryOf(townId)
          })
        ]
      }
    }

    function offerOf(entityId, { tier, source }) {
      return source === 'portal' ? portalOfferOf(entityId) : creaturesOf(entityId)[tier - 1]
    }

    function recruit({ entityId, tier, source, creature, count }) {
      const recruitable = offerOf(entityId, { tier, source })?.recruits.find(
        (recruit) => recruit.creature === creature
      )
      if (
        !isActivePlayersTown(entityId) ||
        !recruitable ||
        count < 1 ||
        count > recruitable.maxCount
      ) {
        return
      }

      const garrison = addToArmy(townGarrison(state.get(), entityId), creature, count)
      if (!garrison) {
        emit(APP_UI_TOWN_MESSAGE_OPENED, { message: NO_ROOM_IN_GARRISON })
        return
      }

      const cost = definitions.monsters[creature].cost
      emitAll([
        {
          type: APP_FACT_RESOURCES_SPENT,
          detail: {
            player: townOwner(state.get(), entityId),
            resources: Object.fromEntries(
              Object.entries(cost).map(([resourceType, amount]) => [resourceType, amount * count])
            ),
            reason: 'town.recruit',
            entityId
          }
        },
        {
          type: APP_FACT_TOWN_CREATURES_RECRUITED,
          detail: { entityId, tier, creature, count, ...(source ? { source } : {}) }
        },
        { type: APP_FACT_TOWN_GARRISON_CHANGED, detail: { entityId, garrison } }
      ])
    }

    function build({ entityId, buildingId }) {
      const building = catalogueOf(entityId).buildings[buildingId]
      const status =
        building && buildingStatus({ buildingId, building, ...buildingContext(entityId) })
      if (isActivePlayersTown(entityId) && status === BUILDING_STATUS.BUILDABLE) {
        emitAll([
          {
            type: APP_FACT_RESOURCES_SPENT,
            detail: {
              player: townOwner(state.get(), entityId),
              resources: { ...building.cost },
              reason: 'town.building',
              entityId,
              buildingId
            }
          },
          { type: APP_FACT_TOWN_BUILDING_BUILT, detail: { entityId, buildingId } }
        ])
      }
    }

    function visitingHeroOf(townId) {
      return heroById(state.get(), heroIdAt(state.get(), townsById.get(townId).tile))
    }

    // Between the town's garrison and its visiting hero, or within either. `rearrange` is the
    // army-exchange rule applied to the armies, returning them changed or null.
    function rearrangeArmiesInTown(entityId, rearrange) {
      if (!townsById.has(entityId) || !isActivePlayersTown(entityId)) {
        return
      }

      const hero = visitingHeroOf(entityId)
      const armies = { garrison: townGarrison(state.get(), entityId) }
      if (hero) {
        armies.hero = hero.army
      }
      const changed = rearrange(armies)
      if (!changed) {
        return
      }

      emitAll([
        ...(changed.hero === armies.hero
          ? []
          : [
              { type: APP_FACT_HERO_ARMY_CHANGED, detail: { heroId: hero.id, army: changed.hero } }
            ]),
        ...(changed.garrison === armies.garrison
          ? []
          : [
              {
                type: APP_FACT_TOWN_GARRISON_CHANGED,
                detail: { entityId, garrison: changed.garrison }
              }
            ])
      ])
    }

    function moveGarrisonStack(entityId, from, to) {
      const garrison = townGarrison(state.get(), entityId)
      const changed = moveStack({ garrison }, from, to)
      if (changed) {
        emit(APP_FACT_TOWN_GARRISON_CHANGED, { entityId, garrison: changed.garrison })
      }
    }

    function upgradesOf(army = [], owner) {
      return army.map(
        (_, slot) => upgradeOfStack(state.get(), { ...owner, slot }, definitions)?.name ?? null
      )
    }

    function showTown() {
      const current = state.get()
      const visitingHero = visitingHeroOf(openTownId)
      const built = builtIn(current, openTownId)
      emit(APP_UI_TOWN_UPDATED, {
        entityId: openTownId,
        townType: townType(current, openTownId),
        name: nameOf(openTownId),
        garrison: getTownGarrison({
          entity: { garrison: townGarrison(current, openTownId) },
          definitions
        }),
        visitingHero: visitingHero
          ? {
              id: visitingHero.id,
              name: visitingHero.name,
              army: getHeroArmy({ entity: visitingHero, definitions }),
              canDismiss: canDismissStack(visitingHero.army, { isHero: true })
            }
          : null,
        creatureWindows: {
          garrison: describeCreatureWindows({
            stacks: townGarrison(current, openTownId),
            definitions
          }),
          hero: describeCreatureWindows({
            stacks: visitingHero?.army,
            hero: visitingHero,
            definitions
          })
        },
        upgrades: {
          garrison: upgradesOf(townGarrison(current, openTownId), { townId: openTownId }),
          hero: upgradesOf(visitingHero?.army, { heroId: visitingHero?.id })
        },
        ownedTowns: townIdsOf(state.get(), viewingPlayer(state.get())).map((townId) => ({
          entityId: townId,
          name: nameOf(townId),
          builtToday: hasBuiltToday(state.get(), townId)
        })),
        goldIncome: dailyIncomeOf(current.towns.byId[openTownId], definitions).GOLD_PILE ?? 0,
        hallIcon: describeTownBox({ catalogue: catalogueOf(openTownId), built }).hall,
        creatures: creaturesOf(openTownId),
        summoningPortal: { offer: portalOfferOf(openTownId), emptyMessage: NOTHING_TO_SUMMON },
        fort: describeFort({
          buildings: catalogueOf(openTownId).buildings,
          built,
          monsters: definitions.monsters,
          available: availableCreatures(current, openTownId),
          flaggedDwellings: flaggedDwellingsOfOwner(openTownId)
        }),
        picture: describeTownPicture({
          ...catalogueOf(openTownId),
          built,
          monsters: definitions.monsters,
          producedThisWeek: producedThisWeek(current, openTownId),
          resources: definitions.resources,
          available: availableCreatures(current, openTownId)
        }),
        hall: describeHall({
          catalogue: catalogueOf(openTownId),
          resources: definitions.resources,
          ...buildingContext(openTownId)
        })
      })
    }

    function openTown(townId) {
      if (isActivePlayersTown(townId) && townId !== openTownId) {
        emit(APP_FACT_TOWN_OPENED, { entityId: townId })
      }
    }

    // Clicking an owned town opens it; its entrance does so only while the town,
    // not the hero, is selected: with the hero selected, the hero walks in.
    function openTownClickedOn(tile) {
      const entity = mapObjects.getEntityAt(tile)
      if (!isTown(entity) || (sameTile(tile, entity.tile) && !selectedTownId)) {
        return
      }

      openTown(entity.id)
    }

    function blockMap(blocker) {
      return () => mapBlockers.add(blocker)
    }

    function unblockMap(blocker) {
      return () => mapBlockers.delete(blocker)
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            const { scenario } = event.detail
            mapObjects.onWorldReady(event.detail)
            const towns = scenario.entities.filter(isTown)
            townsById = new Map(towns.map((town) => [town.id, town]))
            townIdsNextToWater = new Set(
              towns.filter((town) => isTownNextToWater(town, event.detail.map)).map(({ id }) => id)
            )
            definitions = event.detail.definitions ?? {}
            openTownId = null
            selectedTownId = null
            mapBlockers.clear()
          }
        },
        ...[APP_FACT_HERO_ARMY_CHANGED, APP_FACT_HERO_CREATURES_SOLD, APP_FACT_HERO_HIRED].map(
          (type) => ({
            type,
            handler: () => {
              if (openTownId) {
                showTown()
              }
            }
          })
        ),
        { type: APP_FACT_MOVE_STARTED, handler: blockMap('moving') },
        {
          type: APP_FACT_MOVE_FINISHED,
          handler: () => {
            mapBlockers.delete('moving')
          }
        },
        {
          type: APP_FACT_INTERACTION_REACHED,
          handler: (event) => {
            const town = townsById.get(event.detail.entityId)
            const current = state.get()
            const owner = heroOwner(current, event.detail.heroId)
            if (
              town &&
              owner &&
              townOwner(current, town.id) !== owner &&
              !isDefendedAgainst(current, town.id, owner)
            ) {
              emit(APP_FACT_TOWN_CAPTURED, { entityId: town.id, owner })
            }
          }
        },
        {
          type: APP_FACT_TOWN_CAPTURED,
          handler: () => {
            if (openTownId) {
              showTown()
            }
          }
        },
        { type: APP_UI_ADVENTURE_MAP_COVERED, handler: blockMap('covered') },
        { type: APP_UI_ADVENTURE_MAP_UNCOVERED, handler: unblockMap('covered') },
        { type: APP_UI_INTERACTION_MODAL_OPENED, handler: blockMap('modal') },
        { type: APP_UI_INTERACTION_MODAL_CLOSED, handler: unblockMap('modal') },
        { type: APP_UI_SYSTEM_OPTIONS_OPENED, handler: blockMap('system options') },
        { type: APP_UI_SYSTEM_OPTIONS_CLOSED, handler: unblockMap('system options') },
        {
          type: APP_UI_TOWN_SELECTED,
          handler: (event) => {
            selectedTownId = event.detail.entityId
          }
        },
        {
          type: APP_UI_HERO_SELECTED,
          handler: () => {
            selectedTownId = null
          }
        },
        {
          type: APP_COMMAND_TILE_CLICKED,
          handler: (event) => {
            if (mapBlockers.size === 0) {
              openTownClickedOn(event.detail.tile)
            }
          }
        },
        {
          type: APP_COMMAND_TOWN_OPEN_REQUESTED,
          handler: (event) => openTown(event.detail.entityId)
        },
        {
          type: APP_FACT_TOWN_VISITED,
          handler: (event) => {
            openTownId = event.detail.entityId
            showTown()
          }
        },
        {
          type: APP_FACT_TOWN_OPENED,
          handler: (event) => {
            openTownId = event.detail.entityId
            showTown()
          }
        },
        {
          type: APP_COMMAND_TOWN_LEAVE_REQUESTED,
          handler: () => {
            if (openTownId) {
              emit(APP_FACT_TOWN_LEFT, { entityId: openTownId })
            }
          }
        },
        {
          type: APP_FACT_TOWN_LEFT,
          handler: () => {
            openTownId = null
          }
        },
        { type: APP_COMMAND_TOWN_BUILD_REQUESTED, handler: (event) => build(event.detail) },
        { type: APP_COMMAND_TOWN_RECRUIT_REQUESTED, handler: (event) => recruit(event.detail) },
        {
          type: APP_COMMAND_TOWN_STACK_MOVE_REQUESTED,
          handler: ({ detail: { entityId, from, to } }) =>
            rearrangeArmiesInTown(entityId, (armies) => moveStack(armies, from, to))
        },
        {
          type: APP_COMMAND_TOWN_GARRISON_STACK_MOVE_REQUESTED,
          handler: ({ detail: { entityId, from, to } }) => moveGarrisonStack(entityId, from, to)
        },
        {
          type: APP_COMMAND_TOWN_STACK_SPLIT_REQUESTED,
          handler: ({ detail: { entityId, from, to, count } }) =>
            rearrangeArmiesInTown(entityId, (armies) => splitStack(armies, from, to, count))
        },
        {
          type: APP_FACT_TOWN_GARRISON_CHANGED,
          handler: () => {
            if (openTownId) {
              showTown()
            }
          }
        },
        {
          type: APP_FACT_ENTITY_REMOVED,
          handler: () => {
            if (openTownId) {
              showTown()
            }
          }
        },
        {
          type: APP_FACT_TOWN_BUILDING_BUILT,
          handler: () => {
            if (openTownId) {
              showTown()
            }
          }
        }
      ]
    }
  },
  {
    id: 'town',
    phase: 'domain',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_FACT_ENTITY_REMOVED,
      APP_FACT_HERO_ARMY_CHANGED,
      APP_FACT_HERO_CREATURES_SOLD,
      APP_FACT_HERO_HIRED,
      APP_FACT_MOVE_STARTED,
      APP_FACT_MOVE_FINISHED,
      APP_FACT_INTERACTION_REACHED,
      APP_FACT_TOWN_CAPTURED,
      APP_UI_ADVENTURE_MAP_COVERED,
      APP_UI_ADVENTURE_MAP_UNCOVERED,
      APP_UI_INTERACTION_MODAL_OPENED,
      APP_UI_INTERACTION_MODAL_CLOSED,
      APP_UI_SYSTEM_OPTIONS_OPENED,
      APP_UI_SYSTEM_OPTIONS_CLOSED,
      APP_UI_TOWN_SELECTED,
      APP_UI_HERO_SELECTED,
      APP_COMMAND_TILE_CLICKED,
      APP_COMMAND_TOWN_OPEN_REQUESTED,
      APP_FACT_TOWN_VISITED,
      APP_FACT_TOWN_OPENED,
      APP_COMMAND_TOWN_LEAVE_REQUESTED,
      APP_FACT_TOWN_LEFT,
      APP_COMMAND_TOWN_BUILD_REQUESTED,
      APP_COMMAND_TOWN_RECRUIT_REQUESTED,
      APP_COMMAND_TOWN_STACK_MOVE_REQUESTED,
      APP_COMMAND_TOWN_GARRISON_STACK_MOVE_REQUESTED,
      APP_COMMAND_TOWN_STACK_SPLIT_REQUESTED,
      APP_FACT_TOWN_BUILDING_BUILT,
      APP_FACT_TOWN_GARRISON_CHANGED
    ],
    produces: [
      APP_UI_TOWN_UPDATED,
      APP_FACT_HERO_ARMY_CHANGED,
      APP_FACT_RESOURCES_SPENT,
      APP_FACT_TOWN_BUILDING_BUILT,
      APP_FACT_TOWN_CREATURES_RECRUITED,
      APP_FACT_TOWN_GARRISON_CHANGED,
      APP_UI_TOWN_MESSAGE_OPENED,
      APP_FACT_TOWN_OPENED,
      APP_FACT_TOWN_LEFT,
      APP_FACT_TOWN_CAPTURED
    ]
  }
)
