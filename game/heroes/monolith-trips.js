import { sameTile } from '../../engine/tile-utils.js'
import {
  heroIdAt,
  heroMovementPoints,
  heroOwner,
  heroTile,
  isTileExplored
} from '../state/queries.js'
import { reachesToday } from './computer-weighing.js'
import { MOVEMENT_INTERACTION_KIND_MONOLITH_ENTER } from './interaction-kinds.js'
import { gateExits } from './map-gates.js'

export function waysThrough({
  state,
  player,
  heroId,
  absentHeroId = null,
  definitions,
  monoliths
}) {
  return monoliths
    .filter(
      ({ type, tile }) =>
        definitions.monoliths[type].isEntrance &&
        isTileExplored(state, player, tile) &&
        [null, heroId, absentHeroId].includes(heroIdAt(state, tile))
    )
    .map((monolith) => ({
      ...monolith,
      kind: MOVEMENT_INTERACTION_KIND_MONOLITH_ENTER,
      exits: gateExits({ state, definitions, gates: monoliths, gate: monolith, heroId })
    }))
    .filter(({ exits }) => exits.length > 0)
}

// The step onto the monolith is paid like any other and the trip is free, so the hero has at the
// exit what that step leaves it, if it gets there today.
function movementPointsAtExit({ state, heroId, routes }, path) {
  const points = heroMovementPoints(state, heroId)?.value ?? 0
  const spent = routes.chargeStepsToday(path).reduce((sum, charge) => sum + charge, 0)
  return reachesToday(routes, path) ? Math.max(0, points - spent) : 0
}

export function routesFromExit(decision, exit, path) {
  return decision.routesOf(decision.heroId, {
    standingAt: { tile: exit.tile, movementPoints: movementPointsAtExit(decision, path) }
  })
}

// Where a hero may come out of a monolith on a new day, and the most movement points it can have
// left there. One already standing on a monolith goes through at once.
export function exitsOnNewDay({ state, heroId, absentHeroId, routes, definitions, monoliths }) {
  const player = heroOwner(state, heroId)
  const maxMovementPoints = heroMovementPoints(state, heroId)?.max ?? Number.POSITIVE_INFINITY
  const ways = waysThrough({ state, player, heroId, absentHeroId, definitions, monoliths })
  const paths = ways.length > 0 ? routes.planRoutes(ways.map(({ tile }) => tile)) : []

  function movementPointsLeft(way, path) {
    if (sameTile(way.tile, heroTile(state, heroId))) {
      return maxMovementPoints
    }
    const getsThere =
      path !== null && routes.getPathToBattle(path) === null && routes.reachesOnNewDay(path)
    return getsThere ? Math.max(0, maxMovementPoints - routes.routeCost(path)) : null
  }

  const exitsById = new Map()
  ways.forEach((way, index) => {
    const movementPoints = movementPointsLeft(way, paths[index])
    if (movementPoints === null) {
      return
    }
    for (const { id, tile } of way.exits) {
      const isOpen =
        isTileExplored(state, player, tile) && [null, absentHeroId].includes(heroIdAt(state, tile))
      if (isOpen && movementPoints >= (exitsById.get(id)?.movementPoints ?? 0)) {
        exitsById.set(id, { tile, movementPoints })
      }
    }
  })
  return [...exitsById.values()]
}
