import { sameTile, tileKey } from '../../engine/tile-utils.js'
import { enemiesOf, heroIdsOf, heroTile, isTileExplored } from '../state/queries.js'
import { heroStrength } from './computer-strength.js'
import { reachesToday } from './computer-weighing.js'
import { exitsOnNewDay } from './monolith-trips.js'
import { heroById } from './state/hero-details.js'

function visibleEnemyHeroes({ state, player, definitions }) {
  return enemiesOf(state, player)
    .flatMap((enemy) => heroIdsOf(state, enemy))
    .filter((enemyHeroId) => isTileExplored(state, player, heroTile(state, enemyHeroId)))
    .map((enemyHeroId) => ({
      id: enemyHeroId,
      strength: heroStrength(heroById(state, enemyHeroId), definitions)
    }))
}

function reachesWithoutBattle(routes, path, reaches) {
  return path !== null && routes.getPathToBattle(path) === null && reaches(path)
}

// For each tile, the strength of the strongest enemy hero that can get there next turn without a
// battle on the way, on foot or through one monolith, or 0. The deciding hero, if any, is taken off
// the map, as it may move away first.
export function createDangerMap({
  state,
  player,
  heroId = null,
  routesOf,
  definitions,
  monoliths
}) {
  const enemies = visibleEnemyHeroes({ state, player, definitions })

  const dangerByTile = new Map()
  const exitsByEnemy = new Map()

  function exitsOf(enemyId, routes) {
    if (!exitsByEnemy.has(enemyId)) {
      const exits = exitsOnNewDay({
        state,
        heroId: enemyId,
        absentHeroId: heroId,
        routes,
        definitions,
        monoliths
      })
      exitsByEnemy.set(enemyId, exits)
    }
    return exitsByEnemy.get(enemyId)
  }

  function tilesReachedOnFoot(tiles, routes) {
    const paths = routes.planRoutes(tiles, { maxCost: routes.maxCostOnNewDay() })
    return tiles.filter((_, index) =>
      reachesWithoutBattle(routes, paths[index], routes.reachesOnNewDay)
    )
  }

  function tilesReachedFromExit(tiles, enemyId, exit) {
    const routes = routesOf(enemyId, { absentHeroId: heroId, standingAt: exit })
    const paths = routes.planRoutes(tiles, { maxCost: exit.movementPoints })
    return tiles.filter(
      (tile, index) =>
        sameTile(tile, exit.tile) ||
        reachesWithoutBattle(routes, paths[index], (path) => reachesToday(routes, path))
    )
  }

  function addDangerAt(tiles) {
    const danger = new Map(tiles.map((tile) => [tile, 0]))
    for (const enemy of enemies) {
      const lessDangerous = () => tiles.filter((tile) => danger.get(tile) < enemy.strength)
      const raiseDangerAt = (reached) => {
        for (const tile of reached) {
          danger.set(tile, enemy.strength)
        }
      }
      const routes = routesOf(enemy.id, { absentHeroId: heroId })
      raiseDangerAt(tilesReachedOnFoot(lessDangerous(), routes))
      for (const exit of exitsOf(enemy.id, routes)) {
        raiseDangerAt(tilesReachedFromExit(lessDangerous(), enemy.id, exit))
      }
    }
    for (const tile of tiles) {
      dangerByTile.set(tileKey(tile), danger.get(tile))
    }
  }

  return function dangerAt(tiles) {
    const unknown = tiles.filter((tile) => !dangerByTile.has(tileKey(tile)))
    if (unknown.length > 0) {
      addDangerAt(unknown)
    }
    return tiles.map((tile) => dangerByTile.get(tileKey(tile)))
  }
}

export function threatenedTownIds({ state, player, towns, routesOf, definitions, monoliths }) {
  const danger = createDangerMap({ state, player, routesOf, definitions, monoliths })(
    towns.map(({ tile }) => tile)
  )
  return new Set(towns.filter((_, index) => danger[index] > 0).map(({ id }) => id))
}
