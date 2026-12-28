import { isInSight, revealedIndices } from './fog.js'

export function activePlayer(state) {
  return state.players.activePlayer
}

// Whose screen this is, whoever's turn it is: the human player until hot-seat.
export function viewingPlayer(state) {
  return state.players.humanPlayer
}

export function isOtherPlayersTurn(state) {
  const player = activePlayer(state)
  return Boolean(player) && player !== viewingPlayer(state)
}

// Every player has ended their turn and the new day hasn't started yet.
export function isDayOver(state) {
  return activePlayer(state) === null
}

// The players still in the game, in the order they take their turns.
export function playerColors(state) {
  const { colors, vanquished = [] } = state.players
  return vanquished.length > 0 ? colors.filter((color) => !vanquished.includes(color)) : colors
}

export function isStandardVictoryAndLossOn(state) {
  return state.players.standardVictoryAndLoss !== false
}

export function gameWinner(state) {
  return state.players.winner ?? null
}

// 'defeat' once the player is out of the game or another player has won, 'victory' once the
// player has won or every other player is out, unless the scenario doesn't count that.
export function gameResult(state) {
  const { colors, vanquished = [], humanPlayer, winner = null, standardVictory } = state.players
  if (winner) {
    return winner === humanPlayer ? 'victory' : 'defeat'
  }
  if (vanquished.includes(humanPlayer)) {
    return 'defeat'
  }
  const enemies = colors.filter((color) => color !== humanPlayer)
  const allEnemiesOut = enemies.length > 0 && enemies.every((color) => vanquished.includes(color))
  return allEnemiesOut && standardVictory !== false ? 'victory' : null
}

// Every other player is an enemy until there are teams.
export function enemiesOf(state, player) {
  return playerColors(state).filter((color) => color !== player)
}

export function heroOwner(state, heroId) {
  return state.heroes[heroId]?.owner ?? null
}

export function heroTile(state, heroId) {
  return state.heroes[heroId]?.tile ?? null
}

// A hero as the map knows them, also one who came onto the map during play.
export function heroEntity(state, heroId) {
  const hero = state.heroes[heroId]
  return hero ? { id: heroId, kind: 'HERO', type: 'HERO', tile: hero.tile } : null
}

export function heroMovementPoints(state, heroId) {
  return state.heroes[heroId]?.movementPoints ?? null
}

export function heroIdAt(state, tile) {
  return (
    Object.keys(state.heroes).find((heroId) => {
      const hero = state.heroes[heroId]
      return !hero.removed && hero.tile?.x === tile?.x && hero.tile?.y === tile?.y
    }) ?? null
  )
}

export function boatTile(state, boatId) {
  return state.boats[boatId]?.tile ?? null
}

export function boatIdOf(state, heroId) {
  return (
    Object.keys(state.boats).find((boatId) => heroId && state.boats[boatId].heroId === heroId) ??
    null
  )
}

export function isAboard(state, heroId) {
  return boatIdOf(state, heroId) !== null
}

export function emptyBoatIdAt(state, tile) {
  return (
    Object.keys(state.boats).find((boatId) => {
      const boat = state.boats[boatId]
      return boat.heroId === null && boat.tile.x === tile.x && boat.tile.y === tile.y
    }) ?? null
  )
}

export function heroIdsOf(state, player) {
  return Object.keys(state.heroes).filter(
    (heroId) => state.heroes[heroId].owner === player && !state.heroes[heroId].removed
  )
}

export function firstHeroIdOf(state, player) {
  return Object.keys(state.heroes).find((heroId) => state.heroes[heroId].owner === player) ?? null
}

// A player's first hero until they select another, and again on each new day.
export function isHeroAsleep(state, heroId) {
  return state.heroes[heroId]?.isAsleep === true
}

// With no hero chosen today, the first awake hero, or the first when all are asleep.
export function selectedHeroIdOf(state, player) {
  const heroId = state.players.selectedHeroIds?.[player]
  if (heroId && !state.heroes[heroId]?.removed) {
    return heroId
  }
  const heroIds = heroIdsOf(state, player)
  return heroIds.find((id) => !isHeroAsleep(state, id)) ?? heroIds[0] ?? null
}

export function hasHeroThatMayStillMove(state, player) {
  return heroIdsOf(state, player).some(
    (id) => !isHeroAsleep(state, id) && (heroMovementPoints(state, id)?.value ?? 0) > 0
  )
}

// The next awake hero after `heroId` who can still move today, wrapping round to `heroId` itself.
export function nextHeroIdOf(state, player, heroId) {
  const heroIds = heroIdsOf(state, player)
  const start = heroIds.indexOf(heroId)
  return (
    heroIds
      .map((_, offset) => heroIds[(start + 1 + offset) % heroIds.length])
      .find((id) => !isHeroAsleep(state, id) && (heroMovementPoints(state, id)?.value ?? 0) > 0) ??
    null
  )
}

export function isRemoved(state, entityId) {
  return state.mapObjects.removedEntityIds.includes(entityId)
}

export function turnNumber(state) {
  return state.date.turnNumber
}

// A game without fog of war has every tile explored.
export function isTileExplored(state, player, tile) {
  const fog = state.fog
  if (!fog?.enabled) {
    return true
  }

  return fog.explored[player]?.[tile.y * fog.width + tile.x] === 1
}

export function unexploredTilesInSight(state, player, center, radius) {
  const fog = state.fog
  if (!fog?.enabled) {
    return 0
  }

  let count = 0
  for (
    let y = Math.max(0, center.y - radius);
    y <= Math.min(fog.height - 1, center.y + radius);
    y += 1
  ) {
    for (
      let x = Math.max(0, center.x - radius);
      x <= Math.min(fog.width - 1, center.x + radius);
      x += 1
    ) {
      const tile = { x, y }
      if (isInSight(center, tile, radius) && !isTileExplored(state, player, tile)) {
        count += 1
      }
    }
  }
  return count
}

function tilesOnlyExploredIn(explored, other, width) {
  const tiles = []
  for (let index = 0; index < explored.length; index += 1) {
    if (explored[index] === 1 && other?.[index] !== 1) {
      tiles.push({ x: index % width, y: Math.floor(index / width) })
    }
  }
  return tiles
}

// The tiles explored, and those covered again, since `before`, an earlier state.
export function fogChangesSince(before, state, player) {
  const fog = state.fog
  const previous = before?.fog?.explored[player]
  const current = fog?.explored[player]
  if (!fog?.enabled || !current || current === previous) {
    return { explored: [], covered: [] }
  }

  const added = revealedIndices(previous, current)
  if (added) {
    return {
      explored: added.map((index) => ({ x: index % fog.width, y: Math.floor(index / fog.width) })),
      covered: []
    }
  }

  return {
    explored: tilesOnlyExploredIn(current, previous, fog.width),
    covered: previous ? tilesOnlyExploredIn(previous, current, fog.width) : []
  }
}
