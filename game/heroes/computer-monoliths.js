import { isInSight } from '../state/fog.js'
import { heroIdAt, heroMovementPoints, isTileExplored } from '../state/queries.js'
import { canBeat } from './computer-strength.js'
import {
  byScore,
  reachableByCost,
  reachesToday,
  scoreFor,
  weighTargets
} from './computer-weighing.js'
import {
  MOVEMENT_INTERACTION_KIND_HERO_MEET,
  MOVEMENT_INTERACTION_KIND_MONOLITH_ENTER
} from './interaction-kinds.js'
import { monolithExits } from './monoliths.js'
import { heroSightRadius } from './state/fog.js'
import { heroById } from './state/hero-details.js'

function waysThrough({ state, player, heroId, definitions, monoliths }) {
  return monoliths
    .filter(
      ({ type, tile }) =>
        definitions.monoliths[type].isEntrance &&
        isTileExplored(state, player, tile) &&
        [null, heroId].includes(heroIdAt(state, tile))
    )
    .map((monolith) => ({
      ...monolith,
      kind: MOVEMENT_INTERACTION_KIND_MONOLITH_ENTER,
      exits: monolithExits({ state, definitions, monoliths, monolith, heroId })
    }))
    .filter(({ exits }) => exits.length > 0)
}

const isExploredBy =
  ({ state, player }) =>
  ({ tile }) =>
    isTileExplored(state, player, tile)

// The step onto the monolith is paid like any other and the trip is free, so the hero has at the
// exit what that step leaves it, if it gets there today.
function movementPointsAtExit({ state, heroId, routes }, path) {
  const points = heroMovementPoints(state, heroId)?.value ?? 0
  const spent = routes.chargeStepsToday(path).reduce((sum, charge) => sum + charge, 0)
  return reachesToday(routes, path) ? Math.max(0, points - spent) : 0
}

function scoreFromExit(decision, exit, { path, cost, openTargets, worthOf, risk }) {
  const routes = decision.routesOf(decision.heroId, {
    standingAt: { tile: exit.tile, movementPoints: movementPointsAtExit(decision, path) }
  })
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
