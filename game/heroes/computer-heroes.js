import { sameTile } from '../../engine/tile-utils.js'
import {
  enemiesOf,
  heroIdAt,
  heroIdsOf,
  heroMovementPoints,
  heroOwner,
  heroTile,
  isAboard,
  isRemoved,
  isTileExplored
} from '../state/queries.js'
import { hasFullBackpack } from './artifacts.js'
import { bestExplorationInNewBoat, bestTripWorthABoat } from './computer-boat-buying.js'
import { bestTripInSummonedBoat } from './computer-boat-summoning.js'
import { emptyBoats, weighCrossings } from './computer-boats.js'
import { computerChoiceAt } from './computer-choices.js'
import { emptyExploredTiles, placesToExplore, revealWorth } from './computer-exploring.js'
import { GRAIL_SPOT, grailSpotFor, isObelisk, isObeliskWorthVisiting } from './computer-grail.js'
import { tripsToday, weighMonoliths } from './computer-monoliths.js'
import { dwellingRecruitCount, stacksLedOutOfTown } from './computer-recruiting.js'
import { canBeat, heroStrength, outmatches, withWalls } from './computer-strength.js'
import { createDangerMap } from './computer-threats.js'
import { bestTripOverWater } from './computer-water-walk.js'
import {
  byScore,
  isSafeAt,
  reachableByCost,
  reachesToday,
  scoreFor,
  strengthInTown,
  weighTargets
} from './computer-weighing.js'
import {
  canSettleGrailIn,
  createTargetWorth,
  heroRisk,
  teachesWorthlessSkill
} from './computer-worth.js'
import {
  MOVEMENT_INTERACTION_KIND_ARTIFACT_PICK_UP,
  MOVEMENT_INTERACTION_KIND_BONUS_OBJECT_VISIT,
  MOVEMENT_INTERACTION_KIND_DWELLING_VISIT,
  MOVEMENT_INTERACTION_KIND_GARRISON_ATTACK,
  MOVEMENT_INTERACTION_KIND_HERO_MEET,
  MOVEMENT_INTERACTION_KIND_LIGHTHOUSE_VISIT,
  MOVEMENT_INTERACTION_KIND_MINE_ENTER,
  MOVEMENT_INTERACTION_KIND_MONSTER_COMBAT,
  MOVEMENT_INTERACTION_KIND_RESOURCE_COLLECT,
  MOVEMENT_INTERACTION_KIND_RESOURCE_GENERATOR_VISIT,
  MOVEMENT_INTERACTION_KIND_SHIPYARD_VISIT,
  MOVEMENT_INTERACTION_KIND_TOWN_VISIT,
  MOVEMENT_INTERACTION_KIND_TREASURE_CHEST_OPEN
} from './interaction-kinds.js'
import { getArmyStrength } from './monster-stacks.js'
import { currentBoatTileOf } from './shipyard.js'
import { heroById } from './state/hero-details.js'
import {
  dwellingGuardsAgainst,
  dwellingOwner,
  garrisonCreatures,
  isGarrisonDefendedAgainst,
  isMineDefendedAgainst,
  lighthouseOwner,
  mineGarrison,
  mineOwner,
  monsterCount,
  objectGuards,
  shipyardOwner
} from './state/map-objects.js'
import { townGarrison, townIdAt, townOwner, townType } from './state/towns.js'
import { townBuildingsCatalogue } from './town-buildings.js'
import { joinGarrison } from './town-garrison.js'
import { isBank } from './visitable-objects/banks.js'
import { visitableDefinition } from './visitable-objects/definitions.js'
import { visitOffer } from './visitable-objects/visits.js'

export const COMPUTER_HERO_TARGET_KINDS = Object.freeze([
  MOVEMENT_INTERACTION_KIND_RESOURCE_COLLECT,
  MOVEMENT_INTERACTION_KIND_MINE_ENTER,
  MOVEMENT_INTERACTION_KIND_DWELLING_VISIT,
  MOVEMENT_INTERACTION_KIND_MONSTER_COMBAT,
  MOVEMENT_INTERACTION_KIND_GARRISON_ATTACK,
  MOVEMENT_INTERACTION_KIND_TOWN_VISIT,
  MOVEMENT_INTERACTION_KIND_ARTIFACT_PICK_UP,
  MOVEMENT_INTERACTION_KIND_TREASURE_CHEST_OPEN,
  MOVEMENT_INTERACTION_KIND_RESOURCE_GENERATOR_VISIT,
  MOVEMENT_INTERACTION_KIND_BONUS_OBJECT_VISIT,
  MOVEMENT_INTERACTION_KIND_SHIPYARD_VISIT,
  MOVEMENT_INTERACTION_KIND_LIGHTHOUSE_VISIT
])

function canBeatGuards(state, target, { player, heroId, definitions }) {
  const guards = dwellingGuardsAgainst(state, target.id, player)
  const creature = definitions?.dwellings?.[target.type]?.creature
  return (
    guards === 0 ||
    canBeat({
      hero: heroById(state, heroId),
      enemyArmy: [{ creature, count: guards }],
      definitions
    })
  )
}

// A hero standing in the town defends it with the garrison's stacks beside its own.
function townDefenders(state, target) {
  const garrison = townGarrison(state, target.id)
  const defenderId = heroIdAt(state, target.tile)
  return defenderId === null
    ? garrison
    : joinGarrison(heroById(state, defenderId).army, garrison).army
}

function canTakeTown(state, target, { heroId, definitions }) {
  const defenders = townDefenders(state, target).filter(Boolean)
  return (
    defenders.length === 0 ||
    outmatches(
      heroStrength(heroById(state, heroId), definitions),
      withWalls(state, target.id, getArmyStrength(defenders, definitions))
    )
  )
}

function leadsOutOf(state, target, { heroId, definitions, treasury }) {
  const { buildings } = townBuildingsCatalogue(definitions, townType(state, target.id))
  return (
    stacksLedOutOfTown({
      state,
      townId: target.id,
      heroId,
      buildings,
      monsters: definitions?.monsters,
      treasury
    }).length > 0
  )
}

// Its owner's town, with no hero in it, the hero goes back to for what it would lead out, or to
// make it the Grail's home.
function isOwnTownWorthGoingTo(state, target, context) {
  return (
    heroIdAt(state, target.tile) === null &&
    (canSettleGrailIn(state, target.id, heroById(state, context.heroId)) ||
      leadsOutOf(state, target, context))
  )
}

function isTownWorthGoingTo(state, target, context) {
  return townOwner(state, target.id) === context.player
    ? isOwnTownWorthGoingTo(state, target, context)
    : canTakeTown(state, target, context)
}

function canBeatObjectGuards(state, target, { heroId, definitions }) {
  const guards = objectGuards(state, target.id)
  return (
    guards.length === 0 ||
    canBeat({ hero: heroById(state, heroId), enemyArmy: guards, definitions })
  )
}

function canTakeMine(state, target, context) {
  const { player, heroId, definitions } = context
  return (
    mineOwner(state, target.id) !== player &&
    canBeatObjectGuards(state, target, context) &&
    (!isMineDefendedAgainst(state, target.id, player) ||
      canBeat({
        hero: heroById(state, heroId),
        enemyArmy: mineGarrison(state, target.id),
        definitions
      }))
  )
}

function canTakeGarrison(state, target, { player, heroId, definitions }) {
  return (
    isGarrisonDefendedAgainst(state, target.id, player) &&
    canBeat({
      hero: heroById(state, heroId),
      enemyArmy: garrisonCreatures(state, target.id),
      definitions,
      magicBlocked: Boolean(definitions?.garrisons?.[target.type]?.blocksMagic)
    })
  )
}

function canTakeArtifact(state, target, context) {
  return (
    !isRemoved(state, target.id) &&
    !hasFullBackpack(heroById(state, context.heroId).artifacts) &&
    canBeatObjectGuards(state, target, context)
  )
}

// An object is worth a visit when it would give the hero something it would take, as far as its
// owner knows what the object gives.
function gainsFromVisit(state, target, { player, heroId, definitions, treasury }) {
  if (isObelisk(target)) {
    return isObeliskWorthVisiting(state, target, player)
  }
  const entity = { id: target.id, kind: target.entityKind, type: target.type }
  if (isBank(visitableDefinition(definitions, entity))) {
    return false
  }
  const hero = heroById(state, heroId)
  const offer = visitOffer({ state, definitions, entity, heroId, treasury, seenBy: player })
  return (
    offer !== null &&
    !offer.rewards.some(({ type }) => type === 'drownsCreatures') &&
    !teachesWorthlessSkill(offer.rewards, { hero, definitions }) &&
    (offer.choices === null ||
      computerChoiceAt({ hero, choices: offer.choices, definitions }) !== null)
  )
}

function isShipyardWorthFlagging(state, target, { player, map, objectAt }) {
  const builder = { kind: target.entityKind, tile: target.tile }
  return (
    shipyardOwner(state, target.id) !== player &&
    currentBoatTileOf(builder, { state, map, objectAt }) !== null
  )
}

const isWorthGoingTo = {
  [MOVEMENT_INTERACTION_KIND_RESOURCE_COLLECT]: (state, target) => !isRemoved(state, target.id),
  [MOVEMENT_INTERACTION_KIND_MINE_ENTER]: canTakeMine,
  [MOVEMENT_INTERACTION_KIND_DWELLING_VISIT]: (
    state,
    target,
    { player, heroId, definitions, treasury }
  ) =>
    dwellingOwner(state, target.id) === player
      ? dwellingRecruitCount({ state, dwellingId: target.id, heroId, definitions, treasury }) > 0
      : canBeatGuards(state, target, { player, heroId, definitions }),
  [MOVEMENT_INTERACTION_KIND_MONSTER_COMBAT]: (state, target, { heroId, definitions }) =>
    !isRemoved(state, target.id) &&
    canBeat({
      hero: heroById(state, heroId),
      enemyArmy: [{ creature: target.type, count: monsterCount(state, target.id) ?? target.count }],
      definitions
    }),
  [MOVEMENT_INTERACTION_KIND_GARRISON_ATTACK]: canTakeGarrison,
  [MOVEMENT_INTERACTION_KIND_TOWN_VISIT]: isTownWorthGoingTo,
  [MOVEMENT_INTERACTION_KIND_ARTIFACT_PICK_UP]: canTakeArtifact,
  [MOVEMENT_INTERACTION_KIND_TREASURE_CHEST_OPEN]: (state, target) => !isRemoved(state, target.id),
  [MOVEMENT_INTERACTION_KIND_RESOURCE_GENERATOR_VISIT]: gainsFromVisit,
  [MOVEMENT_INTERACTION_KIND_BONUS_OBJECT_VISIT]: gainsFromVisit,
  [MOVEMENT_INTERACTION_KIND_SHIPYARD_VISIT]: isShipyardWorthFlagging,
  [MOVEMENT_INTERACTION_KIND_LIGHTHOUSE_VISIT]: (state, target, { player }) =>
    lighthouseOwner(state, target.id) !== player
}

// A hero standing in a town is attacked with the town.
function enemyHeroTargets({ state, player, heroId, definitions }) {
  const hero = heroById(state, heroId)
  return enemiesOf(state, player)
    .flatMap((enemy) => heroIdsOf(state, enemy))
    .map((enemyHeroId) => ({ id: enemyHeroId, tile: heroTile(state, enemyHeroId) }))
    .filter(
      ({ id, tile }) =>
        isTileExplored(state, player, tile) &&
        townIdAt(state, tile) === null &&
        canBeat({ hero, enemyArmy: heroById(state, id).army, definitions })
    )
    .map((target) => ({ ...target, kind: MOVEMENT_INTERACTION_KIND_HERO_MEET }))
}

function ownTownsOf(state, targets, player) {
  return targets.filter(
    (target) =>
      target.kind === MOVEMENT_INTERACTION_KIND_TOWN_VISIT && townOwner(state, target.id) === player
  )
}

function garrisonStrength({ state, definitions }, town) {
  return withWalls(state, town.id, getArmyStrength(townGarrison(state, town.id), definitions))
}

function movesTo(nearest) {
  return { targetTile: nearest.tile, path: nearest.path }
}

function reachedToday(targets, routes) {
  return reachableByCost(targets, routes).filter(({ path }) => reachesToday(routes, path))
}

function nearestOnFootOrThrough(decision, nearestOnFoot, costFrom) {
  const [trip] = tripsToday(decision, {
    costFrom,
    costToBeat: nearestOnFoot?.cost ?? Number.POSITIVE_INFINITY
  })
  return trip ?? nearestOnFoot
}

function nearestTownToday(decision, towns) {
  const [onFoot] = reachedToday(towns, decision.routes)
  return towns.reduce(
    (nearest, town) =>
      nearestOnFootOrThrough(
        decision,
        nearest,
        (_, routes) => reachedToday([town], routes)[0]?.cost ?? null
      ),
    onFoot
  )
}

// Its own town an enemy hero could take next turn, and that the hero would hold, it goes back to
// today, or stays in.
function defendTown(decision) {
  const { state, heroId, ownTowns, dangerAt } = decision
  const free = ownTowns.filter((town) => [null, heroId].includes(heroIdAt(state, town.tile)))
  const danger = dangerAt(free.map(({ tile }) => tile))
  const threatened = free.filter(
    (town, index) =>
      danger[index] > 0 &&
      !outmatches(garrisonStrength(decision, town), danger[index]) &&
      outmatches(strengthInTown(decision, town), danger[index])
  )
  if (threatened.some((town) => sameTile(town.tile, decision.tile))) {
    return { stays: true }
  }
  const nearest = nearestTownToday(decision, threatened)
  return nearest ? movesTo(nearest) : null
}

function placesToFleeTo(decision, routes) {
  const { state, map, player, heroId, ownTowns } = decision
  const aboard = isAboard(state, heroId)
  const canStandOn = (tile) => map.isPassable(tile) || (aboard && map.isWater(tile))
  return [
    ...emptyExploredTiles({ state, player, map, isEmpty: routes.isEmpty, canStandOn }),
    ...(aboard ? [] : emptyBoats(decision).map(({ tile }) => tile)),
    ...ownTowns.filter((town) => heroIdAt(state, town.tile) === null).map(({ tile }) => tile)
  ].map((tile) => ({ tile }))
}

function safePlacesToday(decision, routes) {
  const reachable = reachedToday(placesToFleeTo(decision, routes), routes)
  const danger = decision.dangerAt(reachable.map(({ tile }) => tile))
  return reachable.filter(({ tile }, index) => isSafeAt(decision, tile, danger[index]))
}

function nearestSafety(decision) {
  const isSafe = (tile) => isSafeAt(decision, tile, decision.dangerAt([tile])[0])
  return nearestOnFootOrThrough(
    decision,
    safePlacesToday(decision, decision.routes)[0],
    (exit, routes) => (isSafe(exit.tile) ? 0 : (safePlacesToday(decision, routes)[0]?.cost ?? null))
  )
}

function bestDespiteDanger({ maxMovementPoints }, reachable, worthOf) {
  return reachable
    .map((candidate) => ({
      ...candidate,
      score: scoreFor({ worth: worthOf(candidate.target), cost: candidate.cost, maxMovementPoints })
    }))
    .sort(byScore)[0]
}

// A hero already in a stronger enemy hero's reach goes to the best target out of it, else to the
// best as it is.
function goTo(decision, candidates, { worthOf, risk, tripsBeating = () => [] }) {
  const reachable = reachableByCost(candidates, decision.routes)
  const weighed = weighTargets(decision, reachable, { worthOf, risk })
  const scoreToBeat = Math.max(0, ...weighed.map(({ score }) => score))
  const [best] = [...weighed, ...tripsBeating(scoreToBeat)].sort(byScore)
  return (
    best ?? (decision.isThreatened ? bestDespiteDanger(decision, reachable, worthOf) : undefined)
  )
}

// A hero standing on another target is attacked as a hero, not as what it stands on, unless it
// defends a town.
function openTargets(decision, targets) {
  const { state, heroId, player, definitions, routes, grailSpot } = decision
  return [
    ...targets.filter(
      (target) =>
        (target.kind === MOVEMENT_INTERACTION_KIND_TOWN_VISIT ||
          [null, heroId].includes(heroIdAt(state, target.tile))) &&
        isWorthGoingTo[target.kind](state, target, decision)
    ),
    ...enemyHeroTargets({ state, player, heroId, definitions }),
    ...(grailSpot && routes.isEmpty(grailSpot) ? [{ kind: GRAIL_SPOT, tile: grailSpot }] : [])
  ]
}

function bestPlaceToExplore(decision) {
  const places = placesToExplore(decision)
  const weighing = { openTargets: places, worthOf: revealWorth }
  return (
    goTo(decision, places, {
      worthOf: revealWorth,
      tripsBeating: (scoreToBeat) => weighCrossings(decision, { ...weighing, scoreToBeat })
    }) ??
    bestTripOverWater(decision, weighing) ??
    bestTripInSummonedBoat(decision, weighing) ??
    bestExplorationInNewBoat(decision, weighing)
  )
}

function bestTarget(decision, targets) {
  const { hero, definitions } = decision
  const open = openTargets(decision, targets)
  const weighing = {
    openTargets: open,
    worthOf: createTargetWorth(decision).worthOf,
    risk: heroRisk(hero, definitions)
  }
  const tripsBeating = (scoreToBeat) =>
    [weighMonoliths, weighCrossings].flatMap((weigh) =>
      weigh(decision, { ...weighing, scoreToBeat })
    )
  return (
    goTo(decision, open, { ...weighing, tripsBeating }) ??
    bestTripOverWater(decision, weighing) ??
    bestTripInSummonedBoat(decision, weighing) ??
    bestTripWorthABoat(decision, weighing) ??
    bestPlaceToExplore(decision)
  )
}

// Digging takes a whole day's movement points, so a hero who got there today waits.
function digOrWait({ state, heroId }) {
  const { value, max } = heroMovementPoints(state, heroId)
  return value < max ? null : { digs: true }
}

// `treasury` is what the hero's owner may spend on recruits, objects' prices and a boat;
// `boatsForSale` those its Shipyards can build now, each with the Shipyard's or town's id.
export function decideComputerHeroMove({
  state,
  map,
  heroId,
  targets,
  monoliths,
  objectAt,
  routesOf,
  definitions,
  treasury,
  boatsForSale
}) {
  const player = heroOwner(state, heroId)
  const hero = heroById(state, heroId)
  const tile = heroTile(state, heroId)
  const decision = {
    state,
    map,
    heroId,
    player,
    tile,
    hero,
    definitions,
    treasury,
    boatsForSale,
    objectAt,
    monoliths,
    grailSpot: grailSpotFor({ state, player, hero, map, objectAt }),
    routesOf,
    routes: routesOf(heroId),
    maxMovementPoints: heroMovementPoints(state, heroId)?.max || 1,
    ownTowns: ownTownsOf(state, targets, player),
    dangerAt: createDangerMap({ state, player, map, heroId, routesOf, definitions, monoliths })
  }

  const defence = defendTown(decision)
  if (defence) {
    return defence.stays ? null : defence
  }

  decision.isThreatened = !isSafeAt(decision, tile, decision.dangerAt([tile])[0])
  const safety = decision.isThreatened ? nearestSafety(decision) : undefined
  if (!safety && decision.grailSpot && sameTile(tile, decision.grailSpot)) {
    return digOrWait(decision)
  }
  const nearest = safety ?? bestTarget(decision, targets)
  if (nearest?.toMove) {
    return nearest.toMove()
  }
  if (!nearest || decision.routes.chargeStepsToday(nearest.path).length === 0) {
    return null
  }
  return movesTo(nearest)
}
