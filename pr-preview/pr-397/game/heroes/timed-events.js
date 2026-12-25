import { playerColors } from '../state/queries.js'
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

function isOnDay({ day, every }, turnNumber) {
  if (!every || turnNumber < day) {
    return turnNumber === day
  }
  return (turnNumber - day) % every === 0
}

const isFor = ({ players }, player) => !players || players.includes(player)

function timedEventsOfPlayer(timedEvents, turnNumber, player, state) {
  let held = resourcesOf(state, player)
  const happened = []
  for (const [event, timedEvent] of timedEvents.entries()) {
    if (isOnDay(timedEvent, turnNumber) && isFor(timedEvent, player)) {
      const change = changeWithin(held, timedEvent.resources ?? {})
      held = addTo(held, change)
      happened.push({ event, turnNumber, player, resources: change })
    }
  }
  return happened
}

export function timedEventsOnDay(timedEvents, turnNumber, state) {
  return playerColors(state).flatMap((player) =>
    timedEventsOfPlayer(timedEvents, turnNumber, player, state)
  )
}
