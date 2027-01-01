import { tileKey } from '../../engine/tile-utils.js'
import { isAboard, isTileExplored } from '../state/queries.js'
import { isSafeAt, reachableByCost, scoreFor, weighTargets } from './computer-weighing.js'
import { fullMovementPoints, fullMovementPointsAtSea } from './movement-points.js'

const NEIGHBOR_OFFSETS = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => ({ dx, dy })))

export function emptyBoats({ state, player }) {
  return Object.entries(state.boats)
    .filter(([, { heroId, tile }]) => heroId === null && isTileExplored(state, player, tile))
    .map(([id, { tile }]) => ({ id, tile }))
}

export function exploredShore({ state, player, map }) {
  const isShore = ({ x, y }) =>
    NEIGHBOR_OFFSETS.some(({ dx, dy }) => map.isWater({ x: x + dx, y: y + dy }))
  const shore = []
  for (let y = 0; y < map.height; y += 1) {
    for (let x = 0; x < map.width; x += 1) {
      const tile = { x, y }
      if (
        map.isPassable(tile) &&
        !map.isWater(tile) &&
        isShore(tile) &&
        isTileExplored(state, player, tile)
      ) {
        shore.push({ tile })
      }
    }
  }
  return shore
}

// The hero spends the night where it boards or lands.
export function safeForTheNight(decision, places) {
  const danger = decision.dangerAt(places.map(({ tile }) => tile))
  return places.filter(({ tile }, index) => isSafeAt(decision, tile, danger[index]))
}

// The decision as it would be on the day after the hero got to one of `places`. The movement points
// it has differ at sea, so what each place cost is counted in days of the new ones.
function decisionFrom(decision, places, { aboard, maxMovementPoints }) {
  const toNewPoints = maxMovementPoints / decision.maxMovementPoints
  const starts = places.map(({ tile, cost }) => ({ tile, cost: cost * toNewPoints }))
  const costByStart = new Map(starts.map(({ tile, cost }) => [tileKey(tile), cost]))
  const routes = decision.routesOf(decision.heroId, {
    standingAt: { tile: places[0].tile, movementPoints: 0, maxMovementPoints, aboard }
  })
  return {
    ...decision,
    maxMovementPoints,
    routes: {
      ...routes,
      planRoutes: (tiles) => routes.planRoutes(tiles, { starts }),
      routeCost: (path) => costByStart.get(tileKey(path[0])) + routes.routeCost(path)
    }
  }
}

// `candidates` set off from `places`: the hero goes to the place first.
function byWayOf(places, candidates) {
  const placeByTile = new Map(places.map((place) => [tileKey(place.tile), place]))
  return candidates.map((candidate) => {
    const { tile, path } = placeByTile.get(tileKey(candidate.path[0]))
    return { ...candidate, tile, path }
  })
}

// Targets a hero can only get to by boat, or sooner by it, scored by the days of the whole way.
// The path of each is its first leg: to the boat, or for a hero at sea to where it lands. One that
// scores no more than `scoreToBeat` is left out, and places too far for even the best target to beat
// it aren't searched from, as the searches are slow. `placesToBoard` gives the reachable places of
// boats that aren't there yet, in place of `boats`.
export function weighCrossings(
  decision,
  { openTargets, worthOf, risk, scoreToBeat, boats = emptyBoats(decision), placesToBoard }
) {
  const { state, heroId, hero, definitions } = decision
  const worth = Math.max(0, ...openTargets.map(worthOf))
  const beatsScore =
    ({ maxMovementPoints }) =>
    ({ cost }) =>
      scoreFor({ worth, cost, maxMovementPoints }) > scoreToBeat

  function worthSettingOffFrom(from, reachable) {
    return safeForTheNight(from, reachable.filter(beatsScore(from)))
  }

  function placesToSetOffFrom(from, places) {
    return worthSettingOffFrom(from, reachableByCost(places, from.routes))
  }

  function weighFrom(from) {
    return weighTargets(from, reachableByCost(openTargets, from.routes), { worthOf, risk })
  }

  function weighLandings(atSea) {
    const landings = placesToSetOffFrom(atSea, exploredShore(decision))
    if (landings.length === 0) {
      return []
    }
    const ashore = decisionFrom(atSea, landings, {
      aboard: false,
      maxMovementPoints: fullMovementPoints(hero, definitions)
    })
    return byWayOf(landings, weighFrom(ashore))
  }

  // Gives up the search for a boat once no target could beat the score from there. The day on top is
  // for a day's last step, which can cost a little less than the search counts.
  function withinReachOfTheScore() {
    const { routes, maxMovementPoints } = decision
    const maxDays = scoreToBeat > 0 ? worth / scoreToBeat + 1 : Number.POSITIVE_INFINITY
    const maxCost = maxDays * maxMovementPoints
    return {
      ...decision,
      routes: { ...routes, planRoutes: (tiles) => routes.planRoutes(tiles, { maxCost }) }
    }
  }

  function weighBoats() {
    const boardable = placesToBoard
      ? worthSettingOffFrom(decision, placesToBoard())
      : placesToSetOffFrom(withinReachOfTheScore(), boats)
    if (boardable.length === 0) {
      return []
    }
    const atSea = decisionFrom(decision, boardable, {
      aboard: true,
      maxMovementPoints: fullMovementPointsAtSea(hero, definitions)
    })
    return byWayOf(boardable, [...weighFrom(atSea), ...weighLandings(atSea)])
  }

  if (worth === 0) {
    return []
  }
  const crossings = isAboard(state, heroId) ? weighLandings(decision) : weighBoats()
  return crossings.filter(({ score }) => score > scoreToBeat)
}
