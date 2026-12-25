import { viewingPlayer } from '../state/queries.js'
import { resourcesOf } from './state/kingdoms.js'

function changeWithin(held, resources) {
  return Object.fromEntries(
    Object.entries(resources).map(([resourceType, amount]) => {
      const heldAmount = held[resourceType] ?? 0
      return [resourceType, Math.max(heldAmount + amount, 0) - heldAmount]
    })
  )
}

function addTo(held, change) {
  const total = { ...held }
  for (const [resourceType, amount] of Object.entries(change)) {
    total[resourceType] = (total[resourceType] ?? 0) + amount
  }
  return total
}

export function timedEventsOnDay(timedEvents, turnNumber, state) {
  const player = viewingPlayer(state)
  let held = resourcesOf(state, player)
  const happened = []
  for (const [event, { day, resources = {} }] of timedEvents.entries()) {
    if (day === turnNumber) {
      const change = changeWithin(held, resources)
      held = addTo(held, change)
      happened.push({ event, turnNumber, player, resources: change })
    }
  }
  return happened
}
