import { heroOwner } from '../state/queries.js'
import { hasAnyoneBeenInside, objectGuards } from './state/map-objects.js'

// A one-time event whose guards died along with the hero's army is lost, though no one visited it.
const isOver = (state, { id, guards = [] }) => guards.length > 0 || hasAnyoneBeenInside(state, id)

export function happensFor(state, event, heroId) {
  const { id, players, everyVisit = false } = event
  if (players && !players.includes(heroOwner(state, heroId))) {
    return false
  }
  return everyVisit || objectGuards(state, id).length > 0 || !isOver(state, event)
}
