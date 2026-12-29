import { DEFAULT_PLAYER } from '../../state/core-slices.js'
import { viewingPlayer } from '../../state/queries.js'
import { calendarDateOfTurn } from '../calendar.js'
import { describeCreatureGrowth } from '../creature-growth.js'
import { isDwelling, isTown } from '../entity-kinds.js'
import { flaggedDwellingCountsByCreature } from '../map-dwellings.js'
import { monthOfTurn, SPECIAL_WEEK_GROWTH, specialWeekCreature } from '../special-weeks.js'
import { startingBuildingsOf, townBuildingsCatalogue } from '../town-buildings.js'
import { hasCreatures } from '../town-garrison.js'
import { dailyIncomeOfTown, weeklyInterestOfTown } from '../town-income.js'

function withoutTown(townIds, townId) {
  return townIds?.includes(townId) ? townIds.filter((id) => id !== townId) : townIds
}

function updateTown(towns, townId, update) {
  const town = towns.byId[townId]
  return town
    ? { ...towns, byId: { ...towns.byId, [townId]: { ...town, ...update(town) } } }
    : towns
}

function catalogueOf(town, definitions) {
  return townBuildingsCatalogue(definitions, town.type)
}

function weeklyGrowthOf(town, definitions, mapDwellings) {
  return describeCreatureGrowth({
    buildings: catalogueOf(town, definitions).buildings,
    built: new Set(town.built),
    monsters: definitions?.monsters,
    flaggedDwellings: flaggedDwellingCountsByCreature(mapDwellings, town.owner, definitions)
  })
}

// A creature's week adds to its dwelling only while the dwelling makes that very creature.
function withSpecialWeek(tiers, weekCreature) {
  return tiers.map((tier) =>
    tier ? tier.growth + (tier.creature === weekCreature ? SPECIAL_WEEK_GROWTH : 0) : 0
  )
}

// Every town's dwellings, neutral towns' too, add a week of creatures at the start of each week,
// on top of those left unbought.
function growCreatures(town, definitions, mapDwellings, weekCreature = null) {
  const growth = withSpecialWeek(weeklyGrowthOf(town, definitions, mapDwellings), weekCreature)
  return { available: growth.map((amount, index) => (town.available[index] ?? 0) + amount) }
}

function isOfMonthCreature(creature, month, monsters) {
  return (
    creature === month.creature ||
    creature === monsters?.[month.creature]?.upgradesTo ||
    monsters?.[creature]?.upgradesTo === month.creature
  )
}

// The Plague halves what was left and adds no growth; a creature's month doubles its dwellings
// once the week's growth is in, whether or not they are upgraded.
function growCreaturesInMonth(town, definitions, mapDwellings, month) {
  if (month?.kind === 'plague') {
    return { available: town.available.map((count) => Math.floor((count ?? 0) / 2)) }
  }
  const grown = growCreatures(town, definitions, mapDwellings)
  if (month?.kind !== 'creature-month') {
    return grown
  }
  const tiers = weeklyGrowthOf(town, definitions, mapDwellings)
  return {
    available: grown.available.map((count, index) =>
      isOfMonthCreature(tiers[index]?.creature, month, definitions?.monsters) ? count * 2 : count
    )
  }
}

function growCreaturesInWeek(town, definitions, mapDwellings, previousState, turnNumber) {
  const month = monthOfTurn(previousState.weekName, turnNumber)
  if (calendarDateOfTurn(turnNumber).week === 1) {
    return growCreaturesInMonth(town, definitions, mapDwellings, month)
  }
  const weekCreature = specialWeekCreature(previousState.weekName, turnNumber)
  return growCreatures(town, definitions, mapDwellings, weekCreature)
}

// Days without a town, per player: 0 when they lose their last one, then one more at the end of
// each of their turns without one; none while they own a town.
function countDaysAfterCapture(daysWithoutTown, previousOwner, owner, idsByOwner) {
  const { [owner]: _cleared, ...days } = daysWithoutTown
  return previousOwner && idsByOwner[previousOwner].length === 0
    ? { ...days, [previousOwner]: 0 }
    : days
}

function captureTown(towns, { entityId, owner = DEFAULT_PLAYER }) {
  const town = towns.byId[entityId]
  if (!town || town.owner === owner) {
    return towns
  }

  const idsByOwner = Object.fromEntries(
    Object.entries(towns.idsByOwner).map(([player, townIds]) => [
      player,
      withoutTown(townIds, entityId)
    ])
  )

  return {
    ...towns,
    byId: { ...towns.byId, [entityId]: { ...town, owner, portal: null } },
    idsByOwner: { ...idsByOwner, [owner]: [...(idsByOwner[owner] ?? []), entityId] },
    daysWithoutTown: countDaysAfterCapture(towns.daysWithoutTown, town.owner, owner, idsByOwner)
  }
}

function countDayWithoutTown(towns, { player }) {
  if ((towns.idsByOwner[player] ?? []).length > 0) {
    return towns
  }
  const days = towns.daysWithoutTown[player] ?? 0
  return { ...towns, daysWithoutTown: { ...towns.daysWithoutTown, [player]: days + 1 } }
}

// A dwelling just built has a week of its creature's own growth (no Citadel or Castle bonus until
// the next week); its upgrade keeps the creatures already there.
function stockNewDwelling(town, buildingId, definitions) {
  const building = catalogueOf(town, definitions).buildings[buildingId]
  const creature = definitions?.monsters?.[building?.creature]
  if (!creature || building.upgrades) {
    return town.available
  }

  const available = [...town.available]
  available[creature.tier - 1] = creature.growth
  return available
}

function buildBuilding(towns, { entityId, buildingId, byEvent = false }, { definitions }) {
  return updateTown(towns, entityId, (town) => ({
    built: town.built.includes(buildingId) ? town.built : [...town.built, buildingId],
    builtToday: byEvent ? town.builtToday : true,
    available: stockNewDwelling(town, buildingId, definitions)
  }))
}

function addCreaturesForHire(towns, { townId, creatures = [] }, { definitions }) {
  return updateTown(towns, townId, (town) => {
    const available = [...town.available]
    for (const { creature, count } of creatures) {
      const index = definitions.monsters[creature].tier - 1
      available[index] = (available[index] ?? 0) + count
    }
    return { available }
  })
}

function recruitCreatures(towns, { entityId, tier, count, source }) {
  return updateTown(towns, entityId, (town) => {
    if (source === 'portal') {
      return { portal: { ...town.portal, count: Math.max(0, (town.portal?.count ?? 0) - count) } }
    }
    const available = [...town.available]
    available[tier - 1] = Math.max(0, (available[tier - 1] ?? 0) - count)
    return { available }
  })
}

function endTurn(towns, { turnNumber }, { definitions, previousState }) {
  const isNewWeek = calendarDateOfTurn(turnNumber).day === 1
  const mapDwellings = Object.values(previousState.dwellings ?? {})
  const byId = Object.fromEntries(
    Object.entries(towns.byId).map(([townId, town]) => [
      townId,
      {
        ...town,
        builtToday: false,
        ...(isNewWeek
          ? {
              ...growCreaturesInWeek(town, definitions, mapDwellings, previousState, turnNumber),
              producedThisWeek: null,
              portal: null
            }
          : {})
      }
    ])
  )
  return { ...towns, byId }
}

function heroBonusesByBuilding(town, definitions) {
  return Object.fromEntries(
    Object.entries(catalogueOf(town, definitions).buildings)
      .filter(([, building]) => building.heroBonuses)
      .map(([buildingId, { name, heroBonuses }]) => [buildingId, { name, ...heroBonuses }])
  )
}

function initialTown(town, definitions, mapDwellings) {
  const initial = {
    type: town.type,
    heroBonuses: heroBonusesByBuilding(town, definitions),
    tile: town.tile,
    owner: town.owner ?? null,
    built: startingBuildingsOf(town),
    builtToday: false,
    garrison: town.garrison ?? [],
    available: [],
    portal: null
  }
  // The dwellings standing at the start of the game have a week of creatures.
  return { ...initial, ...growCreatures(initial, definitions, mapDwellings) }
}

// A player's towns are in the order the town list shows them: the scenario's own first, then each
// captured town after the last.
export const townsSlice = {
  key: 'towns',
  initial: ({ scenario, definitions }) => {
    const towns = (scenario?.entities ?? []).filter(isTown)
    const mapDwellings = (scenario?.entities ?? []).filter(isDwelling)
    const idsByOwner = {}
    for (const town of towns.filter((town) => town.owner)) {
      idsByOwner[town.owner] = [...(idsByOwner[town.owner] ?? []), town.id]
    }

    return {
      byId: Object.fromEntries(
        towns.map((town) => [town.id, initialTown(town, definitions, mapDwellings)])
      ),
      idsByOwner,
      daysWithoutTown: {}
    }
  },
  on: {
    'fact.town.captured': captureTown,
    'fact.player.turn.ended': countDayWithoutTown,
    'fact.town.building.built': buildBuilding,
    'fact.timedEvent.happened': addCreaturesForHire,
    'fact.town.creatures.recruited': recruitCreatures,
    'fact.town.garrison.changed': (towns, { entityId, garrison }) =>
      updateTown(towns, entityId, () => ({ garrison })),
    'fact.town.resources.produced': (towns, { entityId, resources }) =>
      updateTown(towns, entityId, () => ({ producedThisWeek: resources })),
    'fact.town.portal.summoned': (towns, { entityId, creature, count }) =>
      updateTown(towns, entityId, () => ({ portal: { creature, count } })),
    'fact.turn.ended': endTurn
  }
}

export function townOwner(state, townId) {
  return state.towns.byId[townId]?.owner ?? null
}

export function townTile(state, townId) {
  return state.towns.byId[townId]?.tile ?? null
}

export function townIdsOf(state, player) {
  return state.towns.idsByOwner[player] ?? []
}

export function daysWithoutTownOf(state, player) {
  return state.towns.daysWithoutTown?.[player] ?? null
}

export function viewingPlayersTownIds(state) {
  return townIdsOf(state, viewingPlayer(state))
}

export function isViewingPlayersTown(state, townId) {
  return townOwner(state, townId) === viewingPlayer(state)
}

export function builtIn(state, townId) {
  return new Set(state.towns.byId[townId]?.built ?? [])
}

// The Brotherhood of the Sword stands with the Tavern it upgrades, so it doesn't count again.
export function tavernCountOf(state, player) {
  return townIdsOf(state, player).filter((townId) => builtIn(state, townId).has('TAVERN')).length
}

export function marketplaceCountOf(state, player) {
  return townIdsOf(state, player).filter((townId) => builtIn(state, townId).has('MARKETPLACE'))
    .length
}

export function heroBonusesFromTownsOf(state, player) {
  return townIdsOf(state, player).flatMap((townId) => {
    const { built, heroBonuses } = state.towns.byId[townId]
    return built.filter((id) => heroBonuses[id]).map((id) => heroBonuses[id])
  })
}

export function hasBuiltToday(state, townId) {
  return Boolean(state.towns.byId[townId]?.builtToday)
}

export function townIdAt(state, tile) {
  return (
    Object.keys(state.towns.byId).find((townId) => {
      const townTile = state.towns.byId[townId].tile
      return townTile?.x === tile?.x && townTile?.y === tile?.y
    }) ?? null
  )
}

export function townGarrison(state, townId) {
  return state.towns.byId[townId]?.garrison ?? []
}

// A town of another player, or a neutral one, with creatures in its garrison is fought for.
export function isDefendedAgainst(state, townId, player) {
  return townOwner(state, townId) !== player && hasCreatures(townGarrison(state, townId))
}

export function availableCreatures(state, townId) {
  return state.towns.byId[townId]?.available ?? []
}

export function dailyIncomeOf(townState, definitions) {
  return dailyIncomeOfTown({
    buildings: catalogueOf(townState, definitions).buildings,
    built: new Set(townState.built)
  })
}

export function weeklyInterestOf(townState, definitions, resources) {
  return weeklyInterestOfTown({
    buildings: catalogueOf(townState, definitions).buildings,
    built: townState.built,
    resources
  })
}

export function producedThisWeek(state, townId) {
  return state.towns.byId[townId]?.producedThisWeek ?? null
}

export function summoningPortalOf(state, townId) {
  return state.towns.byId[townId]?.portal ?? null
}

export function townType(state, townId) {
  return state.towns.byId[townId]?.type ?? null
}
