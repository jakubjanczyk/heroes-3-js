import { heroIdAt, heroIdsOf, isRemoved, isTileExplored } from '../state/queries.js'
import {
  MOVEMENT_INTERACTION_KIND_ARTIFACT_PICK_UP,
  MOVEMENT_INTERACTION_KIND_RESOURCE_COLLECT,
  MOVEMENT_INTERACTION_KIND_TREASURE_CHEST_OPEN
} from './interaction-kinds.js'
import { getArmyStrength } from './monster-stacks.js'
import { resourcesOf } from './state/kingdoms.js'
import { builtIn, tavernCountOf, townIdsOf, townTile } from './state/towns.js'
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

function wantsAnotherHero({ state, player, targets }) {
  const heroCount = heroIdsOf(state, player).length
  const thingsToGather = targets.filter(
    ({ id, kind, tile }) =>
      GATHERED_KINDS.includes(kind) && !isRemoved(state, id) && isTileExplored(state, player, tile)
  )
  return heroCount < MAX_HEROES && thingsToGather.length > heroCount * THINGS_TO_GATHER_PER_HERO
}

// The town a computer player hires a hero in now, or null. `kept` is what it saves for a building,
// which only a player without a hero spends.
export function decideTownToHireIn({ state, player, targets, cost, kept }) {
  if (!cost) {
    return null
  }
  const hasNoHero = heroIdsOf(state, player).length === 0
  const resources = resourcesOf(state, player)
  const treasury = hasNoHero ? resources : leftOver(resources, kept)
  if (!canAfford(treasury, cost) || !(hasNoHero || wantsAnotherHero({ state, player, targets }))) {
    return null
  }
  return (
    townIdsOf(state, player).find(
      (townId) =>
        builtIn(state, townId).has('TAVERN') && heroIdAt(state, townTile(state, townId)) === null
    ) ?? null
  )
}

export function strongestHeroSlot(heroes, definitions) {
  const strengths = heroes.map((hero) => (hero ? getArmyStrength(hero.army, definitions) : -1))
  return strengths.indexOf(Math.max(...strengths))
}
