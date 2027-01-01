import { startsMonth } from './special-weeks.js'

const GROUP_CHANCE = 0.005

function rollCount({ min, max }, random) {
  return min + Math.min(max - min, Math.floor(random() * (max - min + 1)))
}

function tilesRowByRow({ width, height }) {
  return Array.from({ length: width * height }, (_, index) => ({
    x: index % width,
    y: Math.floor(index / width)
  }))
}

function groupSizeOf(weekName, monsters) {
  if (!weekName || !startsMonth(weekName)) {
    return null
  }
  return weekName.kind === 'creature-month'
    ? monsters[weekName.creature].monthOfCreature
    : weekName.groupSize
}

export function rollMonthGroups({ weekName, turnNumber, map, isTaken, monsters, random }) {
  const groupSize = groupSizeOf(weekName, monsters)
  if (!groupSize) {
    return []
  }
  const freeTiles = tilesRowByRow(map).filter((tile) => map.isPassable(tile) && !isTaken(tile))
  return freeTiles.flatMap((tile) =>
    random() < GROUP_CHANCE
      ? [
          {
            id: `month-group-${turnNumber}-${tile.x}-${tile.y}`,
            kind: 'MONSTER',
            type: weekName.creature,
            count: rollCount(groupSize, random),
            tile
          }
        ]
      : []
  )
}
