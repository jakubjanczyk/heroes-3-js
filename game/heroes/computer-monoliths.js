import { isInSight } from '../state/fog.js'
import { heroIdAt, isTileExplored } from '../state/queries.js'
import { canBeat } from './computer-strength.js'
import {
  byScore,
  reachableByCost,
  reachesToday,
  scoreFor,
  weighTargets
} from './computer-weighing.js'
import { MOVEMENT_INTERACTION_KIND_HERO_MEET } from './interaction-kinds.js'
import { routesFromExit, waysThrough } from './monolith-trips.js'
import { heroSightRadius } from './state/fog.js'
import { heroById } from './state/hero-details.js'

const isExploredBy =
  ({ state, player }) =>
  ({ tile }) =>
    isTileExplored(state, player, tile)

function scoreFromExit(decision, exit, { path, cost, openTargets, worthOf, risk }) {
  const routes = routesFromExit(decision, exit, path)
  const reachable = reachableByCost(openTargets, routes).map((candidate) => ({
    ...candidate,
    cost: cost + candidate.cost
  }))
  const [best] = weighTargets({ ...decision, routes }, reachable, { worthOf, risk }).sort(byScore)
  return best?.score ?? 0
}

function canBeatHero({ hero, state, definitions }, enemyHeroId) {
  return canBeat({ hero, enemyArmy: heroById(state, enemyHeroId).army, definitions })
}

// For fleeing or defending, monoliths the hero gets to today whose every exit is explored and has
// no enemy hero on it. Each costs the walk there and the longest of the walks on from its exits;
// `costFrom(exit, routes)` is null when there is none, which leaves the monolith out, as does a
// cost of `costToBeat` or more.
export function tripsToday(decision, { costFrom, costToBeat }) {
  const { state, routes } = decision
  const open = waysThrough(decision).filter(({ exits }) =>
    exits.every((exit) => isExploredBy(decision)(exit) && heroIdAt(state, exit.tile) === null)
  )

  function costOfTrip({ target, path, cost }) {
    let longest = 0
    for (const exit of target.exits) {
      const costOn = costFrom(exit, routesFromExit(decision, exit, path))
      if (costOn === null) {
        return null
      }
      longest = Math.max(longest, costOn)
    }
    return cost + longest
  }

  return reachableByCost(open, routes)
    .filter(({ path, cost }) => cost < costToBeat && reachesToday(routes, path))
    .map((trip) => ({ ...trip, cost: costOfTrip(trip) }))
    .filter(({ cost }) => cost !== null && cost < costToBeat)
    .sort((a, b) => a.cost - b.cost)
}

// Monoliths whose every exit is explored, scored by the average of the best the hero could go to
// from each, as the exit is picked at random. One that may lead to a fight it would lose, or
// that scores no more than `scoreToBeat`, is left out. The routes from an exit are slow to search,
// so a monolith too far for even the best target anywhere to beat that score isn't weighed.
export function weighMonoliths(decision, { openTargets, worthOf, risk, scoreToBeat }) {
  const { state, routes, maxMovementPoints } = decision
  const enemyOn = ({ tile }) => heroIdAt(state, tile)
  const explored = waysThrough(decision).filter(
    ({ exits }) =>
      exits.every(isExploredBy(decision)) &&
      exits.every((exit) => enemyOn(exit) === null || canBeatHero(decision, enemyOn(exit)))
  )

  const worth = Math.max(0, ...openTargets.map(worthOf))
  return reachableByCost(explored, routes)
    .filter(({ cost }) => scoreFor({ worth, cost, maxMovementPoints }) > scoreToBeat)
    .map((candidate) => {
      const { path, cost } = candidate
      const scores = candidate.target.exits.map((exit) => {
        const enemyHeroId = enemyOn(exit)
        if (enemyHeroId === null) {
          return scoreFromExit(decision, exit, { path, cost, openTargets, worthOf, risk })
        }
        const enemy = {
          id: enemyHeroId,
          tile: exit.tile,
          kind: MOVEMENT_INTERACTION_KIND_HERO_MEET
        }
        return scoreFor({ worth: worthOf(enemy), cost, maxMovementPoints })
      })
      return { ...candidate, score: scores.reduce((sum, score) => sum + score, 0) / scores.length }
    })
    .filter(({ score }) => score > scoreToBeat)
}

function countTilesInSight(radius) {
  const center = { x: 0, y: 0 }
  let count = 0
  for (let y = -radius; y <= radius; y += 1) {
    for (let x = -radius; x <= radius; x += 1) {
      count += isInSight(center, { x, y }, radius) ? 1 : 0
    }
  }
  return count
}

// What an exit its owner hasn't explored would show the hero isn't known: taken to be all it sees.
export function monolithsToExplore(decision) {
  const tilesInSight = countTilesInSight(heroSightRadius(decision.hero))
  return waysThrough(decision)
    .map((monolith) => {
      const unexplored = monolith.exits.filter((exit) => !isExploredBy(decision)(exit))
      return { ...monolith, reveals: (tilesInSight * unexplored.length) / monolith.exits.length }
    })
    .filter(({ reveals }) => reveals > 0)
}
