import { sameTile } from '../../../engine/tile-utils.js'
import { createEntityBehaviors } from '../../../game/domain/entity-behaviors.js'
import { resolveMovementRules } from '../../../game/domain/movement/movement-rules.js'
import { carriesGrail } from '../../../game/heroes/artifacts.js'
import {
  COMPUTER_HERO_TARGET_KINDS,
  decideComputerHeroMove
} from '../../../game/heroes/computer-heroes.js'
import {
  decideDefender,
  decideGatherer,
  keptForFirstHero,
  townsInNeedOfDefender,
  townsToHireDefenderIn,
  townsToHireGathererIn
} from '../../../game/heroes/computer-hiring.js'
import {
  decideGarrisonTaken,
  decideTownRecruits,
  dwellingRecruitCount
} from '../../../game/heroes/computer-recruiting.js'
import { dangerByTownId } from '../../../game/heroes/computer-threats.js'
import { decideTownBuilding } from '../../../game/heroes/computer-towns.js'
import { isShipyard, isTown } from '../../../game/heroes/entity-kinds.js'
import { MOVEMENT_INTERACTION_KIND_DWELLING_VISIT } from '../../../game/heroes/interaction-kinds.js'
import {
  boatTileOf,
  canUseShipyard,
  currentBoatTileOf,
  isBoatAt
} from '../../../game/heroes/shipyard.js'
import {
  buildingContextOf,
  guildWorthContextOf
} from '../../../game/heroes/state/building-context.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import { dailyIncomeOfPlayer, resourcesOf } from '../../../game/heroes/state/kingdoms.js'
import { dwellingOwner } from '../../../game/heroes/state/map-objects.js'
import { tavernOf } from '../../../game/heroes/state/tavern.js'
import {
  townGarrison,
  townIdAt,
  townIdsOf,
  townOwner,
  townType
} from '../../../game/heroes/state/towns.js'
import { townBuildingsCatalogue } from '../../../game/heroes/town-buildings.js'
import { leftOver } from '../../../game/heroes/treasury.js'
import {
  activePlayer,
  gameResult,
  heroIdsOf,
  heroOwner,
  heroTile,
  isTileExplored,
  viewingPlayer
} from '../../../game/state/queries.js'
import { createHeroRoutes } from '../../../game/systems/hero-routes.js'
import { createMapEntities } from '../../../game/systems/map-entities.js'
import {
  APP_COMMAND_MOVE_REQUESTED,
  APP_FACT_HERO_MOVED,
  APP_FACT_MOVE_FINISHED,
  APP_FACT_PLAYER_TURN_ENDED,
  APP_FACT_WORLD_READY,
  APP_UI_INTERACTION_MODAL_CLOSED,
  APP_UI_RESTORE_COMPLETED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_DWELLING_RECRUIT_REQUESTED,
  APP_COMMAND_END_TURN_REQUESTED,
  APP_COMMAND_HERO_ADVENTURE_SPELL_CAST_REQUESTED,
  APP_COMMAND_HERO_BEST_ARTIFACTS_WEAR_REQUESTED,
  APP_COMMAND_HERO_DIG_REQUESTED,
  APP_COMMAND_MAGE_GUILD_LEARN_REQUESTED,
  APP_COMMAND_SHIPYARD_BUILD_REQUESTED,
  APP_COMMAND_TAVERN_HIRE_REQUESTED,
  APP_COMMAND_TAVERN_OFFER_REQUESTED,
  APP_COMMAND_TOWN_BUILD_REQUESTED,
  APP_COMMAND_TOWN_GRAIL_HOME_REQUESTED,
  APP_COMMAND_TOWN_RECRUIT_REQUESTED,
  APP_COMMAND_TOWN_STACK_MOVE_REQUESTED,
  APP_FACT_BATTLE_ENDED,
  APP_FACT_BATTLE_STARTED
} from '../events.js'

const MONOLITH_EXIT_SHOWN_MS = 500
const NO_OFFERED_BOATS = () => null

export const registerComputerPlayersModule = defineModule(
  ({ emit, config, state, screen }) => {
    const entityBehaviors = createEntityBehaviors(config?.content?.entityBehaviors)
    const movementRules = resolveMovementRules(config?.content?.movementRules)
    let planningHeroId = null
    let absentHeroId = null
    let standingAt = null
    let offeredBoatIdAt = NO_OFFERED_BOATS
    let castCrossing = null
    const heroRoutes = createHeroRoutes({
      entityBehaviors,
      movementRules,
      getState: state.get,
      getHeroId: () => planningHeroId,
      getAbsentHeroId: () => absentHeroId,
      getStandingAt: () => standingAt,
      getOfferedBoatIdAt: (tile) => offeredBoatIdAt(tile),
      getCastCrossing: () => castCrossing
    })
    const mapEntities = createMapEntities(state.get)
    let routePlanner = null
    let map = null
    let definitions = {}
    let townIdsWithWaterForBoats = new Set()
    // The computer player whose turn is being played, and its heroes still to move.
    let turn = null
    // The player fights a battle a computer hero started, then reads what it led to, before the
    // computer player's turn goes on. An unseen battle ends while its start is still being heard,
    // so the ends can be counted before the starts.
    let battlesStarted = 0
    let battlesEnded = 0
    let isWaitingForPlayer = false
    // Steps under the fog take no time, so without a rest the map view would leave the monolith a
    // hero came out of before the player sees it.
    let isExitToBeShown = false
    let exitShownTimer = null

    // The routes of `heroId`, with `absentHeroId` taken off the map, or from `standingAt`: a tile,
    // the movement points it has left there and, for a crossing, whether it is in a boat.
    // `offeredBoatIdAt(tile)` names a boat that isn't there yet, but may be boarded, and
    // `castCrossing` is what a spell not cast yet would let the hero cross.
    function routesOf(heroId, options = {}) {
      const forHero =
        (plan) =>
        (...args) => {
          planningHeroId = heroId
          absentHeroId = options.absentHeroId ?? null
          standingAt = options.standingAt ?? null
          offeredBoatIdAt = options.offeredBoatIdAt ?? NO_OFFERED_BOATS
          castCrossing = options.castCrossing ?? null
          return plan(...args)
        }
      return {
        planRoutes: forHero(routePlanner.planRoutes),
        getPathToBattle: forHero(routePlanner.getPathToBattle),
        battlesOnArrivalAt: forHero(routePlanner.battlesOnArrivalAt),
        routeCost: forHero(heroRoutes.routeCost),
        chargeStepsToday: forHero(heroRoutes.chargeStepsToday),
        reachesOnNewDay: forHero(heroRoutes.reachesOnNewDay),
        maxCostOnNewDay: forHero(heroRoutes.maxCostOnNewDay),
        isEmpty: forHero((tile) => heroRoutes.occupancy.getAt(tile) === null),
        isClear: forHero(heroRoutes.isClear)
      }
    }

    function targets() {
      return mapEntities.all().flatMap((entity) => {
        const kind = entityBehaviors.getArrivalInteraction(entity)?.movementInteractionKind
        return COMPUTER_HERO_TARGET_KINDS.includes(kind)
          ? [
              {
                id: entity.id,
                tile: entity.tile,
                kind,
                entityKind: entity.kind,
                type: entity.type,
                count: entity.count
              }
            ]
          : []
      })
    }

    function monoliths() {
      return mapEntities.all().filter(({ kind }) => kind === 'MONOLITH')
    }

    function boatsForSaleTo(player) {
      const current = state.get()
      return mapEntities
        .all()
        .filter(
          (entity) =>
            (isTown(entity) || isShipyard(entity)) && canUseShipyard(current, player, entity.id)
        )
        .map((builder) => ({
          id: builder.id,
          tile: currentBoatTileOf(builder, { state: current, map, objectAt: mapEntities.objectAt })
        }))
        .filter(({ tile }) => tile !== null && !isBoatAt(current, tile))
    }

    // What a computer player may spend on recruits, objects' prices and boats: what it has beyond what
    // it keeps for a building.
    function spendableOf(player) {
      return leftOver(resourcesOf(state.get(), player), turn?.kept)
    }

    function nextMove(heroId) {
      const player = heroOwner(state.get(), heroId)
      return decideComputerHeroMove({
        state: state.get(),
        map,
        heroId,
        targets: targets(),
        monoliths: monoliths(),
        objectAt: mapEntities.objectAt,
        routesOf,
        definitions,
        treasury: spendableOf(player),
        boatsForSale: boatsForSaleTo(player)
      })
    }

    function requestMove(heroId, { buysBoatAt, casts, ...move }) {
      if (buysBoatAt) {
        emit(APP_COMMAND_SHIPYARD_BUILD_REQUESTED, { entityId: buysBoatAt })
      }
      if (casts) {
        emit(APP_COMMAND_HERO_ADVENTURE_SPELL_CAST_REQUESTED, { heroId, spellId: casts })
      }
      emit(APP_COMMAND_MOVE_REQUESTED, { heroId, ...move })
    }

    function recruitInTown(heroId, townId) {
      const { monsters } = definitions
      const { buildings } = townBuildingsCatalogue(definitions, townType(state.get(), townId))
      for (const recruit of decideTownRecruits({
        state: state.get(),
        townId,
        buildings,
        monsters,
        treasury: spendableOf(townOwner(state.get(), townId))
      })) {
        emit(APP_COMMAND_TOWN_RECRUIT_REQUESTED, { entityId: townId, ...recruit })
      }

      const moves = decideGarrisonTaken({
        garrison: townGarrison(state.get(), townId),
        army: heroById(state.get(), heroId).army,
        monsters
      })
      for (const move of moves) {
        emit(APP_COMMAND_TOWN_STACK_MOVE_REQUESTED, { entityId: townId, ...move })
      }

      emit(APP_COMMAND_MAGE_GUILD_LEARN_REQUESTED, {
        heroId,
        entityId: townId,
        treasury: spendableOf(townOwner(state.get(), townId))
      })
    }

    function recruitAtDwelling(heroId, dwellingId) {
      const count = dwellingRecruitCount({
        state: state.get(),
        dwellingId,
        heroId,
        definitions,
        treasury: spendableOf(heroOwner(state.get(), heroId))
      })
      if (count > 0) {
        emit(APP_COMMAND_DWELLING_RECRUIT_REQUESTED, { heroId, entityId: dwellingId, count })
      }
    }

    function recruitWhereHeroStands(heroId) {
      const current = state.get()
      const player = heroOwner(current, heroId)
      const tile = heroTile(current, heroId)
      const townId = townIdAt(current, tile)
      if (townId !== null && townOwner(current, townId) === player) {
        if (carriesGrail(heroById(current, heroId).artifacts)) {
          emit(APP_COMMAND_TOWN_GRAIL_HOME_REQUESTED, { heroId, townId })
        }
        recruitInTown(heroId, townId)
        return
      }

      const dwelling = targets().find(
        (target) =>
          target.kind === MOVEMENT_INTERACTION_KIND_DWELLING_VISIT && sameTile(target.tile, tile)
      )
      if (dwelling && dwellingOwner(current, dwelling.id) === player) {
        recruitAtDwelling(heroId, dwelling.id)
      }
    }

    // A failed try only spends spell points, so the hero tries again without the slow choice of a
    // move.
    function castUntilBoatComes(heroId, spellId) {
      const spellPoints = () => heroById(state.get(), heroId).spellPoints
      const { boats } = state.get()
      let pointsBefore
      do {
        pointsBefore = spellPoints()
        emit(APP_COMMAND_HERO_ADVENTURE_SPELL_CAST_REQUESTED, { heroId, spellId })
      } while (state.get().boats === boats && spellPoints() < pointsBefore)
    }

    function finishTurnOf(heroId, move) {
      if (move?.digs) {
        emit(APP_COMMAND_HERO_DIG_REQUESTED, { heroId })
      }
      turn.heroIds.shift()
    }

    // Whether a hero set off: its turn goes on once the move is finished.
    function sendNextHero() {
      while (turn.heroIds.length > 0) {
        const [heroId] = turn.heroIds
        // A hero beaten in battle is no longer on the map.
        if (!heroIdsOf(state.get(), turn.player).includes(heroId)) {
          turn.heroIds.shift()
          continue
        }
        emit(APP_COMMAND_HERO_BEST_ARTIFACTS_WEAR_REQUESTED, { heroId })
        recruitWhereHeroStands(heroId)
        const move = nextMove(heroId)
        if (move?.targetTile) {
          requestMove(heroId, move)
          return true
        }
        if (move?.summonsBoatWith) {
          castUntilBoatComes(heroId, move.summonsBoatWith)
        } else {
          finishTurnOf(heroId, move)
        }
      }
      return false
    }

    function playNextMove() {
      if (gameResult(state.get())) {
        turn = null
        return
      }
      const { player } = turn
      do {
        if (sendNextHero()) {
          return
        }
      } while (hireDefender(player))

      turn = null
      emit(APP_COMMAND_END_TURN_REQUESTED, { player })
    }

    function playNextMoveWhenFree() {
      isWaitingForPlayer = battlesStarted > battlesEnded || screen.isWindowOpen()
      if (!turn || isWaitingForPlayer) {
        return
      }
      if (isExitToBeShown) {
        isExitToBeShown = false
        exitShownTimer = setTimeout(playNextMoveWhenFree, MONOLITH_EXIT_SHOWN_MS)
        return
      }
      playNextMove()
    }

    function stopShowingExit() {
      isExitToBeShown = false
      clearTimeout(exitShownTimer)
    }

    function showExitIfSeen({ heroId, from, to, teleported }) {
      const current = state.get()
      const player = viewingPlayer(current)
      if (teleported && turn?.heroIds[0] === heroId) {
        isExitToBeShown =
          isTileExplored(current, player, from) || isTileExplored(current, player, to)
      }
    }

    function resumeOnceFree() {
      if (isWaitingForPlayer) {
        queueMicrotask(playNextMoveWhenFree)
      }
    }

    function dangerInTownsOf(player) {
      return dangerByTownId({
        state: state.get(),
        player,
        towns: targets().filter(({ id }) => townOwner(state.get(), id) === player),
        map,
        routesOf,
        definitions,
        monoliths: monoliths()
      })
    }

    // Each town builds, or the first that can't pay for what it wants saves for it.
    function buildInTowns(player, danger) {
      const income = dailyIncomeOfPlayer(state.get(), player, definitions)
      const keptForHero = keptForFirstHero({
        state: state.get(),
        player,
        cost: definitions.tavern?.cost
      })
      let kept = null
      for (const townId of townIdsOf(state.get(), player)) {
        const context = buildingContextOf(state.get(), townId, {
          hasWaterForBoats: townIdsWithWaterForBoats.has(townId)
        })
        const decision = decideTownBuilding({
          catalogue: townBuildingsCatalogue(definitions, townType(state.get(), townId)),
          context: {
            ...context,
            treasury: leftOver(leftOver(context.treasury, keptForHero), kept ?? {}),
            magic: guildWorthContextOf(state.get(), townId, definitions)
          },
          definitions,
          income,
          maySave: kept === null,
          isThreatened: danger.get(townId) > 0
        })
        if (decision?.build) {
          emit(APP_COMMAND_TOWN_BUILD_REQUESTED, { entityId: townId, buildingId: decision.build })
        }
        kept = decision?.save ?? kept
      }
      return kept ?? {}
    }

    function hire(player, { townId, slot }) {
      const before = heroIdsOf(state.get(), player)
      emit(APP_COMMAND_TAVERN_HIRE_REQUESTED, { entityId: townId, slot })
      return heroIdsOf(state.get(), player).filter((heroId) => !before.includes(heroId))
    }

    function heroesForHire(player, townId) {
      emit(APP_COMMAND_TAVERN_OFFER_REQUESTED, { entityId: townId })
      return tavernOf(state.get(), player).heroes
    }

    function hireGatherer(player, danger) {
      const cost = definitions.tavern?.cost
      const current = { state: state.get(), player, targets: targets() }
      const townIds = townsToHireGathererIn({ ...current, cost, kept: turn.kept })
      if (townIds.length === 0) {
        return
      }
      const heroes = heroesForHire(player, townIds[0])
      const choice = { ...current, state: state.get(), townIds, heroes, danger, definitions }
      const defender = decideDefender({ ...choice, cost })
      hire(player, defender ?? decideGatherer(choice))
      if (defender) {
        turn.kept = {}
      }
      turn.heroIds = heroIdsOf(state.get(), player)
    }

    // Once its heroes have moved, a town none of them went back to hires its own defender, who
    // then plays its turn. Returns whether one was hired.
    function hireDefender(player) {
      const cost = definitions.tavern?.cost
      const free = townsToHireDefenderIn({ state: state.get(), player, cost })
      if (free.length === 0) {
        return false
      }
      const danger = dangerInTownsOf(player)
      const townIds = townsInNeedOfDefender({
        state: state.get(),
        townIds: free,
        danger,
        definitions
      })
      if (townIds.length === 0) {
        return false
      }
      const heroes = heroesForHire(player, townIds[0])
      const defender = decideDefender({
        state: state.get(),
        player,
        townIds,
        heroes,
        danger,
        definitions,
        cost
      })
      if (!defender) {
        return false
      }
      turn.heroIds = hire(player, defender)
      turn.kept = {}
      return turn.heroIds.length > 0
    }

    function playIfComputersTurn() {
      const current = state.get()
      const player = activePlayer(current)
      if (
        turn ||
        !routePlanner ||
        !player ||
        player === viewingPlayer(current) ||
        gameResult(current)
      ) {
        return
      }

      turn = { player, heroIds: heroIdsOf(current, player), kept: {} }
      const danger = dangerInTownsOf(player)
      turn.kept = buildInTowns(player, danger)
      hireGatherer(player, danger)
      playNextMoveWhenFree()
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            const world = event.detail
            heroRoutes.onWorldReady(world)
            routePlanner = heroRoutes.createMovementSystem()
            map = world.map
            definitions = world.definitions ?? {}
            townIdsWithWaterForBoats = new Set(
              world.scenario.entities
                .filter((entity) => isTown(entity) && boatTileOf(entity, map))
                .map(({ id }) => id)
            )
            mapEntities.onWorldReady(world)
            turn = null
            battlesStarted = 0
            battlesEnded = 0
            isWaitingForPlayer = false
            stopShowingExit()
          }
        },
        { type: APP_FACT_HERO_MOVED, handler: (event) => showExitIfSeen(event.detail) },
        { type: APP_FACT_BATTLE_STARTED, hearsReplay: true, handler: () => (battlesStarted += 1) },
        {
          type: APP_FACT_BATTLE_ENDED,
          hearsReplay: true,
          handler: () => {
            battlesEnded += 1
            resumeOnceFree()
          }
        },
        { type: APP_UI_INTERACTION_MODAL_CLOSED, handler: resumeOnceFree },
        { type: APP_UI_RESTORE_COMPLETED, handler: playIfComputersTurn },
        { type: APP_FACT_PLAYER_TURN_ENDED, handler: () => queueMicrotask(playIfComputersTurn) },
        {
          type: APP_FACT_MOVE_FINISHED,
          handler: (event) => {
            if (turn && event.detail.heroId === turn.heroIds[0]) {
              // What the hero found where it stopped is settled before it moves on.
              queueMicrotask(playNextMoveWhenFree)
            }
          }
        }
      ],
      dispose: stopShowingExit
    }
  },
  {
    id: 'computer-players',
    phase: 'domain',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_UI_RESTORE_COMPLETED,
      APP_FACT_PLAYER_TURN_ENDED,
      APP_FACT_HERO_MOVED,
      APP_FACT_MOVE_FINISHED,
      APP_FACT_BATTLE_STARTED,
      APP_FACT_BATTLE_ENDED,
      APP_UI_INTERACTION_MODAL_CLOSED
    ],
    produces: [
      APP_COMMAND_HERO_ADVENTURE_SPELL_CAST_REQUESTED,
      APP_COMMAND_HERO_BEST_ARTIFACTS_WEAR_REQUESTED,
      APP_COMMAND_HERO_DIG_REQUESTED,
      APP_COMMAND_TOWN_GRAIL_HOME_REQUESTED,
      APP_COMMAND_MOVE_REQUESTED,
      APP_COMMAND_SHIPYARD_BUILD_REQUESTED,
      APP_COMMAND_TAVERN_HIRE_REQUESTED,
      APP_COMMAND_TAVERN_OFFER_REQUESTED,
      APP_COMMAND_MAGE_GUILD_LEARN_REQUESTED,
      APP_COMMAND_TOWN_BUILD_REQUESTED,
      APP_COMMAND_TOWN_RECRUIT_REQUESTED,
      APP_COMMAND_TOWN_STACK_MOVE_REQUESTED,
      APP_COMMAND_DWELLING_RECRUIT_REQUESTED,
      APP_COMMAND_END_TURN_REQUESTED
    ]
  }
)
