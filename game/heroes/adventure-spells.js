import {
  emptyBoatIdAt,
  heroIdAt,
  heroMovementPoints,
  heroOwner,
  heroTile,
  isAboard,
  isTileExplored
} from '../state/queries.js'
import { ADVENTURE_CURSOR } from './adventure-cursor.js'
import { boatIdToSummon, freeWaterBeside } from './boats.js'
import { spellSkillLevel } from './spell-book.js'

export const TOO_TIRED_TEXT =
  'Your hero is too tired to cast this spell today.  Try again tomorrow.'
export const NEAREST_TOWN_OCCUPIED_TEXT = 'Nearest town occupied.  Spell Failed!'
export const NO_AVAILABLE_TOWN_TEXT = 'No available town.  Spell Failed!'
// Our own wording: no source shows the game's window for picking the town.
export const TOWN_PORTAL_PROMPT = 'Select the town to teleport to.'

export const DIMENSION_DOOR_FAILED_TEXT = 'Dimension Door failed!'

const FLY_AT_SEA_TEXT = 'The flight spell is not powerful enough to affect a boat.'
const TOWN_PORTAL_AT_SEA_TEXT = 'Spell Failed!  Your hero must be on land to cast this spell.'

const NO_PLACE_FOR_BOAT_TEXT = 'There is no place to put the boat.'
const NO_BOATS_TEXT = 'There are no boats to summon.'
const alreadyInBoatText = (heroName) => `${heroName} is already in a boat.`
const summonBoatFailedText = (heroName) => `${heroName} tried to summon a boat, but failed.`
const scuttleBoatFailedText = (heroName) => `${heroName} tried to scuttle the boat, but failed.`

export const ANTI_MAGIC_AURA_TEXT = 'An aura of anti-magic prevents spellcasting in this garrison.'

export const notSkilledEnoughText = (heroName) =>
  `${heroName} is not skilled enough to cast this spell again today.`

export function canCastOnMap(spell) {
  return Boolean(
    aimsAtTile(spell) ||
      spell?.townPortal ||
      crossesTheMap(spell) ||
      spell?.visions ||
      spell?.summonBoat
  )
}

export function refusalAtSea(state, heroId, spell) {
  if (!isAboard(state, heroId)) {
    return null
  }
  if (spell.fly) {
    return FLY_AT_SEA_TEXT
  }
  return spell.townPortal ? TOWN_PORTAL_AT_SEA_TEXT : null
}

export const crossesTheMap = (spell) => Boolean(spell?.fly || spell?.waterWalk)

// What the hero crosses for the rest of the day, with the penalty of the level they cast it at.
export function crossingOf(hero, spell, definitions) {
  const level = spellSkillLevel(hero, spell, definitions)
  return spell.fly
    ? { flight: { penalty: spell.fly.penalty[level] } }
    : { waterWalk: { penalty: spell.waterWalk.penalty[level] } }
}

export const aimsAtTile = (spell) => Boolean(spell?.dimensionDoor || spell?.scuttleBoat)

function townPortalAt(hero, spell, definitions) {
  const level = spellSkillLevel(hero, spell, definitions)
  return {
    choosesTown: spell.townPortal.choosesTown[level],
    movementPoints: spell.townPortal.movementPoints[level]
  }
}

const squaredDistance = (from, to) => (from.x - to.x) ** 2 + (from.y - to.y) ** 2

function nearestTown(towns, tile) {
  return towns.reduce(
    (nearest, town) =>
      !nearest || squaredDistance(town.tile, tile) < squaredDistance(nearest.tile, tile)
        ? town
        : nearest,
    null
  )
}

const hasNoHeroIn = (state) => (town) => !heroIdAt(state, town.tile)

// `towns` are the caster's player's, each with its id and entrance tile. The outcome is a failure
// message, the towns to choose from, or the town the hero goes to.
export function decideTownPortal({ state, hero, spell, definitions, towns }) {
  const { choosesTown, movementPoints } = townPortalAt(hero, spell, definitions)
  if ((heroMovementPoints(state, hero.id)?.value ?? 0) < movementPoints) {
    return { failure: TOO_TIRED_TEXT }
  }

  if (choosesTown) {
    const choices = towns.filter(hasNoHeroIn(state))
    return choices.length > 0 ? { choices } : { failure: NO_AVAILABLE_TOWN_TEXT }
  }

  const destination = nearestTown(towns, heroTile(state, hero.id))
  if (!destination) {
    return { failure: NO_AVAILABLE_TOWN_TEXT }
  }
  return hasNoHeroIn(state)(destination)
    ? { destination, movementPoints }
    : { failure: NEAREST_TOWN_OCCUPIED_TEXT }
}

// The town the player picked in the window, if it can still be gone to.
export function decideTownPortalTo({ state, hero, spell, definitions, towns, townId }) {
  const outcome = decideTownPortal({ state, hero, spell, definitions, towns })
  const destination = outcome.choices?.find((town) => town.id === townId)
  return destination
    ? { destination, movementPoints: townPortalAt(hero, spell, definitions).movementPoints }
    : { failure: outcome.failure }
}

function dimensionDoorAt(hero, spell, definitions) {
  const level = spellSkillLevel(hero, spell, definitions)
  return {
    castsPerDay: spell.dimensionDoor.castsPerDay[level],
    movementPoints: spell.dimensionDoor.movementPoints[level],
    range: spell.dimensionDoor.range
  }
}

// Whether the hero can start aiming: a failure message, or nothing.
export function decideAiming({ state, hero, spell, spellId, definitions }) {
  if (!spell.dimensionDoor) {
    return {}
  }
  if ((heroMovementPoints(state, hero.id)?.value ?? 0) <= 0) {
    return { failure: TOO_TIRED_TEXT }
  }
  const castsToday = hero.adventureCastsToday?.[spellId] ?? 0
  if (castsToday >= dimensionDoorAt(hero, spell, definitions).castsPerDay) {
    return { failure: notSkilledEnoughText(hero.name) }
  }
  return {}
}

const isInRange = (from, to, range) =>
  Math.abs(to.x - from.x) <= range.x && Math.abs(to.y - from.y) <= range.y

// What a Dimension Door aimed at `tile` does: nothing (the tile can't be picked), fails (from land
// onto water, or from a boat onto land), or takes the hero there.
// `isTaken(tile)` says whether a hero or an object stands on or blocks it.
function dimensionDoorTargetAt({ state, hero, spell, definitions, map, isTaken, tile }) {
  const { range, movementPoints } = dimensionDoorAt(hero, spell, definitions)
  if (!map.inBounds(tile) || !isInRange(heroTile(state, hero.id), tile, range) || isTaken(tile)) {
    return null
  }
  const isWater = Boolean(map.getTerrainType(tile)?.isWater)
  if (!isWater && !map.isPassable(tile)) {
    return null
  }
  return isWater === isAboard(state, hero.id)
    ? { destination: tile, movementPoints }
    : { failure: DIMENSION_DOOR_FAILED_TEXT, movementPoints }
}

function boatIdToScuttleAt({ state, hero, spell, tile }) {
  const canBeAimedAt =
    isInRange(heroTile(state, hero.id), tile, spell.scuttleBoat.range) &&
    isTileExplored(state, heroOwner(state, hero.id), tile)
  return canBeAimedAt ? emptyBoatIdAt(state, tile) : null
}

export function decideScuttleBoat({ hero, spell, definitions, random }) {
  const chance = spell.scuttleBoat.chance[spellSkillLevel(hero, spell, definitions)]
  return random() * 100 < chance ? {} : { failure: scuttleBoatFailedText(hero.name) }
}

// What the aimed spell does to `tile`, with the cursor that shows it: nothing when it can't be
// aimed there.
export function aimedSpellAt(aim) {
  if (aim.spell.scuttleBoat) {
    const boatId = boatIdToScuttleAt(aim)
    return boatId && { boatId, movementPoints: 0, cursor: ADVENTURE_CURSOR.SCUTTLE }
  }
  const target = dimensionDoorTargetAt(aim)
  return target && { ...target, cursor: ADVENTURE_CURSOR.DIMENSION_DOOR }
}

// A failure message (`isSpent` when the spell points are gone all the same), or the tile the boat
// comes to, with no `boatId` when a new one is made.
export function decideSummonBoat({ state, hero, spell, definitions, map, isFree, random }) {
  if (isAboard(state, hero.id)) {
    return { failure: alreadyInBoatText(hero.name) }
  }
  const tile = freeWaterBeside(heroTile(state, hero.id), { map, isFree })
  if (!tile) {
    return { failure: NO_PLACE_FOR_BOAT_TEXT }
  }
  const level = spellSkillLevel(hero, spell, definitions)
  if (random() * 100 >= spell.summonBoat.chance[level]) {
    return { failure: summonBoatFailedText(hero.name), isSpent: true }
  }
  const boatId = boatIdToSummon(state, hero.id)
  return boatId || spell.summonBoat.createsBoat[level]
    ? { boatId, tile }
    : { failure: NO_BOATS_TEXT }
}
