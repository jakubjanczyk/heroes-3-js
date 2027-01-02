import { sameTile } from '../../engine/tile-utils.js'
import { isBoat, isHero } from '../domain/entity-queries.js'
import {
  normalizeMovementPoints,
  toMovementPointsOrNull
} from '../domain/value-objects/movement-points.js'
import { boatIdOf, heroIdsOf, playerColors } from './queries.js'

// The only player so far. Facts saved before they named a hero's or a town's owner were all red's.
export const DEFAULT_PLAYER = 'red'

const DEFAULT_MAX_MOVEMENT_POINTS = 1500

const entitiesOf = (scenario) => scenario?.entities ?? []

function maxMovementPointsOf(config) {
  return normalizeMovementPoints(config?.maxMovementPoints, {
    min: 1,
    fallback: DEFAULT_MAX_MOVEMENT_POINTS
  })
}

// Facts saved before they named their hero were all about the scenario's only hero.
export function updateHero(update) {
  return (heroes, detail) => {
    const heroId = detail.heroId ?? Object.keys(heroes)[0]
    const hero = heroes[heroId]
    return hero ? { ...heroes, [heroId]: { ...hero, ...update(hero, detail) } } : heroes
  }
}

function changeMovementPoints(hero, detail) {
  const remaining = toMovementPointsOrNull(detail.value)
  if (remaining === null) {
    return {}
  }

  const max = toMovementPointsOrNull(detail.max) ?? hero.movementPoints.max
  return { movementPoints: { value: Math.max(0, remaining), max } }
}

// The players' colours in the order they take their turns.
export const PLAYER_COLORS = Object.freeze([
  'red',
  'blue',
  'tan',
  'green',
  'orange',
  'purple',
  'teal',
  'pink'
])

// The players are the colours that own something in the scenario, and red, the human player.
export function playerColorsOf(scenario) {
  const owners = new Set([DEFAULT_PLAYER, ...entitiesOf(scenario).map((entity) => entity.owner)])
  return PLAYER_COLORS.filter((color) => owners.has(color))
}

// The first player after `index` in colour order who is still in the game.
export function nextPlayerInGame(players, index) {
  return players.colors.slice(index).find((color) => !players.vanquished.includes(color)) ?? null
}

function selectHero(players, { heroId, player = DEFAULT_PLAYER }) {
  return {
    ...players,
    selectedHeroIds: { ...players.selectedHeroIds, [player]: heroId }
  }
}

const playersSlice = {
  key: 'players',
  initial: ({ scenario }) => ({
    colors: playerColorsOf(scenario),
    humanPlayer: DEFAULT_PLAYER,
    activePlayer: DEFAULT_PLAYER,
    selectedHeroIds: {},
    vanquished: [],
    winner: null,
    standardVictoryAndLoss: scenario?.standardVictoryAndLoss !== false,
    standardVictory: scenario?.victoryCondition?.standardVictory !== false
  }),
  on: {
    'fact.hero.selected': selectHero,
    'fact.hero.hired': selectHero,
    'fact.player.turn.ended': (players, { player }) => ({
      ...players,
      activePlayer: nextPlayerInGame(players, players.colors.indexOf(player) + 1)
    }),
    'fact.turn.ended': (players) => ({
      ...players,
      activePlayer: nextPlayerInGame(players, 0),
      selectedHeroIds: {}
    }),
    'fact.player.won': (players, { player }) => ({ ...players, winner: player }),
    'fact.player.vanquished': (players, { player }) =>
      players.vanquished.includes(player)
        ? players
        : { ...players, vanquished: [...players.vanquished, player] }
  }
}

// What a hero starts the game with, as the content decides (skills, worn artifacts).
function startingMovementPoints(hero, { config, definitions, scenario }, base) {
  const isAboard = entitiesOf(scenario).some(
    (entity) => isBoat(entity) && sameTile(entity.tile, hero.tile)
  )
  return (
    config?.content?.startingMovementPoints?.({ hero, definitions, scenario, base, isAboard }) ?? {
      value: base,
      max: base
    }
  )
}

function addHero(heroes, { heroId, player, tile, movementPoints }, { config }) {
  const max = maxMovementPointsOf(config)
  return {
    ...heroes,
    [heroId]: {
      owner: player,
      tile,
      removed: false,
      movementPoints: movementPoints ?? { value: max, max }
    }
  }
}

function restoreMovementPoints(heroes, { turnNumber }, { config, definitions, previousState }) {
  const restored = playerColors(previousState)
    .flatMap((player) => heroIdsOf(previousState, player))
    .map((heroId) => {
      const hero = heroes[heroId]
      const movementPoints = config?.content?.newDayMovementPoints?.({
        state: previousState,
        heroId,
        turnNumber,
        definitions
      }) ?? { value: hero.movementPoints.max, max: hero.movementPoints.max }
      return [heroId, { ...hero, movementPoints }]
    })
  return { ...heroes, ...Object.fromEntries(restored) }
}

const heroesSlice = {
  key: 'heroes',
  initial: (world) => {
    const max = maxMovementPointsOf(world.config)
    return Object.fromEntries(
      entitiesOf(world.scenario)
        .filter(isHero)
        .map((hero) => [
          hero.id,
          {
            owner: hero.owner ?? DEFAULT_PLAYER,
            tile: hero.tile,
            removed: false,
            movementPoints: startingMovementPoints(hero, world, max)
          }
        ])
    )
  },
  on: {
    'fact.hero.moved': updateHero((_hero, { to }) => ({ tile: to })),
    'fact.hero.movementPoints.changed': updateHero(changeMovementPoints),
    'fact.turn.ended': restoreMovementPoints,
    'fact.hero.slept': updateHero(() => ({ isAsleep: true })),
    'fact.hero.woke': updateHero(() => ({ isAsleep: false })),
    'fact.hero.hired': addHero,
    'fact.hero.freed': addHero,
    'fact.entity.removed': (heroes, { entityId }) =>
      heroes[entityId] ? { ...heroes, [entityId]: { ...heroes[entityId], removed: true } } : heroes
  }
}

function addEntities(mapObjects, { entities = [] }) {
  return entities.length > 0
    ? { ...mapObjects, addedEntities: [...mapObjects.addedEntities, ...entities] }
    : mapObjects
}

const mapObjectsSlice = {
  key: 'mapObjects',
  initial: () => ({ removedEntityIds: [], addedEntities: [] }),
  on: {
    'fact.entity.removed': (mapObjects, { entityId }) =>
      mapObjects.removedEntityIds.includes(entityId)
        ? mapObjects
        : {
            ...mapObjects,
            removedEntityIds: [...mapObjects.removedEntityIds, entityId]
          },
    'fact.entities.added': addEntities,
    'fact.turn.ended': addEntities,
    'fact.hero.hired': (mapObjects, { heroId }) => ({
      ...mapObjects,
      removedEntityIds: mapObjects.removedEntityIds.filter((entityId) => entityId !== heroId)
    })
  }
}

function moveBoat(boats, { heroId, to, boards, lands }) {
  const boatId = boards ?? boatIdOf({ boats }, heroId)
  if (!boats[boatId]) {
    return boats
  }
  const boat = lands ? { ...boats[boatId], heroId: null } : { tile: to, heroId, lastHeroId: heroId }
  return { ...boats, [boatId]: boat }
}

const boatsSlice = {
  key: 'boats',
  initial: ({ scenario }) => {
    const entities = entitiesOf(scenario)
    const heroIdOn = (tile) =>
      entities.find((entity) => isHero(entity) && sameTile(entity.tile, tile))?.id ?? null
    return Object.fromEntries(
      entities
        .filter(isBoat)
        .map(({ id, tile }) => [id, { tile, heroId: heroIdOn(tile), lastHeroId: heroIdOn(tile) }])
    )
  },
  on: {
    'fact.hero.moved': moveBoat,
    'fact.boat.summoned': (boats, { boatId, tile, heroId }) => ({
      ...boats,
      [boatId]: { tile, heroId: null, lastHeroId: heroId }
    }),
    'fact.entities.added': (boats, { entities, player = null }) => ({
      ...boats,
      ...Object.fromEntries(
        entities
          .filter(isBoat)
          .map(({ id, tile }) => [id, { tile, heroId: null, lastHeroId: null, buyer: player }])
      )
    }),
    'fact.entity.removed': (boats, { entityId }) => {
      const lostBoatId = boats[entityId] ? entityId : boatIdOf({ boats }, entityId)
      const { [lostBoatId]: lost, ...others } = boats
      return lost ? others : boats
    }
  }
}

const dateSlice = {
  key: 'date',
  initial: () => ({ turnNumber: 1 }),
  on: {
    'fact.turn.ended': (date, { turnNumber }) => ({ ...date, turnNumber })
  }
}

export const CORE_SLICES = Object.freeze([
  playersSlice,
  heroesSlice,
  mapObjectsSlice,
  boatsSlice,
  dateSlice
])
