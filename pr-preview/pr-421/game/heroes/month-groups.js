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

export function rollMonthGroups({ month, turnNumber, map, isTaken, monsters, random }) {
  if (month?.kind !== 'creature-month') {
    return []
  }
  const freeTiles = tilesRowByRow(map).filter((tile) => map.isPassable(tile) && !isTaken(tile))
  return freeTiles.flatMap((tile) =>
    random() < GROUP_CHANCE
      ? [
          {
            id: `month-group-${turnNumber}-${tile.x}-${tile.y}`,
            kind: 'MONSTER',
            type: month.creature,
            count: rollCount(monsters[month.creature].monthOfCreature, random),
            tile
          }
        ]
      : []
  )
}
