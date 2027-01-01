import { sameTile, tileKey } from '../../engine/tile-utils.js'
import { heroMovementPoints, isAboard } from '../state/queries.js'
import { crossingOf } from './adventure-spells.js'
import { shoreToCastFrom } from './computer-boat-summoning.js'
import { exploredShore, safeForTheNight } from './computer-boats.js'
import { byScore, isSafeAt, reachableByCost, weighTargets } from './computer-weighing.js'
import { knownSpells, spellCost } from './spell-book.js'
import { isMagicBlockedAt } from './state/map-objects.js'

function spellIdToWalkOnWaterWith({ state, heroId, hero, definitions }) {
  if (isAboard(state, heroId) || hero.flight || hero.waterWalk) {
    return undefined
  }
  return knownSpells(hero, definitions).find((id) => {
    const spell = definitions.spells?.[id]
    return spell?.waterWalk && spellCost(hero, spell, definitions) <= hero.spellPoints
  })
}

function routesOnceCast({ routesOf, heroId, hero, definitions }, spellId, standingAt) {
  const castCrossing = crossingOf(hero, definitions.spells[spellId], definitions)
  return routesOf(heroId, { castCrossing, standingAt })
}

const goesOverWater = (path, map) => path.slice(1, -1).some(map.isWater)

// A route only goes over water the hero gets across on the day it casts the spell.
function weighRoutesOverWater(decision, routes, { openTargets, worthOf }) {
  const { map, dangerAt } = decision
  const overWater = reachableByCost(openTargets, routes).filter(({ path }) =>
    goesOverWater(path, map)
  )
  return weighTargets({ ...decision, routes }, overWater, { worthOf }).filter(({ path }) => {
    const stepsToday = routes.chargeStepsToday(path).length
    const nightTile = path[stepsToday]
    return stepsToday === path.length - 1 || isSafeAt(decision, nightTile, dangerAt([nightTile])[0])
  })
}

// Looks no further than today's movement points, so it is much quicker than weighing the targets.
function crossesToday(decision, routes) {
  const { state, heroId, map } = decision
  const shore = exploredShore(decision).map(({ tile }) => tile)
  const maxCost = heroMovementPoints(state, heroId)?.value ?? 0
  return routes
    .planRoutes(shore, { maxCost })
    .some((path) => path !== null && goesOverWater(path, map))
}

function bestTripFromHere(decision, spellId, weighing) {
  const routes = routesOnceCast(decision, spellId)
  if (isMagicBlockedAt(decision.state, decision.tile) || !crossesToday(decision, routes)) {
    return undefined
  }
  const [best] = weighRoutesOverWater(decision, routes, weighing).sort(byScore)
  return (
    best && {
      ...best,
      toMove: () => ({ casts: spellId, targetTile: best.tile, path: best.path })
    }
  )
}

function routesFromShore(decision, spellId, shore) {
  const { maxMovementPoints } = decision
  const starts = shore.map(({ tile }) => ({ tile, cost: 0 }))
  const costToShore = new Map(
    shore.map(({ tile, cost = 0 }) => [
      tileKey(tile),
      Math.ceil(cost / maxMovementPoints) * maxMovementPoints
    ])
  )
  const routes = routesOnceCast(decision, spellId, {
    tile: shore[0].tile,
    movementPoints: maxMovementPoints,
    maxMovementPoints
  })
  return {
    ...routes,
    planRoutes: (tiles) => routes.planRoutes(tiles, { starts }),
    routeCost: (path) => costToShore.get(tileKey(path[0])) + routes.routeCost(path)
  }
}

function moveToShore({ tile, routes }, shore) {
  if (sameTile(shore.tile, tile) || routes.chargeStepsToday(shore.path).length === 0) {
    return null
  }
  return { targetTile: shore.tile, path: shore.path }
}

// The spell lasts the day, so the hero first walks to a shore it can cross from with a whole day's
// movement points.
function bestTripFromShore(decision, spellId, weighing) {
  const shore = safeForTheNight(decision, shoreToCastFrom(decision))
  if (shore.length === 0) {
    return undefined
  }
  const routes = routesFromShore(decision, spellId, shore)
  const [best] = weighRoutesOverWater(decision, routes, weighing).sort(byScore)
  if (!best) {
    return undefined
  }
  const castFrom = shore.find(({ tile }) => sameTile(tile, best.path[0]))
  return { ...best, toMove: () => moveToShore(decision, castFrom) }
}

export function bestTripOverWater(decision, weighing) {
  const spellId = spellIdToWalkOnWaterWith(decision)
  if (!spellId) {
    return undefined
  }
  return (
    bestTripFromHere(decision, spellId, weighing) ?? bestTripFromShore(decision, spellId, weighing)
  )
}
