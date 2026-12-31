import { isTileExplored, unexploredTilesInSight } from '../state/queries.js'
import { monolithsToExplore } from './computer-monoliths.js'
import { heroSightRadius } from './state/fog.js'

export function emptyExploredTiles({ state, player, map, isEmpty, canStandOn = map.isPassable }) {
  const tiles = []
  for (let y = 0; y < map.height; y += 1) {
    for (let x = 0; x < map.width; x += 1) {
      const tile = { x, y }
      if (isTileExplored(state, player, tile) && canStandOn(tile) && isEmpty(tile)) {
        tiles.push(tile)
      }
    }
  }
  return tiles
}

// A hero only goes to tiles its owner has explored, so it explores from those that would show
// it some it hasn't.
export function placesToExplore(decision) {
  const { state, player, map, routes, hero } = decision
  const isLandOrWater = (tile) => map.isPassable(tile) || map.getTerrainType(tile)?.isWater === true
  const sightRadius = heroSightRadius(hero)
  return [
    ...emptyExploredTiles({
      state,
      player,
      map,
      isEmpty: routes.isEmpty,
      canStandOn: isLandOrWater
    })
      .map((tile) => ({
        tile,
        reveals: unexploredTilesInSight(state, player, tile, sightRadius)
      }))
      .filter(({ reveals }) => reveals > 0),
    ...monolithsToExplore(decision)
  ]
}

// Squared, so that a long way revealing much beats creeping a tile at a time.
export function revealWorth({ reveals }) {
  return reveals ** 2
}
