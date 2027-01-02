import { sameTile } from '../../../engine/tile-utils.js'
import { isEntityKind } from '../../domain/entity-queries.js'
import { DEFAULT_PLAYER } from '../../state/core-slices.js'
import { calendarDateOfTurn } from '../calendar.js'
import {
  isDwelling,
  isGarrison,
  isLighthouse,
  isMine,
  isShipyard,
  isTown
} from '../entity-kinds.js'
import {
  flaggedDwellingCountsByCreature,
  guardsOfDwelling,
  weeklyGrowthOfDwelling
} from '../map-dwellings.js'
import { townBuildingsCatalogue } from '../town-buildings.js'
import { hasCreatures } from '../town-garrison.js'
import { townBuildingVisitEntity } from '../town-visit-bonuses.js'
import { scenarioChestContents } from '../treasure-chest.js'
import {
  isVisitableObject,
  rollsPer,
  scenarioValues,
  visitableDefinition
} from '../visitable-objects/definitions.js'

// The state slices of the objects that fly their owner's flag; towns and heroes have their own.
const FLAGGED_OBJECTS_KEYS = Object.freeze([
  'mines',
  'dwellings',
  'garrisons',
  'shipyards',
  'lighthouses'
])

// A player out of the game leaves their mines, dwellings, garrisons, shipyards and lighthouses without a flag.
function unflagObjectsOf(objects, { player }) {
  return Object.fromEntries(
    Object.entries(objects).map(([objectId, object]) => [
      objectId,
      object.owner === player ? { ...object, owner: null } : object
    ])
  )
}

export const minesSlice = {
  key: 'mines',
  initial: ({ scenario }) =>
    Object.fromEntries(
      (scenario?.entities ?? [])
        .filter(isMine)
        .map((mine) => [
          mine.id,
          { type: mine.type, owner: mine.owner ?? null, garrison: mine.garrison ?? [] }
        ])
    ),
  on: {
    'fact.mine.captured': (mines, { entityId, owner = DEFAULT_PLAYER }) =>
      mines[entityId] && mines[entityId].owner !== owner
        ? { ...mines, [entityId]: { ...mines[entityId], owner } }
        : mines,
    'fact.mines.rolled': (mines, { mines: rolled }) => ({
      ...mines,
      ...Object.fromEntries(
        Object.entries(rolled)
          .filter(([mineId]) => mines[mineId])
          .map(([mineId, { income }]) => [mineId, { ...mines[mineId], income }])
      )
    }),
    'fact.mine.garrison.changed': (mines, { entityId, garrison }) =>
      updateObject(mines, entityId, () => ({ garrison })),
    'fact.player.vanquished': unflagObjectsOf
  }
}

export const garrisonsSlice = {
  key: 'garrisons',
  initial: ({ scenario, definitions }) =>
    Object.fromEntries(
      (scenario?.entities ?? [])
        .filter(isGarrison)
        .map(({ id, type, tile, owner, garrison, creaturesStay }) => [
          id,
          {
            type,
            owner: owner ?? null,
            garrison: garrison ?? [],
            creaturesStay: Boolean(creaturesStay),
            tile,
            blocksMagic: Boolean(definitions?.garrisons?.[type]?.blocksMagic)
          }
        ])
    ),
  on: {
    'fact.garrison.captured': (garrisons, { entityId, owner }) =>
      updateObject(garrisons, entityId, () => ({ owner })),
    'fact.garrison.creatures.changed': (garrisons, { entityId, garrison }) =>
      updateObject(garrisons, entityId, () => ({ garrison })),
    'fact.player.vanquished': unflagObjectsOf
  }
}

function ownedObjectsSlice({ key, isOfKind, flaggedFact, detailsOf = () => ({}) }) {
  return {
    key,
    initial: ({ scenario, definitions }) =>
      Object.fromEntries(
        (scenario?.entities ?? [])
          .filter(isOfKind)
          .map((entity) => [
            entity.id,
            { owner: entity.owner ?? null, ...detailsOf(entity, definitions) }
          ])
      ),
    on: {
      [flaggedFact]: (objects, { entityId, owner }) =>
        updateObject(objects, entityId, () => ({ owner })),
      'fact.player.vanquished': unflagObjectsOf
    }
  }
}

// The Shipyards standing on the map; a town's is one of its buildings.
export const shipyardsSlice = ownedObjectsSlice({
  key: 'shipyards',
  isOfKind: isShipyard,
  flaggedFact: 'fact.shipyard.flagged'
})

export const lighthousesSlice = ownedObjectsSlice({
  key: 'lighthouses',
  isOfKind: isLighthouse,
  flaggedFact: 'fact.lighthouse.flagged',
  detailsOf: ({ type }, definitions) => {
    const { name, heroBonuses } = definitions.lighthouses[type]
    return { heroBonuses: { name, ...heroBonuses } }
  }
})

function updateDwelling(dwellings, dwellingId, update) {
  const dwelling = dwellings[dwellingId]
  return dwelling ? { ...dwellings, [dwellingId]: { ...dwelling, ...update(dwelling) } } : dwellings
}

function renewWeeklyGrowth(dwellings, { turnNumber }, { definitions }) {
  if (calendarDateOfTurn(turnNumber).day !== 1) {
    return dwellings
  }

  return Object.fromEntries(
    Object.entries(dwellings).map(([dwellingId, dwelling]) => [
      dwellingId,
      {
        ...dwelling,
        available: weeklyGrowthOfDwelling(dwelling.type, definitions),
        guards: guardsOfDwelling(dwelling.type, definitions)
      }
    ])
  )
}

export const dwellingsSlice = {
  key: 'dwellings',
  initial: ({ scenario, definitions }) =>
    Object.fromEntries(
      (scenario?.entities ?? []).filter(isDwelling).map((dwelling) => [
        dwelling.id,
        {
          type: dwelling.type,
          owner: dwelling.owner ?? null,
          available: weeklyGrowthOfDwelling(dwelling.type, definitions),
          guards: guardsOfDwelling(dwelling.type, definitions)
        }
      ])
    ),
  on: {
    'fact.dwelling.flagged': (dwellings, { entityId, owner = DEFAULT_PLAYER }) =>
      dwellings[entityId]?.owner === owner
        ? dwellings
        : updateDwelling(dwellings, entityId, () => ({ owner })),
    'fact.dwelling.creatures.recruited': (dwellings, { entityId, count }) =>
      updateDwelling(dwellings, entityId, (dwelling) => ({
        available: Math.max(0, dwelling.available - count)
      })),
    'fact.dwelling.guards.changed': (dwellings, { entityId, count }) =>
      updateDwelling(dwellings, entityId, () => ({ guards: count })),
    'fact.turn.ended': renewWeeklyGrowth,
    'fact.player.vanquished': unflagObjectsOf
  }
}

function forgetWeeklyVisits(objects, { turnNumber }, { definitions }) {
  if (calendarDateOfTurn(turnNumber).day !== 1) {
    return objects
  }

  return Object.fromEntries(
    Object.entries(objects).map(([entityId, object]) => {
      const weekly = rollsPer(visitableDefinition(definitions, object), 'week').map(
        ([name]) => name
      )
      const values = Object.fromEntries(
        Object.entries(object.values).filter(([name]) => !weekly.includes(name))
      )
      return [entityId, { ...object, values, entrancesUsedThisWeek: [] }]
    })
  )
}

function updateObject(objects, entityId, update) {
  const object = objects[entityId]
  return object ? { ...objects, [entityId]: { ...object, ...update(object) } } : objects
}

const withRolled = ({ values }, rolled) => ({ ...rolled, ...values })

function freshVisits(entity, values = {}) {
  return { ...entity, values, visitedBy: [], entrancesUsedThisWeek: [] }
}

function visitedTownBuildings(scenario, definitions) {
  const towns = (scenario?.entities ?? []).filter(isTown)
  return towns.flatMap((town) =>
    Object.keys(townBuildingsCatalogue(definitions, town.type).buildings)
      .map((buildingId) =>
        townBuildingVisitEntity(definitions, {
          townId: town.id,
          townType: town.type,
          buildingId
        })
      )
      .filter(Boolean)
  )
}

// Each bonus object, resource generator and town building a hero can visit: the values it rolled
// (a Tree of Knowledge's price, a Witch Hut's skill, this week's luck of a Fountain of Fortune),
// the players whose heroes have been inside and whether any hero has this week.
// A hero takes an object picked up, or one that stays on the map, from the tile next to it.
function standingBeside({ pickedUp, standsBeside, visitedFromShore }) {
  if (pickedUp) {
    return { pickedUp: true, standsBeside: true }
  }
  if (!standsBeside) {
    return {}
  }
  return visitedFromShore ? { standsBeside: true, visitedFromShore: true } : { standsBeside: true }
}

function sheltering({ sanctuary }) {
  return sanctuary ? { sanctuary: true } : {}
}

export const visitableObjectsSlice = {
  key: 'visitableObjects',
  initial: ({ scenario, definitions }) =>
    Object.fromEntries([
      ...(scenario?.entities ?? []).filter(isVisitableObject).map((entity) => [
        entity.id,
        freshVisits(
          {
            kind: entity.kind,
            type: entity.type,
            ...standingBeside(visitableDefinition(definitions, entity)),
            ...sheltering(visitableDefinition(definitions, entity))
          },
          scenarioValues(definitions, entity)
        )
      ]),
      ...visitedTownBuildings(scenario, definitions).map(({ id, ...entity }) => [
        id,
        freshVisits(entity)
      ])
    ]),
  on: {
    'fact.mapObject.values.rolled': (objects, { values }) =>
      Object.entries(values).reduce(
        (updated, [entityId, rolled]) =>
          updateObject(updated, entityId, (object) => ({ values: withRolled(object, rolled) })),
        objects
      ),
    'fact.mapObject.visited': (
      objects,
      { entityId, player = DEFAULT_PLAYER, turnedAway, entrance, rolledValues }
    ) =>
      updateObject(objects, entityId, ({ visitedBy, entrancesUsedThisWeek, values }) => ({
        values: withRolled({ values }, rolledValues),
        visitedBy: visitedBy.includes(player) ? visitedBy : [...visitedBy, player],
        entrancesUsedThisWeek: turnedAway
          ? entrancesUsedThisWeek
          : [...entrancesUsedThisWeek, entranceKey(entrance)]
      })),
    'fact.quest.completed': (objects, { entityId }) =>
      updateObject(objects, entityId, () => ({ questCompleted: true })),
    'fact.map.revealed': (objects, { entityId, player }) =>
      updateObject(objects, entityId, ({ mapSoldTo = [] }) => ({
        mapSoldTo: [...mapSoldTo, player]
      })),
    'fact.turn.ended': forgetWeeklyVisits
  }
}

const MONSTER_GROWTH_CAP = 4000
// A group keeps the fraction it grows by in its power: a thousand per creature.
const POWER_PER_CREATURE = 1000

const monsterGroup = (count, grows) => ({ count, power: count * POWER_PER_CREATURE, grows })

function grownMonsterGroup(group) {
  if (!group.grows || group.count >= MONSTER_GROWTH_CAP) {
    return group
  }
  const power = Math.floor((group.power * 110) / 100)
  return {
    ...group,
    power,
    count: Math.min(Math.floor(power / POWER_PER_CREATURE), MONSTER_GROWTH_CAP)
  }
}

function growMonsters(groups, { turnNumber }) {
  if (calendarDateOfTurn(turnNumber).day !== 1) {
    return groups
  }
  return Object.fromEntries(
    Object.entries(groups).map(([entityId, group]) => [entityId, grownMonsterGroup(group)])
  )
}

// The groups a creature's month brings don't grow on the day they appear.
function startNewDay(groups, { turnNumber, entities = [] }) {
  return {
    ...growMonsters(groups, { turnNumber }),
    ...Object.fromEntries(entities.map(({ id, count }) => [id, monsterGroup(count, true)]))
  }
}

export const monsterCountsSlice = {
  key: 'monsterCounts',
  initial: ({ scenario }) =>
    Object.fromEntries(
      (scenario?.entities ?? [])
        .filter((entity) => isEntityKind(entity, 'MONSTER'))
        .map((monster) => [monster.id, monsterGroup(monster.count, monster.grows !== false)])
    ),
  on: {
    'fact.monster.count.changed': (groups, { entityId, count }) => ({
      ...groups,
      [entityId]: monsterGroup(count, groups[entityId]?.grows ?? true)
    }),
    'fact.turn.ended': startNewDay
  }
}

export const monsterMoodsSlice = {
  key: 'monsterMoods',
  initial: () => ({}),
  on: {
    'fact.monster.mood.rolled': (moods, { entityId, mood }) => ({ ...moods, [entityId]: mood })
  }
}

export function monsterMood(state, entityId) {
  return state.monsterMoods?.[entityId] ?? null
}

const GUARDED_KINDS = ['ARTIFACT', 'BONUS_OBJECT', 'EVENT']

const guardsChanged = (guards, { entityId, stacks }) => ({ ...guards, [entityId]: stacks })

// The stacks guarding each artifact, box or event the scenario guards and each Abandoned Mine,
// fewer after a battle the guards won.
export const objectGuardsSlice = {
  key: 'objectGuards',
  initial: ({ scenario }) =>
    Object.fromEntries(
      (scenario?.entities ?? [])
        .filter(
          (entity) =>
            GUARDED_KINDS.some((kind) => isEntityKind(entity, kind)) && entity.guards?.length > 0
        )
        .map((entity) => [entity.id, entity.guards])
    ),
  on: {
    'fact.artifact.guards.changed': guardsChanged,
    'fact.box.guards.changed': guardsChanged,
    'fact.mine.guards.changed': guardsChanged,
    'fact.mines.rolled': (guards, { mines }) => ({
      ...guards,
      ...Object.fromEntries(Object.entries(mines).map(([mineId, mine]) => [mineId, mine.guards]))
    })
  }
}

export function objectGuards(state, entityId) {
  return state.objectGuards?.[entityId] ?? []
}

// Null until the object's guards have fought, for an object whose guards the game sets.
export function foughtObjectGuards(state, entityId) {
  return state.objectGuards?.[entityId] ?? null
}

export function mineOwner(state, mineId) {
  return state.mines[mineId]?.owner ?? null
}

export function mineGarrison(state, mineId) {
  return state.mines[mineId]?.garrison ?? []
}

export function isMineDefendedAgainst(state, mineId, player) {
  return mineOwner(state, mineId) !== player && hasCreatures(mineGarrison(state, mineId))
}

export function drawnMineIncome(state, mineId) {
  return state.mines[mineId]?.income ?? null
}

export function dwellingOwner(state, dwellingId) {
  return state.dwellings[dwellingId]?.owner ?? null
}

export function dwellingAvailable(state, dwellingId) {
  return state.dwellings[dwellingId]?.available ?? 0
}

// The guards never fight the player who owns the dwelling.
export function dwellingGuardsAgainst(state, dwellingId, player) {
  const dwelling = state.dwellings[dwellingId]
  return dwelling && dwelling.owner !== player ? (dwelling.guards ?? 0) : 0
}

export function flaggedDwellingsOf(state, player, definitions) {
  return flaggedDwellingCountsByCreature(Object.values(state.dwellings), player, definitions)
}

export function flaggedObjectOwner(state, entityId) {
  return FLAGGED_OBJECTS_KEYS.map((key) => state[key][entityId]?.owner).find(Boolean) ?? null
}

export function flaggedObjectIdsOf(state, player) {
  return FLAGGED_OBJECTS_KEYS.flatMap((key) =>
    Object.keys(state[key]).filter((entityId) => state[key][entityId].owner === player)
  )
}

export function mineIdsOf(state, player) {
  return Object.keys(state.mines).filter((mineId) => state.mines[mineId].owner === player)
}

export function garrisonCreatures(state, garrisonId) {
  return state.garrisons[garrisonId]?.garrison ?? []
}

export function garrisonOwner(state, garrisonId) {
  return state.garrisons[garrisonId]?.owner ?? null
}

export function stationedArmy(state, entityId) {
  const mine = state.mines[entityId]
  if (mine) {
    return { kind: 'MINE', army: mine.garrison, owner: mine.owner, creaturesStay: false }
  }
  const garrison = state.garrisons[entityId]
  return garrison
    ? {
        kind: 'GARRISON',
        army: garrison.garrison,
        owner: garrison.owner,
        creaturesStay: garrison.creaturesStay
      }
    : null
}

export function isMagicBlockedAt(state, tile) {
  return Object.values(state.garrisons).some(
    (garrison) => garrison.blocksMagic && sameTile(garrison.tile, tile)
  )
}

export function isGarrisonDefendedAgainst(state, garrisonId, player) {
  return (
    state.garrisons[garrisonId]?.owner !== player &&
    hasCreatures(garrisonCreatures(state, garrisonId))
  )
}

export function shipyardOwner(state, shipyardId) {
  return state.shipyards[shipyardId]?.owner ?? null
}

export function lighthouseOwner(state, lighthouseId) {
  return state.lighthouses[lighthouseId]?.owner ?? null
}

export function heroBonusesFromLighthousesOf(state, player) {
  return Object.values(state.lighthouses)
    .filter(({ owner }) => owner === player)
    .map(({ heroBonuses }) => heroBonuses)
}

export function visitableValues(state, entityId) {
  return state.visitableObjects?.[entityId]?.values ?? {}
}

// An object with several entrances (the Magic Spring's two drinking points) is used up for the
// week at each one on its own.
const entranceKey = (entrance) => (entrance ? `${entrance.x},${entrance.y}` : 'main')

export function wasVisitedThisWeek(state, entityId, entrance) {
  const used = state.visitableObjects?.[entityId]?.entrancesUsedThisWeek ?? []
  return used.includes(entranceKey(entrance))
}

export function hasAnyoneBeenInside(state, entityId) {
  return (state.visitableObjects?.[entityId]?.visitedBy.length ?? 0) > 0
}

export function isStoodBeside(state, entityId) {
  return state.visitableObjects?.[entityId]?.standsBeside === true
}

export function isOpenToShore(state, entityId) {
  return state.visitableObjects?.[entityId]?.visitedFromShore === true
}

export function isSanctuary(state, entityId) {
  return state.visitableObjects?.[entityId]?.sanctuary === true
}

export function isPickedUp(state, entityId) {
  return state.visitableObjects?.[entityId]?.pickedUp === true
}

export function hasBeenInside(state, entityId, player) {
  return state.visitableObjects?.[entityId]?.visitedBy.includes(player) ?? false
}

export function hasBoughtMapFromKind(state, type, player) {
  return Object.values(state.visitableObjects ?? {}).some(
    (object) => object.type === type && object.mapSoldTo?.includes(player)
  )
}

const obelisksOf = (state) =>
  Object.values(state.visitableObjects ?? {}).filter(({ type }) => type === 'OBELISK')

export function obeliskCount(state) {
  return obelisksOf(state).length
}

export function obelisksVisitedBy(state, player) {
  return obelisksOf(state).filter(({ visitedBy }) => visitedBy.includes(player)).length
}

export function isQuestCompleted(state, entityId) {
  return state.visitableObjects?.[entityId]?.questCompleted ?? false
}

export function monsterCount(state, entityId) {
  return state.monsterCounts[entityId]?.count ?? null
}

// What each treasure chest holds: its tier, or for an artifact chest the artifact and the tier
// it gives instead to a hero with a full backpack.
export const treasureChestsSlice = {
  key: 'treasureChests',
  initial: ({ scenario }) =>
    Object.fromEntries(
      (scenario?.entities ?? [])
        .filter((entity) => isEntityKind(entity, 'TREASURE_CHEST'))
        .map((chest) => [chest.id, scenarioChestContents(chest)])
    ),
  on: {
    'fact.treasureChests.rolled': (chests, { contents }) => ({ ...chests, ...contents })
  }
}

export function treasureChestContents(state, chestId) {
  return state.treasureChests?.[chestId] ?? null
}
