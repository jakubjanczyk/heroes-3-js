import { heroTile, isRemoved, isTileExplored, viewingPlayer } from '../../state/queries.js'
import { heroById } from '../state/hero-details.js'

function tileOfHeroNamed(state, name) {
  const heroId = Object.keys(state.heroes).find(
    (id) => heroById(state, id)?.name === name && !state.heroes[id].removed
  )
  return heroId ? heroTile(state, heroId) : null
}

function tileOfMonster(state, entities, entityId) {
  return isRemoved(state, entityId)
    ? null
    : (entities.find(({ id }) => id === entityId)?.tile ?? null)
}

function tileToBeat(state, entities, { beatenHero, beatenMonster }) {
  if (beatenHero !== undefined) {
    return tileOfHeroNamed(state, beatenHero)
  }
  return beatenMonster === undefined ? null : tileOfMonster(state, entities, beatenMonster)
}

export function exploredTileToBeat(state, entities, quest) {
  const tile = tileToBeat(state, entities, quest)
  return tile && isTileExplored(state, viewingPlayer(state), tile) ? tile : null
}
