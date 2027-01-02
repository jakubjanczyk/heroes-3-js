import { indexGuardedTiles } from '../domain/movement/guards.js'
import { countTravelDays } from '../domain/movement/travel-days.js'
import {
  emptyBoatIdAt,
  heroIdAt,
  heroMovementPoints,
  heroOwner,
  heroTile,
  isAboard,
  isTileExplored,
  selectedHeroIdOf,
  viewingPlayer
} from '../state/queries.js'
import { createMapEntities } from './map-entities.js'
import { createMovementSystem } from './movement-system.js'

// What a hero's routes depend on: where it stands, what is still on the map, where the other
// heroes stand, which tiles monsters guard, and how far and how the hero moves today, read from
// the game state. The hero is the player's selected one unless `getHeroId` names another.
// `getStandingAt` puts it on another tile with other movement points today, and may put it in a
// boat or ashore (`aboard`) with the most points it has a day there. `getOfferedBoatIdAt` gives
// the boat it may board on a tile as if it were there, and `getCastCrossing` the flight or water
// walk of a spell as if it were cast.
const NO_VALUE = () => null

const ROUTING_OVERRIDE_KEYS = [
  'occupancy',
  'canStandOn',
  'canEndOn',
  'canStep',
  'getGuardsAt',
  'getWalkStopperAt',
  'getStepCost',
  'getCrossing',
  'getArrivalContext',
  'isExplored'
]

function indexHeroesByTile(heroes, absentHeroId, width) {
  const byTile = new Map()
  for (const id in heroes) {
    const hero = heroes[id]
    if (!hero.removed && id !== absentHeroId && hero.tile) {
      byTile.set(hero.tile.y * width + hero.tile.x, id)
    }
  }
  return byTile
}

function indexEmptyBoatsByTile(boats, width) {
  const byTile = new Map()
  for (const id in boats) {
    const boat = boats[id]
    if (boat.heroId === null && boat.tile) {
      byTile.set(boat.tile.y * width + boat.tile.x, id)
    }
  }
  return byTile
}

function indexWalkStoppersByTile(entities, entityBehaviors, context, width) {
  const byTile = new Map()
  for (const entity of entities) {
    if (entity.tile && entityBehaviors.stopsWalk(entity, context)) {
      const idx = entity.tile.y * width + entity.tile.x
      if (!byTile.has(idx)) {
        byTile.set(idx, entity)
      }
    }
  }
  return byTile
}

function pickRoutingOverrides(options) {
  const overrides = {}
  for (const key of ROUTING_OVERRIDE_KEYS) {
    if (options[key] !== undefined) {
      overrides[key] = options[key]
    }
  }
  return overrides
}

const sharedGuardedTilesCache = new WeakMap()

function getSharedGuardedTiles(entities, removedIds, map, entityBehaviors) {
  let entries = sharedGuardedTilesCache.get(entities)
  if (entries) {
    const match = entries.find(
      (entry) =>
        entry.removedIds === removedIds &&
        entry.map === map &&
        entry.entityBehaviors === entityBehaviors
    )
    if (match) {
      return match.guardedTiles
    }
  } else {
    entries = []
    sharedGuardedTilesCache.set(entities, entries)
  }
  const guardedTiles = indexGuardedTiles(
    entities.filter(
      (entity) => entityBehaviors.guardsSurroundings(entity) && !removedIds.has(entity.id)
    ),
    map
  )
  entries.push({ removedIds, map, entityBehaviors, guardedTiles })
  return guardedTiles
}

export function createHeroRoutes({
  entityBehaviors,
  movementRules,
  getState,
  getHeroId,
  getAbsentHeroId = NO_VALUE,
  getStandingAt = NO_VALUE,
  getOfferedBoatIdAt = NO_VALUE,
  getCastCrossing = NO_VALUE
}) {
  const canCacheRoutes =
    getAbsentHeroId === NO_VALUE &&
    getStandingAt === NO_VALUE &&
    getOfferedBoatIdAt === NO_VALUE &&
    getCastCrossing === NO_VALUE
  const mapEntities = createMapEntities(getState)
  let map = null
  let definitions = {}
  let indexedEntities = null
  let indexedRemovedIds = null
  let guardedTiles = indexGuardedTiles([], map)
  let walkStopperCache = null

  function currentGuardedTiles() {
    const entities = mapEntities.all()
    const removedIds = mapEntities.removedIds()
    if (entities !== indexedEntities || removedIds !== indexedRemovedIds) {
      indexedEntities = entities
      indexedRemovedIds = removedIds
      guardedTiles = getSharedGuardedTiles(entities, removedIds, map, entityBehaviors)
    }

    return guardedTiles
  }

  function routedHeroId() {
    return getHeroId ? getHeroId() : selectedHeroIdOf(getState(), viewingPlayer(getState()))
  }

  function obstructingObjectAt(tile) {
    const object = mapEntities.objectAt(tile)
    return entityBehaviors.isOpenTo(object, arrivalContext()) ? null : object
  }

  const occupancy = {
    getAt: (tile) => {
      const heroId = heroIdAt(getState(), tile)
      return heroId && heroId !== getAbsentHeroId()
        ? { id: heroId, kind: 'HERO', tile }
        : obstructingObjectAt(tile)
    },
    // What stands on `tile` whether or not a hero stands there too.
    getObjectAt: mapEntities.objectAt
  }

  // Whether a hero or an object stands on `tile`, even one the hero can walk through.
  function isTaken(tile) {
    return occupancy.getAt(tile) !== null || mapEntities.objectAt(tile) !== null
  }

  // Neither taken nor holding an event the hero would set off.
  function isClear(tile) {
    return !isTaken(tile) && walkStopperAt(tile) === null
  }

  // null once the hero is lost in battle.
  function getHero() {
    const heroId = routedHeroId()
    return heroId && !mapEntities.removedIds().has(heroId)
      ? { id: heroId, tile: getStandingAt()?.tile ?? heroTile(getState(), heroId) }
      : null
  }

  const isHeroAboard = () => getStandingAt()?.aboard ?? isAboard(getState(), routedHeroId())

  const isWater = (tile) => map.isWater(tile)

  function canStandOn(tile) {
    return isHeroAboard() ? isWater(tile) : map.isPassable(tile)
  }

  const holdsHeroAtSea = (tile) => isWater(tile) && occupancy.getAt(tile)?.kind === 'HERO'

  const isVisitedFromShore = (tile) =>
    !isHeroAboard() &&
    isWater(tile) &&
    entityBehaviors.isVisitedFromShore(occupancy.getAt(tile), arrivalContext())

  const isVisitedWithoutBoarding = (tile) => holdsHeroAtSea(tile) || isVisitedFromShore(tile)

  const isVisitable = (tile) => entityBehaviors.isArrivalInteractionEntity(occupancy.getAt(tile))

  const boatIdToBoardAt = (tile) => emptyBoatIdAt(getState(), tile) ?? getOfferedBoatIdAt(tile)

  function canEndOn(tile) {
    if (isVisitedWithoutBoarding(tile)) {
      return true
    }
    if (!isHeroAboard()) {
      return canStandOn(tile) || boatIdToBoardAt(tile) !== null
    }
    if (isWater(tile)) {
      return !isTaken(tile) || isVisitable(tile)
    }
    return map.isPassable(tile) && isClear(tile) && movementRules.canLandFromBoat(getState(), tile)
  }

  // A boat sails around a corner of land, though its hero may board and land across one.
  function canStep(from, to) {
    if (!isHeroAboard() || !isWater(to)) {
      return true
    }
    return isWater({ x: from.x, y: to.y }) && isWater({ x: to.x, y: from.y })
  }

  const boardsOrLandsOn = (tile) =>
    !canStandOn(tile) && canEndOn(tile) && !isVisitedWithoutBoarding(tile)

  // What the last step of a route, onto `tile`, does besides moving the hero.
  function boardingOrLanding(tile) {
    if (!boardsOrLandsOn(tile)) {
      return {}
    }
    return isHeroAboard() ? { lands: true } : { boards: boatIdToBoardAt(tile) }
  }

  // Boarding a boat next to a guard starts no battle.
  function getGuardsAt(tile) {
    return boardingOrLanding(tile).boards ? [] : currentGuardedTiles().getGuardsAt(tile)
  }

  function canLand(tile) {
    const occupant = occupancy.getAt(tile)
    return canStandOn(tile) && (occupant === null || occupant.id === routedHeroId())
  }

  const withoutCrossing = (movement) => ({ ...movement, flight: null, waterWalk: null })

  function heroMovement() {
    const heroId = routedHeroId()
    const movement = heroId ? movementRules.movementOf(getState(), heroId) : {}
    if (!heroId || isHeroAboard()) {
      return withoutCrossing(movement)
    }
    const castCrossing = getCastCrossing()
    return castCrossing ? { ...movement, ...castCrossing } : movement
  }

  function movementPoints() {
    const points = heroMovementPoints(getState(), routedHeroId())
    const standingAt = getStandingAt()
    if (!points || !standingAt) {
      return points
    }
    return { value: standingAt.movementPoints, max: standingAt.maxMovementPoints ?? points.max }
  }

  const FLYING = {
    canCross: (tile) => canStandOn(tile) || map.getTerrainType(tile)?.flyable === true,
    isOver: () => true,
    canGoOnTo: () => true
  }

  const isOpenWater = (tile) =>
    isWater(tile) && !isTaken(tile) && currentGuardedTiles().getGuardsAt(tile).length === 0

  // Nothing is visited, fought or boarded from the water.
  const WALKING_ON_WATER = {
    canCross: isOpenWater,
    isOver: isWater,
    canGoOnTo: (tile) => isOpenWater(tile) || (map.isPassable(tile) && !isTaken(tile))
  }

  // What the hero can cross today without standing on it, for as long as `points` last, or null.
  function getCrossing() {
    const { flight, waterWalk } = heroMovement()
    if (!flight && !waterWalk) {
      return null
    }
    return { points: movementPoints()?.value ?? 0, ...(flight ? FLYING : WALKING_ON_WATER) }
  }

  // A crossing lasts the day: steps the hero can't pay today are walked.
  function getStepCost(from, to, routeCost) {
    const movement = heroMovement()
    const crossing = getCrossing()
    if (crossing) {
      const crossingCost = movementRules.stepCost({ map, from, to, canLand, ...movement })
      if (routeCost + crossingCost <= crossing.points) {
        return crossingCost
      }
    }
    return movementRules.stepCost({ map, from, to, canLand, ...withoutCrossing(movement) })
  }

  // What each step of `path` the hero can still take today costs.
  function chargeSteps(path, remainingMovementPoints, { crosses = true } = {}) {
    const movement = heroMovement()
    return movementRules.chargeSteps({
      map,
      path,
      remainingMovementPoints,
      canLand,
      lastStepEndsDay: boardsOrLandsOn(path.at(-1)),
      ...(crosses ? movement : withoutCrossing(movement))
    })
  }

  function chargeStepsToday(path) {
    return chargeSteps(path, movementPoints()?.value ?? Number.POSITIVE_INFINITY)
  }

  // Whether the hero can walk the whole of `path` in one day with all its movement points.
  function reachesOnNewDay(path) {
    const max = movementPoints()?.max ?? Number.POSITIVE_INFINITY
    return chargeSteps(path, max).length === path.length - 1
  }

  // The most a route `reachesOnNewDay` accepts can cost before its last step. The route search
  // prices a crossing by today's points, not a new day's, so its costs don't limit that hero.
  function maxCostOnNewDay() {
    const max = movementPoints()?.max ?? Number.POSITIVE_INFINITY
    return getCrossing() ? Number.POSITIVE_INFINITY : max
  }

  // Boarding and landing cost the rest of the day they happen on.
  function costOfBoardingOrLanding(path) {
    const { value, max } = movementPoints() ?? {}
    const days = travelDays(path, max)
    return days === null || max === undefined ? Number.POSITIVE_INFINITY : value + (days - 1) * max
  }

  // What the whole of `path` costs the hero, over as many days as it takes.
  function routeCost(path) {
    if (path.length > 1 && boardsOrLandsOn(path.at(-1))) {
      return costOfBoardingOrLanding(path)
    }
    return chargeSteps(path, Number.POSITIVE_INFINITY).reduce((sum, charge) => sum + charge, 0)
  }

  // On which day the hero gets to the end of `path` (see `countTravelDays`); a hero
  // whose movement points the state doesn't hold has `fallbackMovementPoints` a day.
  function travelDays(path, fallbackMovementPoints) {
    const points = movementPoints()
    return countTravelDays({
      path,
      chargeSteps: ({ path: pathLeft, remainingMovementPoints, day }) =>
        chargeSteps(pathLeft, remainingMovementPoints, { crosses: day === 1 }),
      remainingMovementPoints: points?.value ?? fallbackMovementPoints,
      maxMovementPoints: points?.max ?? fallbackMovementPoints
    })
  }

  function currentWalkStoppers() {
    const state = getState()
    const heroId = routedHeroId()
    const aboard = isHeroAboard()
    if (
      walkStopperCache &&
      walkStopperCache.state === state &&
      walkStopperCache.heroId === heroId &&
      walkStopperCache.aboard === aboard &&
      walkStopperCache.map === map
    ) {
      return walkStopperCache.byTile
    }
    const context = { state, heroId, aboard, definitions }
    const byTile = indexWalkStoppersByTile(mapEntities.all(), entityBehaviors, context, map.width)
    walkStopperCache = { state, heroId, aboard, map, byTile }
    return byTile
  }

  function walkStopperAt(tile) {
    if (!map) {
      return null
    }
    return currentWalkStoppers().get(tile.y * map.width + tile.x) ?? null
  }

  function arrivalContext() {
    return { state: getState(), heroId: routedHeroId(), aboard: isHeroAboard(), definitions }
  }

  function createSnapshotOccupancy(context, heroByTile, emptyBoatByTile) {
    const { width } = map
    const staticOrAddedAt = mapEntities.createStaticOrAddedLookup()
    const hasEmptyBoats = emptyBoatByTile.size > 0
    const hasHeroes = heroByTile.size > 0
    const objectAt = (tile) => {
      const staticOrAdded = staticOrAddedAt(tile)
      if (staticOrAdded || !hasEmptyBoats) {
        return staticOrAdded
      }
      const boatId = emptyBoatByTile.get(tile.y * width + tile.x)
      return boatId ? { ...mapEntities.byId(boatId), tile } : null
    }
    return {
      getObjectAt: objectAt,
      getAt: (tile) => {
        if (hasHeroes) {
          const otherHeroId = heroByTile.get(tile.y * width + tile.x)
          if (otherHeroId) {
            return { id: otherHeroId, kind: 'HERO', tile }
          }
        }
        const object = objectAt(tile)
        if (!object) {
          return null
        }
        return entityBehaviors.isOpenTo(object, context) ? null : object
      }
    }
  }

  function createSnapshotStepCost(movement, walkingMovement, crossing, canLandFn) {
    const walkingStep = { map, from: null, to: null, canLand: canLandFn, ...walkingMovement }
    if (!crossing) {
      return (from, to) => {
        walkingStep.from = from
        walkingStep.to = to
        return movementRules.stepCost(walkingStep)
      }
    }
    const crossingStep = { map, from: null, to: null, canLand: canLandFn, ...movement }
    return (from, to, routeCost) => {
      crossingStep.from = from
      crossingStep.to = to
      const crossingCost = movementRules.stepCost(crossingStep)
      if (routeCost + crossingCost <= crossing.points) {
        return crossingCost
      }
      walkingStep.from = from
      walkingStep.to = to
      return movementRules.stepCost(walkingStep)
    }
  }

  function createSnapshotCrossing(movement, pointsValue, isStandable, isTakenFn, guarded) {
    if (!movement.flight && !movement.waterWalk) {
      return null
    }
    if (movement.flight) {
      return {
        points: pointsValue,
        canCross: (tile) => isStandable(tile) || map.getTerrainType(tile)?.flyable === true,
        isOver: () => true,
        canGoOnTo: () => true
      }
    }
    const isOpenWaterTile = (tile) =>
      isWater(tile) && !isTakenFn(tile) && guarded.getGuardsAt(tile).length === 0
    return {
      points: pointsValue,
      canCross: isOpenWaterTile,
      isOver: isWater,
      canGoOnTo: (tile) => isOpenWaterTile(tile) || (map.isPassable(tile) && !isTakenFn(tile))
    }
  }

  function buildSearchSnapshot(routingOverrides) {
    const state = getState()
    const heroId = routedHeroId()
    const standingAt = getStandingAt()
    const aboard = standingAt?.aboard ?? isAboard(state, heroId)
    const context = { state, heroId, aboard, definitions }
    const { width } = map
    const heroByTile = indexHeroesByTile(state.heroes, getAbsentHeroId(), width)
    const emptyBoatByTile = indexEmptyBoatsByTile(state.boats, width)
    const snapshotOccupancy = createSnapshotOccupancy(context, heroByTile, emptyBoatByTile)
    const guarded = currentGuardedTiles()
    const standable = aboard ? isWater : map.isPassable
    const isTakenFn = (tile) =>
      snapshotOccupancy.getAt(tile) !== null || snapshotOccupancy.getObjectAt(tile) !== null
    const boatIdAt = (tile) =>
      emptyBoatByTile.get(tile.y * width + tile.x) ?? getOfferedBoatIdAt(tile)
    const isVisitedWithoutBoat = (tile) => {
      if (!isWater(tile)) {
        return false
      }
      const occupant = snapshotOccupancy.getAt(tile)
      return (
        occupant?.kind === 'HERO' ||
        (!aboard && entityBehaviors.isVisitedFromShore(occupant, context))
      )
    }
    let walkStoppers = null
    const getWalkStopper = (tile) => {
      if (walkStoppers === null) {
        walkStoppers = indexWalkStoppersByTile(mapEntities.all(), entityBehaviors, context, width)
      }
      return walkStoppers.get(tile.y * width + tile.x) ?? null
    }
    const endable = (tile) => {
      if (isVisitedWithoutBoat(tile)) {
        return true
      }
      if (!aboard) {
        return standable(tile) || boatIdAt(tile) !== null
      }
      if (isWater(tile)) {
        return (
          !isTakenFn(tile) ||
          entityBehaviors.isArrivalInteractionEntity(snapshotOccupancy.getAt(tile))
        )
      }
      return (
        map.isPassable(tile) &&
        !isTakenFn(tile) &&
        getWalkStopper(tile) === null &&
        movementRules.canLandFromBoat(state, tile)
      )
    }
    const boardsOrLands = (tile) => !standable(tile) && endable(tile) && !isVisitedWithoutBoat(tile)
    const canLandFn = (tile) => {
      const occupant = snapshotOccupancy.getAt(tile)
      return standable(tile) && (occupant === null || occupant.id === heroId)
    }
    const movement = heroMovement()
    const walkingMovement = withoutCrossing(movement)
    const crossing = createSnapshotCrossing(
      movement,
      movementPoints()?.value ?? 0,
      standable,
      isTakenFn,
      guarded
    )
    const exploredMask = state.fog?.enabled
      ? (state.fog.explored[heroOwner(state, heroId)] ?? null)
      : null
    const fogEnabled = Boolean(state.fog?.enabled)

    return {
      occupancy: snapshotOccupancy,
      canStandOn: standable,
      canEndOn: endable,
      canStep: aboard
        ? (from, to) =>
            !isWater(to) || (isWater({ x: from.x, y: to.y }) && isWater({ x: to.x, y: from.y }))
        : () => true,
      getGuardsAt: (tile) => (!aboard && boardsOrLands(tile) ? [] : guarded.getGuardsAt(tile)),
      getWalkStopperAt: getWalkStopper,
      getStepCost: createSnapshotStepCost(movement, walkingMovement, crossing, canLandFn),
      getCrossing: () => crossing,
      getArrivalContext: () => context,
      isExplored: fogEnabled ? (tile) => exploredMask?.[tile.y * width + tile.x] === 1 : () => true,
      ...routingOverrides
    }
  }

  return {
    occupancy,
    isTaken,
    isClear,
    boardingOrLanding,
    getHero,
    arrivalContext,
    chargeStepsToday,
    reachesOnNewDay,
    maxCostOnNewDay,
    routeCost,
    travelDays,
    onWorldReady(world) {
      map = world.map
      mapEntities.onWorldReady(world)
      definitions = world.definitions ?? {}
      indexedRemovedIds = null
      walkStopperCache = null
    },
    // A movement system over the current world; `options` adds what moving the hero needs.
    createMovementSystem(options = {}) {
      const routingOverrides = pickRoutingOverrides(options)
      const shared = Object.keys(routingOverrides).length === 0
      return createMovementSystem({
        getHero,
        map,
        occupancy,
        entityBehaviors,
        canStandOn,
        canEndOn,
        canStep,
        getGuardsAt,
        getWalkStopperAt: walkStopperAt,
        getStepCost,
        getStepCharges: chargeStepsToday,
        getCrossing,
        getArrivalContext: arrivalContext,
        // A hero never walks through tiles its owner has not explored.
        isExplored: (tile) =>
          isTileExplored(getState(), heroOwner(getState(), routedHeroId()), tile),
        createSearchContext: () => buildSearchSnapshot(routingOverrides),
        getRouteCacheKey: canCacheRoutes
          ? () => ({
              state: getState(),
              heroId: routedHeroId(),
              map,
              entityBehaviors,
              movementRules,
              definitions,
              shared
            })
          : null,
        ...options
      })
    }
  }
}
