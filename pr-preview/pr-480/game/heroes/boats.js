import { heroOwner, heroTile } from '../state/queries.js'

// North first, then clockwise.
const OFFSETS_AROUND_HERO = [
  { x: 0, y: -1 },
  { x: 1, y: -1 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
  { x: -1, y: 1 },
  { x: -1, y: 0 },
  { x: -1, y: -1 }
]

export function waterBesideHero({ state, heroId, map, isFree }) {
  const { x, y } = heroTile(state, heroId)
  return (
    OFFSETS_AROUND_HERO.map((offset) => ({ x: x + offset.x, y: y + offset.y })).find(
      (tile) => map.getTerrainType(tile)?.isWater && isFree(tile)
    ) ?? null
  )
}

const stepsBetween = (from, to) => Math.abs(from.x - to.x) + Math.abs(from.y - to.y)

// Boats the hero sailed come before nearer ones; of equally near boats the last on the map's list.
export function boatIdToSummon(state, heroId) {
  const canCome = (boat) =>
    boat.heroId === null &&
    (boat.lastHeroId === null || heroOwner(state, boat.lastHeroId) === heroOwner(state, heroId))
  const [nearest] = Object.entries(state.boats)
    .filter(([, boat]) => canCome(boat))
    .map(([id, boat]) => ({
      id,
      isOthers: Number(boat.lastHeroId !== heroId),
      distance: stepsBetween(boat.tile, heroTile(state, heroId))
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
