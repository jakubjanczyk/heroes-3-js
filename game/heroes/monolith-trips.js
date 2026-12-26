import { heroIdAt, heroMovementPoints, isTileExplored } from '../state/queries.js'
import { reachesToday } from './computer-weighing.js'
import { MOVEMENT_INTERACTION_KIND_MONOLITH_ENTER } from './interaction-kinds.js'
import { monolithExits } from './monoliths.js'

export function waysThrough({ state, player, heroId, definitions, monoliths }) {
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
