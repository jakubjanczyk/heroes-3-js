import { hasFullBackpack } from './artifacts.js'
import { canGrailBeDugUp } from './digging.js'
import { isCrossUncovered } from './puzzle-map.js'
import { buriedGrail } from './state/grail.js'
import { hasBeenInside, obeliskCount, obelisksVisitedBy } from './state/map-objects.js'

export const GRAIL_SPOT = 'grail.spot'

export const isObelisk = (target) => target.type === 'OBELISK'

function seesCross(state, player) {
  return isCrossUncovered({
    grail: buriedGrail(state),
    visited: obelisksVisitedBy(state, player),
    obelisks: obeliskCount(state)
  })
}

export function isObeliskWorthVisiting(state, target, player) {
  return !hasBeenInside(state, target.id, player) && !seesCross(state, player)
}

// Where the hero could dig up the Grail, as far as its owner's own puzzle map shows.
export function grailSpotFor({ state, player, hero, map, objectAt }) {
  if (!seesCross(state, player) || !canGrailBeDugUp(state) || hasFullBackpack(hero.artifacts)) {
    return null
  }
  const { tile } = buriedGrail(state)
  return map.isPassable(tile) && !objectAt(tile) ? tile : null
}
