import { heroOwner } from '../state/queries.js'
import { hasAnyoneBeenInside } from './state/map-objects.js'

export function happensFor(state, { id, players, everyVisit = false }, heroId) {
  const isNamed = !players || players.includes(heroOwner(state, heroId))
  return isNamed && (everyVisit || !hasAnyoneBeenInside(state, id))
}
