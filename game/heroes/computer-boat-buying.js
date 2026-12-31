import { heroIdsOf, isAboard } from '../state/queries.js'
import { weighCrossings } from './computer-boats.js'
import { createDangerMap } from './computer-threats.js'
import { byScore, reachesToday } from './computer-weighing.js'
import { resourcesWorth } from './computer-worth.js'
import { BOAT_COST } from './shipyard.js'
import { canAfford } from './treasury.js'

// The decision as it would be with the boat already there, for its enemies too.
function decisionWith(decision, boat) {
  const { state, player, heroId, definitions, monoliths } = decision
  const routesOf = (id, options) => decision.routesOf(id, { ...options, offeredBoats: [boat] })
  return {
    ...decision,
    routesOf,
    routes: routesOf(heroId),
    dangerAt: createDangerMap({ state, player, heroId, routesOf, definitions, monoliths })
  }
}

function worthOfAll(trips, worthOf) {
  const targets = new Set(trips.map(({ target }) => target))
  return [...targets].reduce((sum, target) => sum + worthOf(target), 0)
}

// The best trip in a boat the hero's owner would buy for it, out of those whose targets are
// together worth more than `minWorth`.
function bestTripInNewBoat(decision, weighing, minWorth) {
  const { state, heroId, boatsForSale, treasury } = decision
  if (isAboard(state, heroId) || !canAfford(treasury, BOAT_COST)) {
    return undefined
  }
  const [best] = boatsForSale
    .flatMap((boat) => {
      const trips = weighCrossings(decisionWith(decision, boat), {
        ...weighing,
        boats: [boat],
        scoreToBeat: 0
      })
      return worthOfAll(trips, weighing.worthOf) > minWorth
        ? trips.map((trip) => ({ ...trip, buysBoatAt: boat.id }))
        : []
    })
    .sort(byScore)
  return best
}

export function bestTripWorthABoat(decision, weighing) {
  return bestTripInNewBoat(decision, weighing, resourcesWorth(BOAT_COST, decision.definitions))
}

export function bestExplorationInNewBoat(decision, weighing) {
  const { state, player } = decision
  const isAnyoneAtSea = heroIdsOf(state, player).some((heroId) => isAboard(state, heroId))
  return isAnyoneAtSea ? undefined : bestTripInNewBoat(decision, weighing, 0)
}

// The boat is bought on the day the hero boards it; until then the hero walks to the shore beside
// its tile.
export function moveToNewBoat(decision, { buysBoatAt, tile, path }) {
  const { routes } = decisionWith(decision, { id: buysBoatAt, tile })
  if (reachesToday(routes, path)) {
    return { buysBoatAt, targetTile: tile, path }
  }
  const toShore = path.slice(0, -1)
  return decision.routes.chargeStepsToday(toShore).length === 0
    ? null
    : { targetTile: toShore.at(-1), path: toShore }
}
