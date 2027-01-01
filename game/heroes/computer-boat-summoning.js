import { sameTile, tileKey } from '../../engine/tile-utils.js'
import { isAboard, isTileExplored } from '../state/queries.js'
import { boatsThatCanCome, freeWaterBeside } from './boats.js'
import { walkToShore } from './computer-boat-buying.js'
import { exploredShore, weighCrossings } from './computer-boats.js'
import { byScore, reachableByCost, reachesToday } from './computer-weighing.js'
import { knownSpells, spellCost, spellSkillLevel } from './spell-book.js'
import { isMagicBlockedAt } from './state/map-objects.js'

const SUMMONED_BOAT = 'summoned-boat'

function knowsABoatWouldCome({ state, player, heroId, hero, definitions }, spell) {
  return (
    spell.summonBoat.createsBoat[spellSkillLevel(hero, spell, definitions)] ||
    boatsThatCanCome(state, heroId).some(({ tile }) => isTileExplored(state, player, tile))
  )
}

function spellIdToSummonWith(decision) {
  const { hero, definitions } = decision
  return knownSpells(hero, definitions).find((id) => {
    const spell = definitions.spells?.[id]
    return (
      spell?.summonBoat &&
      spellCost(hero, spell, definitions) <= hero.spellPoints &&
      knowsABoatWouldCome(decision, spell)
    )
  })
}

const routesWithBoat = ({ routesOf, heroId }) =>
  routesOf(heroId, { offeredBoatIdAt: () => SUMMONED_BOAT })

export function shoreToCastFrom(decision) {
  const { state, tile: heroTile, routes } = decision
  const shore = exploredShore(decision).filter(({ tile }) => !isMagicBlockedAt(state, tile))
  const isHeroOnShore = shore.some(({ tile }) => sameTile(tile, heroTile))
  return [
    ...(isHeroOnShore ? [{ tile: heroTile, path: [heroTile] }] : []),
    ...reachableByCost(
      shore.filter(({ tile }) => routes.isEmpty(tile)),
      routes
    )
  ]
}

// The boat comes to one tile beside the hero, so each place to board goes with the shore tile the
// hero casts from, the nearest one for that water.
function placesToBoard(decision) {
  const { state, player, map, routes } = decision
  const { routeCost } = routesWithBoat(decision)
  const placeByWater = new Map()
  for (const { tile: shore, path: toShore } of shoreToCastFrom(decision)) {
    const tile = freeWaterBeside(shore, { map, isFree: routes.isClear })
    if (tile && isTileExplored(state, player, tile)) {
      const path = [...toShore, tile]
      const place = { tile, path, cost: routeCost(path) }
      const known = placeByWater.get(tileKey(tile))
      if (!known || place.cost < known.cost) {
        placeByWater.set(tileKey(tile), place)
      }
    }
  }
  return [...placeByWater.values()]
}

function moveToSummonedBoat(decision, path, spellId) {
  const [, ...stepsToBoat] = path
  if (stepsToBoat.length > 1) {
    return walkToShore(decision, path)
  }
  return reachesToday(routesWithBoat(decision), path) ? { summonsBoatWith: spellId } : null
}

export function bestTripInSummonedBoat(decision, weighing) {
  const { state, heroId } = decision
  const spellId = isAboard(state, heroId) ? undefined : spellIdToSummonWith(decision)
  if (!spellId) {
    return undefined
  }
  const [best] = weighCrossings(decision, {
    ...weighing,
    placesToBoard: () => placesToBoard(decision),
    scoreToBeat: 0
  }).sort(byScore)
  return best && { ...best, toMove: () => moveToSummonedBoat(decision, best.path, spellId) }
}
