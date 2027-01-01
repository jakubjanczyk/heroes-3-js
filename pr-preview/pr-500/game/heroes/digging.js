import { heroMovementPoints, heroTile, isAboard } from '../state/queries.js'
import { hasFullBackpack } from './artifacts.js'
import { buriedGrail } from './state/grail.js'
import { heroById } from './state/hero-details.js'
import { isHoleAt } from './state/holes.js'
import { obeliskCount } from './state/map-objects.js'

export const NOTHING_FOUND = 'Nothing here. Where could it be?'
export const GRAIL_FOUND =
  'Congratulations! After spending many hours digging here, your hero has uncovered the Grail.'
const NEEDS_WHOLE_DAY = 'Digging for artifacts requires a whole day, try again tomorrow.'
const NO_ROOM_FOR_GRAIL =
  'Searching for the Grail is fruitless.  Your hero could not carry it even if he found it - all his artifact slots are full.'
const AT_SEA = 'Try looking on land!'
const NOT_CLEAR_GROUND = 'Try searching on clear ground.'

export function isDiggableGround(state, map, tile) {
  return map.isPassable(tile) && !isHoleAt(state, tile)
}

export function isGrailUnder(state, { x, y }) {
  const tile = buriedGrail(state)?.tile
  return obeliskCount(state) > 0 && tile?.x === x && tile?.y === y
}

export function canGrailBeDugUp(state) {
  const tile = buriedGrail(state)?.tile
  return Boolean(tile) && isGrailUnder(state, tile) && !isHoleAt(state, tile)
}

export function reasonNotToDig({ state, map, objectAt, heroId }) {
  const { value, max } = heroMovementPoints(state, heroId)
  if (value < max) {
    return NEEDS_WHOLE_DAY
  }
  if (hasFullBackpack(heroById(state, heroId).artifacts)) {
    return NO_ROOM_FOR_GRAIL
  }
  if (isAboard(state, heroId)) {
    return AT_SEA
  }
  const tile = heroTile(state, heroId)
  return objectAt(tile) || !isDiggableGround(state, map, tile) ? NOT_CLEAR_GROUND : null
}
