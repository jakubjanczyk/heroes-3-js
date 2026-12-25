import { resourcesOf } from './state/kingdoms.js'

function changeWithin(held, resources) {
  return Object.fromEntries(
    Object.entries(resources).map(([resourceType, amount]) => {
      const heldAmount = held[resourceType] ?? 0
      return [resourceType, Math.max(heldAmount + amount, 0) - heldAmount]
    })
  )
}

function isOnDay({ day, every }, turnNumber) {
  if (!every || turnNumber < day) {
    return turnNumber === day
  }
  return (turnNumber - day) % every === 0
}

const isFor = ({ players }, player) => !players || players.includes(player)

export function timedEventsOnDay(timedEvents, turnNumber, player) {
  return [...timedEvents.entries()]
    .filter(([, timedEvent]) => isOnDay(timedEvent, turnNumber) && isFor(timedEvent, player))
    .map(([event, timedEvent]) => ({ event, timedEvent }))
}

export function resourceChangeOf({ resources = {} }, player, state) {
  return changeWithin(resourcesOf(state, player), resources)
}
