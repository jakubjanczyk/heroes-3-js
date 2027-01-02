import { heroIdAt, heroIdsOf, isRemoved, isTileExplored } from '../state/queries.js'
import { garrisonAfterRecruiting } from './computer-recruiting.js'
import { outmatches } from './computer-strength.js'
import { garrisonStrength, strengthInTown } from './computer-weighing.js'
import { heroAsHired } from './hero-for-hire.js'
import {
  MOVEMENT_INTERACTION_KIND_ARTIFACT_PICK_UP,
  MOVEMENT_INTERACTION_KIND_RESOURCE_COLLECT,
  MOVEMENT_INTERACTION_KIND_TREASURE_CHEST_OPEN
} from './interaction-kinds.js'
import { getArmyStrength } from './monster-stacks.js'
import { resourcesOf } from './state/kingdoms.js'
import { builtIn, tavernCountOf, townIdsOf, townTile, townType } from './state/towns.js'
import { townBuildingsCatalogue } from './town-buildings.js'
import { canAfford, leftOver } from './treasury.js'

const MAX_HEROES = 3
const THINGS_TO_GATHER_PER_HERO = 5

const GATHERED_KINDS = [
  MOVEMENT_INTERACTION_KIND_RESOURCE_COLLECT,
  MOVEMENT_INTERACTION_KIND_TREASURE_CHEST_OPEN,
  MOVEMENT_INTERACTION_KIND_ARTIFACT_PICK_UP
]

// Without a hero, a player with a Tavern builds nothing that would put off hiring one.
export function keptForFirstHero({ state, player, cost }) {
  const isHiring = heroIdsOf(state, player).length === 0 && tavernCountOf(state, player) > 0
  return isHiring ? (cost ?? {}) : {}
}

function thingsToGather({ state, player, targets }) {
  return targets.filter(
    ({ id, kind, tile }) =>
      GATHERED_KINDS.includes(kind) && !isRemoved(state, id) && isTileExplored(state, player, tile)
  )
}

function townsToHireIn({ state, player, cost, treasury }) {
  const mayHire = cost && heroIdsOf(state, player).length < MAX_HEROES && canAfford(treasury, cost)
  return mayHire
    ? townIdsOf(state, player).filter(
        (townId) =>
          builtIn(state, townId).has('TAVERN') && heroIdAt(state, townTile(state, townId)) === null
      )
    : []
}

// The towns a computer player may hire its first hero in, or another to gather. `kept` is what it
// saves for a building, which only a player without a hero spends.
export function townsToHireGathererIn({ state, player, targets, cost, kept }) {
  const heroCount = heroIdsOf(state, player).length
  const resources = resourcesOf(state, player)
  if (heroCount === 0) {
    return townsToHireIn({ state, player, cost, treasury: resources })
  }
  const hasEnoughToGather =
    thingsToGather({ state, player, targets }).length > heroCount * THINGS_TO_GATHER_PER_HERO
  return hasEnoughToGather
    ? townsToHireIn({ state, player, cost, treasury: leftOver(resources, kept) })
    : []
}

export function townsToHireDefenderIn({ state, player, cost }) {
  return townsToHireIn({ state, player, cost, treasury: resourcesOf(state, player) })
}

export function townsInNeedOfDefender({ state, townIds, danger, definitions }) {
  return townIds.filter(
    (id) =>
      danger.get(id) > 0 &&
      !outmatches(garrisonStrength({ state, definitions }, { id }), danger.get(id))
  )
}

function slotOfStrongest(heroes, strengthOf) {
  const strengths = heroes.map((hero) => (hero ? strengthOf(hero) : -1))
  const strength = Math.max(...strengths)
  return { slot: strengths.indexOf(strength), strength }
}

function strongestDefender({ state, player, townId, heroes, definitions, cost }) {
  const garrison = garrisonAfterRecruiting({
    state,
    townId,
    buildings: townBuildingsCatalogue(definitions, townType(state, townId)).buildings,
    monsters: definitions.monsters,
    treasury: leftOver(resourcesOf(state, player), cost)
  })
  return slotOfStrongest(heroes, (offered) =>
    strengthInTown(
      { state, hero: heroAsHired({ state, offered, definitions }), definitions },
      { id: townId },
      garrison
    )
  )
}

// The hero to hire for the first town that holds with them, or null.
export function decideDefender({ state, player, townIds, heroes, danger, definitions, cost }) {
  for (const townId of townsInNeedOfDefender({ state, townIds, danger, definitions })) {
    const { slot, strength } = strongestDefender({
      state,
      player,
      townId,
      heroes,
      definitions,
      cost
    })
    if (outmatches(strength, danger.get(townId))) {
      return { townId, slot }
    }
  }
  return null
}

const distanceBetween = (from, to) => Math.hypot(from.x - to.x, from.y - to.y)

function countNearestTo({ state, player, townId, things }) {
  const otherTowns = townIdsOf(state, player).filter((id) => id !== townId)
  const distanceTo = (id, { tile }) => distanceBetween(townTile(state, id), tile)
  return things.filter((thing) =>
    otherTowns.every((otherId) => distanceTo(townId, thing) < distanceTo(otherId, thing))
  ).length
}

function bestTownToGatherFrom({ state, player, townIds, targets, danger }) {
  const outOfReach = townIds.filter((townId) => danger.get(townId) === 0)
  if (outOfReach.length === 0) {
    return townIds[0]
  }
  const things = thingsToGather({ state, player, targets })
  const counts = outOfReach.map((townId) => countNearestTo({ state, player, townId, things }))
  return outOfReach[counts.indexOf(Math.max(...counts))]
}

export function decideGatherer({ state, player, townIds, heroes, targets, danger, definitions }) {
  const { slot } = slotOfStrongest(heroes, ({ army }) => getArmyStrength(army, definitions))
  return { townId: bestTownToGatherFrom({ state, player, townIds, targets, danger }), slot }
}
