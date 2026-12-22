import { indexGuardedTiles } from '../domain/movement/guards.js'
import { countTravelDays } from '../domain/movement/travel-days.js'
import { NO_REMOVED_ENTITIES } from '../domain/removed-entities.js'
import { getOccupantAt } from '../domain/tile-occupant.js'
import {
  heroIdAt,
  heroMovementPoints,
  heroOwner,
  heroTile,
  isTileExplored,
  selectedHeroIdOf,
  viewingPlayer
} from '../state/queries.js'
import { createMovementSystem } from './movement-system.js'

// What a hero's routes depend on: where it stands, what is still on the map, where the other
// heroes stand, which tiles monsters guard, and how far and how the hero moves today, read from
// the game state. The hero is the player's selected one unless `getHeroId` names another.
export function createHeroRoutes({
  entityBehaviors,
  movementRules,
  getState,
  getHeroId,
  getAbsentHeroId = () => null
}) {
  let map = null
  let staticOccupancy = null
  let definitions = {}
  let guards = []
  let indexedRemovedIds = null
  let removedIds = NO_REMOVED_ENTITIES
  let guardedTiles = indexGuardedTiles([], map)

  function currentRemovedIds() {
    const ids = getState().mapObjects.removedEntityIds
    if (ids !== indexedRemovedIds) {
      indexedRemovedIds = ids
      removedIds = new Set(ids)
      guardedTiles = indexGuardedTiles(
        guards.filter((guard) => !removedIds.has(guard.id)),
        map
      )
    }

    return removedIds
  }

  function routedHeroId() {
    return getHeroId ? getHeroId() : selectedHeroIdOf(getState(), viewingPlayer(getState()))
  }

  function objectAt(tile) {
    return getOccupantAt({ tile, staticOccupancy, removedIds: currentRemovedIds() })
  }

  function obstructingObjectAt(tile) {
    const object = objectAt(tile)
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
    getObjectAt: objectAt
  }

  // Whether a hero or an object stands on `tile`, even one the hero can walk through.
  function isTaken(tile) {
    return occupancy.getAt(tile) !== null || objectAt(tile) !== null
  }

  // null once the hero is lost in battle.
  function getHero() {
    const heroId = routedHeroId()
    return heroId && !currentRemovedIds().has(heroId)
      ? { id: heroId, tile: heroTile(getState(), heroId) }
      : null
  }

  function canLand(tile) {
    const occupant = occupancy.getAt(tile)
    return map.isPassable(tile) && (occupant === null || occupant.id === routedHeroId())
  }

  function heroMovement() {
    const heroId = routedHeroId()
    return heroId ? movementRules.movementOf(getState(), heroId) : { flight: null }
  }

  function movementPoints() {
    return heroMovementPoints(getState(), routedHeroId())
  }

  function getFlightPoints() {
    return heroMovement().flight ? (movementPoints()?.value ?? 0) : null
  }

  // A flight lasts the day: steps the hero can't pay today are walked.
  function getStepCost(from, to, routeCost) {
    const movement = heroMovement()
    if (movement.flight) {
      const flyingCost = movementRules.stepCost({ map, from, to, canLand, ...movement })
      if (routeCost + flyingCost <= getFlightPoints()) {
        return flyingCost
      }
    }
    return movementRules.stepCost({ map, from, to, canLand, ...movement, flight: null })
  }

  // What each step of `path` the hero can still take today costs.
  function chargeSteps(path, remainingMovementPoints, { flies = true } = {}) {
    const movement = heroMovement()
    return movementRules.chargeSteps({
      map,
      path,
      remainingMovementPoints,
      canLand,
      ...movement,
      flight: flies ? movement.flight : null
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

  // What the whole of `path` costs the hero, over as many days as it takes.
  function routeCost(path) {
    return chargeSteps(path, Number.POSITIVE_INFINITY).reduce((sum, charge) => sum + charge, 0)
  }

  // On which day the hero gets to the end of `path` (see `countTravelDays`); a hero
  // whose movement points the state doesn't hold has `fallbackMovementPoints` a day.
  function travelDays(path, fallbackMovementPoints) {
    const points = movementPoints()
    return countTravelDays({
      path,
      chargeSteps: ({ path: pathLeft, remainingMovementPoints, day }) =>
        chargeSteps(pathLeft, remainingMovementPoints, { flies: day === 1 }),
      remainingMovementPoints: points?.value ?? fallbackMovementPoints,
      maxMovementPoints: points?.max ?? fallbackMovementPoints
    })
  }

  function arrivalContext() {
    return { state: getState(), heroId: routedHeroId(), definitions }
  }

  return {
    occupancy,
    isTaken,
    getHero,
    arrivalContext,
    chargeStepsToday,
    reachesOnNewDay,
    routeCost,
    travelDays,
    onWorldReady(world) {
      map = world.map
      staticOccupancy = world.staticOccupancy
      definitions = world.definitions ?? {}
      guards = world.scenario.entities.filter(entityBehaviors.guardsSurroundings)
      indexedRemovedIds = null
    },
    // A movement system over the current world; `options` adds what moving the hero needs.
    createMovementSystem(options = {}) {
      return createMovementSystem({
        getHero,
        map,
        occupancy,
        entityBehaviors,
        getGuardsAt: (tile) => {
          currentRemovedIds()
          return guardedTiles.getGuardsAt(tile)
        },
        getStepCost,
        getStepCharges: chargeStepsToday,
        getFlightPoints,
        getArrivalContext: arrivalContext,
        // A hero never walks through tiles its owner has not explored.
        isExplored: (tile) =>
          isTileExplored(getState(), heroOwner(getState(), routedHeroId()), tile),
        ...options
      })
    }
  }
}
