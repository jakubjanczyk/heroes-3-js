import { secondarySkillLevel } from './secondary-skills.js'
import { isHoleAt } from './state/holes.js'
import { armyNativeTerrain } from './state/native-terrains.js'

// Adventure map movement:
// - a step costs the movementCost of the tile the hero leaves: its road when both tiles have a
//   road, else its terrain; a diagonal step costs it times √2;
// - a diagonal step that no longer fits is still allowed when a straight one would, and takes
//   all points left;
// - when what is left after a step can't pay the cheapest straight step from the new tile (a
//   road step when a road continues from it), it drops to 0.
// Pathfinding takes `terrainDiscount` off a terrain's cost, never below 100; roads keep theirs.
// An army all native to the terrain left pays 100 for it.
// A flying hero pays the lesser of a step's usual cost and 100 + the flight's penalty, and the
// latter for a step off a tile they can't land on.
// A hero walking on water pays 100 + its penalty for a step off water, or the flight's when less.
const DEFAULT_TERRAIN_MOVEMENT_COST = 100
const PATHFINDING_DISCOUNT = Object.freeze({ BASIC: 25, ADVANCED: 50, EXPERT: 75 })
const NEIGHBOR_OFFSETS = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1]
]

function terrainCost(map, tile, terrainDiscount, nativeTerrain) {
  const terrain = map.getTerrainType(tile)
  if (nativeTerrain && terrain?.name === nativeTerrain) {
    return DEFAULT_TERRAIN_MOVEMENT_COST
  }
  const cost = terrain?.movementCost ?? DEFAULT_TERRAIN_MOVEMENT_COST
  return Math.max(DEFAULT_TERRAIN_MOVEMENT_COST, cost - terrainDiscount)
}

function walkingStepCost({ map, from, to, terrainDiscount, nativeTerrain }) {
  const fromRoad = map.getRoadType(from)
  return fromRoad && map.getRoadType(to)
    ? fromRoad.movementCost
    : terrainCost(map, from, terrainDiscount, nativeTerrain)
}

function straightStepCost(step) {
  const { map, from, flight, waterWalk, canLand } = step
  if (!flight && !waterWalk) {
    return walkingStepCost(step)
  }
  const isOnLand = canLand(from)
  const isOverWater = !isOnLand && map.getTerrainType(from)?.isWater === true
  const crossingCosts = [flight, isOverWater ? waterWalk : null]
    .filter(Boolean)
    .map(({ penalty }) => DEFAULT_TERRAIN_MOVEMENT_COST + penalty)
  const canWalk = isOnLand || crossingCosts.length === 0
  return Math.min(...crossingCosts, ...(canWalk ? [walkingStepCost(step)] : []))
}

// The cheapest straight step the hero could take next from `tile`.
function cheapestStepFrom(move, tile) {
  const costs = NEIGHBOR_OFFSETS.map(([dx, dy]) =>
    straightStepCost({ ...move, from: tile, to: { x: tile.x + dx, y: tile.y + dy } })
  )
  return Math.min(...costs)
}

function isDiagonalStep(from, to) {
  return from.x !== to.x && from.y !== to.y
}

function stepCost(step) {
  const { map, from, to, flight = null, waterWalk = null, canLand = map.isPassable } = step
  const { terrainDiscount = 0, nativeTerrain = null } = step
  const straightCost = straightStepCost({
    map,
    from,
    to,
    flight,
    waterWalk,
    canLand,
    terrainDiscount,
    nativeTerrain
  })
  return isDiagonalStep(from, to) ? Math.floor(straightCost * Math.SQRT2) : straightCost
}

function chargeSteps(steps) {
  const { map, path, remainingMovementPoints, flight = null, waterWalk = null } = steps
  const { terrainDiscount = 0, nativeTerrain = null, lastStepEndsDay = false } = steps
  const { canLand = map.isPassable } = steps
  const move = { map, flight, waterWalk, canLand, terrainDiscount, nativeTerrain }
  const charges = []
  let remaining = remainingMovementPoints

  for (let index = 1; index < path.length; index += 1) {
    const from = path[index - 1]
    const to = path[index]
    const cost = stepCost({ ...move, from, to })
    const takesAllLeft =
      cost > remaining &&
      isDiagonalStep(from, to) &&
      remaining >= straightStepCost({ ...move, from, to })
    if (cost > remaining && !takesAllLeft) {
      break
    }

    const endsDay =
      takesAllLeft ||
      (lastStepEndsDay && index === path.length - 1) ||
      remaining - cost < cheapestStepFrom(move, to)
    const charge = endsDay ? remaining : cost
    charges.push(charge)
    remaining -= charge
  }

  return charges
}

const WALKING = Object.freeze({
  flight: null,
  waterWalk: null,
  terrainDiscount: 0,
  nativeTerrain: null
})
const movementByHero = new WeakMap()

// Read on every step the route search weighs, so worked out once per change to the hero.
function movementOf(state, heroId) {
  const hero = state.heroDetails?.[heroId]
  if (!hero) {
    return WALKING
  }
  if (!movementByHero.has(hero)) {
    movementByHero.set(hero, {
      flight: hero.flight ?? null,
      waterWalk: hero.waterWalk ?? null,
      terrainDiscount: PATHFINDING_DISCOUNT[secondarySkillLevel(hero, 'PATHFINDING')] ?? 0,
      nativeTerrain: armyNativeTerrain(state, hero.army)
    })
  }
  return movementByHero.get(hero)
}

const canLandFromBoat = (state, tile) => !isHoleAt(state, tile)

export const heroesMovementRules = Object.freeze({
  stepCost,
  chargeSteps,
  movementOf,
  canLandFromBoat
})
