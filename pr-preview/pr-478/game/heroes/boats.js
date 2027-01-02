import { heroOwner, heroTile } from '../state/queries.js'

// North first, then clockwise.
const OFFSETS_AROUND = [
  { x: 0, y: -1 },
  { x: 1, y: -1 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
  { x: -1, y: 1 },
  { x: -1, y: 0 },
  { x: -1, y: -1 }
]

export function freeWaterBeside({ x, y }, { map, isFree }) {
  return (
    OFFSETS_AROUND.map((offset) => ({ x: x + offset.x, y: y + offset.y })).find(
      (tile) => map.getTerrainType(tile)?.isWater && isFree(tile)
    ) ?? null
  )
}

const stepsBetween = (from, to) => Math.abs(from.x - to.x) + Math.abs(from.y - to.y)

const boatOwner = (state, { lastHeroId, buyer = null }) =>
  lastHeroId === null ? buyer : heroOwner(state, lastHeroId)

export function boatsThatCanCome(state, heroId) {
  return Object.entries(state.boats)
    .filter(
      ([, boat]) =>
        boat.heroId === null && [null, heroOwner(state, heroId)].includes(boatOwner(state, boat))
    )
    .map(([id, boat]) => ({ id, ...boat }))
}

// Boats the hero sailed come before nearer ones; of equally near boats the last on the map's list.
export function boatIdToSummon(state, heroId) {
  const [nearest] = boatsThatCanCome(state, heroId)
    .map(({ id, tile, lastHeroId }) => ({
      id,
      isOthers: Number(lastHeroId !== heroId),
      distance: stepsBetween(tile, heroTile(state, heroId))
    }))
    .reverse()
    .sort((a, b) => a.isOthers - b.isOthers || a.distance - b.distance)
  return nearest?.id ?? null
}

// Boats once built stay among the added entities, so the id of a lost one isn't used again.
export function nextBoatId(state, makerId) {
  const prefix = `${makerId}-boat-`
  const builtBefore = state.mapObjects.addedEntities.filter(({ id }) => id.startsWith(prefix))
  return `${prefix}${builtBefore.length + 1}`
}
