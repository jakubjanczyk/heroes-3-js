import { sameTile } from '../../engine/tile-utils.js'
import { GRAIL_SPOT } from './computer-grail.js'
import { heroStrength, outmatches, withWalls } from './computer-strength.js'
import {
  MOVEMENT_INTERACTION_KIND_GARRISON_ATTACK,
  MOVEMENT_INTERACTION_KIND_HERO_MEET,
  MOVEMENT_INTERACTION_KIND_MONSTER_COMBAT
} from './interaction-kinds.js'
import { getArmyStrength } from './monster-stacks.js'
import { townGarrison } from './state/towns.js'
import { joinGarrison } from './town-garrison.js'

// A monster is reached by fighting it, and only it; anything else without a fight.
function reachesTarget(routes, target, path) {
  const pathToBattle = routes.getPathToBattle(path)
  if (target.kind !== MOVEMENT_INTERACTION_KIND_MONSTER_COMBAT) {
    return pathToBattle === null
  }
  if (pathToBattle === null || pathToBattle.length === path.length) {
    return pathToBattle !== null
  }
  const battles = routes.battlesOnArrivalAt(pathToBattle.at(-1))
  return (
    pathToBattle.length === path.length - 1 &&
    battles.length > 0 &&
    battles.every(({ entityId }) => entityId === target.id)
  )
}

function byCostThenTile(a, b) {
  return a.cost - b.cost || a.tile.y - b.tile.y || a.tile.x - b.tile.x
}

// The targets the hero can reach, each with its route and what the route costs, nearest first.
export function reachableByCost(targets, routes) {
  const paths = routes.planRoutes(targets.map(({ tile }) => tile))
  return targets
    .map((target, index) => ({ target, tile: target.tile, path: paths[index] }))
    .filter(({ target, path }) => path !== null && reachesTarget(routes, target, path))
    .map((target) => ({ ...target, cost: routes.routeCost(target.path) }))
    .sort(byCostThenTile)
}

export function byScore(a, b) {
  return b.score - a.score || byCostThenTile(a, b)
}

// A target's score is its worth over the days the route takes, the movement points it costs over
// the hero's day of them.
export function scoreFor({ worth, cost, maxMovementPoints }) {
  return worth / (Math.max(cost, 1) / maxMovementPoints)
}

export function reachesToday(routes, path) {
  return routes.chargeStepsToday(path).length === path.length - 1
}

const KINDS_FOUGHT_FROM_THE_TILE_BEFORE = [
  MOVEMENT_INTERACTION_KIND_MONSTER_COMBAT,
  MOVEMENT_INTERACTION_KIND_GARRISON_ATTACK,
  MOVEMENT_INTERACTION_KIND_HERO_MEET
]

function standingTile({ target, path }) {
  return KINDS_FOUGHT_FROM_THE_TILE_BEFORE.includes(target.kind) ? path.at(-2) : path.at(-1)
}

export function garrisonStrength({ state, definitions }, town) {
  return withWalls(state, town.id, getArmyStrength(townGarrison(state, town.id), definitions))
}

export function strengthInTown(decision, town) {
  const { state, hero, definitions } = decision
  const army = joinGarrison(hero.army, townGarrison(state, town.id)).army
  return withWalls(state, town.id, heroStrength({ ...hero, army }, definitions))
}

function strengthAt(decision, tile) {
  const town = decision.ownTowns.find((ownTown) => sameTile(ownTown.tile, tile))
  return town ? strengthInTown(decision, town) : heroStrength(decision.hero, decision.definitions)
}

export function isSafeAt(decision, tile, danger) {
  return danger === 0 || outmatches(strengthAt(decision, tile), danger)
}

// Where a stronger enemy hero can reach it next turn, a target the hero gets to today is worth
// less what the hero risks there; one further off isn't a target, as the hero would flee its
// danger the next day before getting there. An exploration tile there isn't one either, nor is the
// Grail's spot, where the hero has to spend the night before it digs.
export function weighTargets(decision, reachable, { worthOf, risk = null }) {
  const { routes, isThreatened, maxMovementPoints } = decision
  const danger = decision.dangerAt(reachable.map(standingTile))
  return reachable.flatMap((candidate, index) => {
    const worth = worthOf(candidate.target)
    const scored = (worthThere) => ({
      ...candidate,
      score: scoreFor({ worth: worthThere, cost: candidate.cost, maxMovementPoints })
    })
    if (isSafeAt(decision, standingTile(candidate), danger[index])) {
      return [scored(worth)]
    }
    const isWorthTheRisk =
      risk !== null && !isThreatened && worth > risk && candidate.target.kind !== GRAIL_SPOT
    return isWorthTheRisk && reachesToday(routes, candidate.path) ? [scored(worth - risk)] : []
  })
}
