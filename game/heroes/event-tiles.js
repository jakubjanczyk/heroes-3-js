import { heroOwner, viewingPlayer } from '../state/queries.js'
import { hasAnyoneBeenInside, objectGuards } from './state/map-objects.js'

// A one-time event whose guards died along with the hero's army is lost, though no one visited it.
const isOver = (state, { id, guards = [] }) => guards.length > 0 || hasAnyoneBeenInside(state, id)

export function happensFor(state, event, heroId) {
  const { id, players, everyVisit = false } = event
  const owner = heroOwner(state, heroId)
  if (players && !players.includes(owner)) {
    return false
  }
  if (objectGuards(state, id).length > 0) {
    return owner === viewingPlayer(state)
  }
  return everyVisit || !isOver(state, event)
}
