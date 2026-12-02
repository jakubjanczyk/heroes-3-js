import { heroOwner, viewingPlayer } from '../../state/queries.js'
import { heroById } from './hero-details.js'
import { townGarrison, townOwner } from './towns.js'

export function viewingPlayersArmy(state, { heroId, townId }) {
  const player = viewingPlayer(state)
  if (heroId) {
    const hero = heroById(state, heroId)
    return hero && heroOwner(state, heroId) === player ? { army: hero.army, isHero: true } : null
  }
  return townOwner(state, townId) === player
    ? { army: townGarrison(state, townId), isHero: false }
    : null
}
