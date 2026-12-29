import { DEFAULT_PLAYER } from './core-slices.js'

// A tile is in sight when its distance from the centre, rounded to a whole number, is at most
// the radius.
export function isInSight(center, tile, radius) {
  return Math.round(Math.hypot(tile.x - center.x, tile.y - center.y)) <= radius
}

// The fog and minimap both ask for this diff after a step. Remember only
// the exact pair of masks, without retaining a chain of previous game states.
const changes = new WeakMap()

export function revealedIndices(previous, explored) {
  return changes.get(explored)?.get(previous)
}

function tilesAround({ width, height }, { center, radius }) {
  return {
    left: Math.max(0, center.x - radius),
    right: Math.min(width - 1, center.x + radius),
    top: Math.max(0, center.y - radius),
    bottom: Math.min(height - 1, center.y + radius),
    includes: (tile) => isInSight(center, tile, radius)
  }
}

const tilesOfWholeMap = ({ width, height }, { includes }) => ({
  left: 0,
  right: width - 1,
  top: 0,
  bottom: height - 1,
  includes
})

function rememberRevealed(previous, explored, added) {
  if (added.length) changes.set(explored, new WeakMap([[previous, added]]))
}

function reveal(fog, sight) {
  const { player } = sight
  const { width, height } = fog
  const previous = fog.explored[player] ?? new Uint8Array(width * height)
  const { left, right, top, bottom, includes } = sight.includes
    ? tilesOfWholeMap(fog, sight)
    : tilesAround(fog, sight)
  let explored = previous
  const added = []

  for (let y = top; y <= bottom; y += 1) {
    for (let x = left; x <= right; x += 1) {
      const index = y * width + x
      if (explored[index] === 0 && includes({ x, y })) {
        if (explored === previous) {
          explored = new Uint8Array(previous)
        }
        explored[index] = 1
        added.push(index)
      }
    }
  }

  rememberRevealed(previous, explored, added)
  return explored === previous && fog.explored[player]
    ? fog
    : { ...fog, explored: { ...fog.explored, [player]: explored } }
}

function cover(fog, { player, inSight, ...area }) {
  const previous = fog.explored[player]
  if (!previous) {
    return fog
  }
  const { left, right, top, bottom, includes } = tilesAround(fog, area)
  const isSeen = (tile) => inSight.some(({ center, radius }) => isInSight(center, tile, radius))
  const explored = new Uint8Array(previous)
  let isChanged = false

  for (let y = top; y <= bottom; y += 1) {
    for (let x = left; x <= right; x += 1) {
      const index = y * fog.width + x
      if (explored[index] === 1 && includes({ x, y }) && !isSeen({ x, y })) {
        explored[index] = 0
        isChanged = true
      }
    }
  }

  return isChanged ? { ...fog, explored: { ...fog.explored, [player]: explored } } : fog
}

function revealAll(fog, sights) {
  return fog.enabled ? sights.reduce(reveal, fog) : fog
}

function coverAll(fog, covers) {
  return fog.enabled ? covers.reduce(cover, fog) : fog
}

function ownerOf(entity) {
  return entity.kind === 'HERO' ? (entity.owner ?? DEFAULT_PLAYER) : entity.owner
}

// Each player's explored tiles. `sight` says how far each object a player owns at the start sees
// (`sightRadiusOf`), which facts reveal tiles to whom (`revealsOn`), and which cover them again but
// for those the player has `inSight` (`coversOn`).
export function createFogSlice({ sightRadiusOf, revealsOn, coversOn }) {
  const nothing = () => []
  const factTypes = [...new Set([...Object.keys(revealsOn), ...Object.keys(coversOn)])]
  return {
    key: 'fog',
    initial: (world) => {
      const { scenario, map } = world
      const fog = {
        enabled: scenario?.fogOfWar !== false,
        width: map.width,
        height: map.height,
        explored: { [DEFAULT_PLAYER]: new Uint8Array(map.width * map.height) }
      }
      const sights = (scenario?.entities ?? []).filter(ownerOf).map((entity) => ({
        player: ownerOf(entity),
        center: entity.tile,
        radius: sightRadiusOf(entity, world)
      }))
      return revealAll(fog, sights)
    },
    on: Object.fromEntries(
      factTypes.map((type) => {
        const sightsOn = revealsOn[type] ?? nothing
        const areasOn = coversOn[type] ?? nothing
        return [
          type,
          (fog, detail, context) =>
            coverAll(revealAll(fog, sightsOn(detail, context)), areasOn(detail, context))
        ]
      })
    )
  }
}
