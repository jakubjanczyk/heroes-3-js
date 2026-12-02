import { secondarySkillLevel } from './secondary-skills.js'

// Adventure map movement:
// - a step costs the movementCost of the tile the hero leaves: its road when both tiles have a
//   road, else its terrain; a diagonal step costs it times √2;
// - a diagonal step that no longer fits is still allowed when a straight one would, and takes
//   all points left;
// - when what is left after a step can't pay the cheapest straight step from the new tile (a
//   road step when a road continues from it), it drops to 0.
// Pathfinding takes `terrainDiscount` off a terrain's cost, never below 100; roads keep theirs.
// A flying hero pays the lesser of a step's usual cost and 100 + the flight's penalty, and the
// latter for a step off a tile they can't land on.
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

function terrainCost(map, tile, terrainDiscount) {
  const cost = map.getTerrainType(tile)?.movementCost ?? DEFAULT_TERRAIN_MOVEMENT_COST
  return Math.max(DEFAULT_TERRAIN_MOVEMENT_COST, cost - terrainDiscount)
}

function walkingStepCost({ map, from, to, terrainDiscount }) {
  const fromRoad = map.getRoadType(from)
  return fromRoad && map.getRoadType(to)
    ? fromRoad.movementCost
    : terrainCost(map, from, terrainDiscount)
}

function straightStepCost(step) {
  const { from, flight, canLand } = step
  if (!flight) {
    return walkingStepCost(step)
  }
  const flyingCost = DEFAULT_TERRAIN_MOVEMENT_COST + flight.penalty
  return canLand(from) ? Math.min(walkingStepCost(step), flyingCost) : flyingCost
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
  const { map, from, to, flight = null, canLand = map.isPassable, terrainDiscount = 0 } = step
  const straightCost = straightStepCost({ map, from, to, flight, canLand, terrainDiscount })
  return isDiagonalStep(from, to) ? Math.floor(straightCost * Math.SQRT2) : straightCost
}

function chargeSteps(steps) {
  const { map, path, remainingMovementPoints, flight = null, canLand, terrainDiscount = 0 } = steps
  const move = { map, flight, canLand: canLand ?? map.isPassable, terrainDiscount }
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

    const charge = takesAllLeft || remaining - cost < cheapestStepFrom(move, to) ? remaining : cost
    charges.push(charge)
    remaining -= charge
  }

  return charges
}

const WALKING = Object.freeze({ flight: null, terrainDiscount: 0 })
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
      terrainDiscount: PATHFINDING_DISCOUNT[secondarySkillLevel(hero, 'PATHFINDING')] ?? 0
    })
  }
  return movementByHero.get(hero)
}

export const heroesMovementRules = Object.freeze({ stepCost, chargeSteps, movementOf })
