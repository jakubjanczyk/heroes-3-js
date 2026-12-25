import { recruitableCreaturesByTier } from './creature-recruitment.js'
import { resourcesOf } from './state/kingdoms.js'
import { builtIn, townType } from './state/towns.js'
import { townBuildingsCatalogue } from './town-buildings.js'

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

function creaturesAdded(creatures, { buildings, built, monsters }) {
  const recruitable = recruitableCreaturesByTier({ buildings, built, monsters })
  return Object.entries(creatures).flatMap(([basicCreature, count]) => {
    const tier = monsters?.[basicCreature]?.tier
    const creature = recruitable[tier - 1]?.at(-1)
    return creature ? [{ creature, count }] : []
  })
}

export function townChangeOf({ buildings = [], creatures = {} }, townId, state, definitions) {
  const catalogue = townBuildingsCatalogue(definitions, townType(state, townId)).buildings
  const standing = builtIn(state, townId)
  const newBuildings = buildings.filter((id) => catalogue[id] && !standing.has(id))
  return {
    buildings: newBuildings,
    creatures: creaturesAdded(creatures, {
      buildings: catalogue,
      built: new Set([...standing, ...newBuildings]),
      monsters: definitions?.monsters
    })
  }
}
