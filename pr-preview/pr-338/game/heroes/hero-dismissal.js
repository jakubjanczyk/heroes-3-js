import { heroIdsOf, heroOwner } from '../state/queries.js'
import { lossConditionOf } from './state/scenario-goal.js'
import { townIdsOf } from './state/towns.js'

function isLastStanding(state, player) {
  return heroIdsOf(state, player).length <= 1 && townIdsOf(state, player).length === 0
}

function isLostWithout(state, heroId) {
  const condition = lossConditionOf(state)
  return condition?.type === 'loseHero' && condition.hero === heroId
}

export function canDismissHero(state, heroId) {
  const player = heroOwner(state, heroId)
  return (
    Boolean(player) &&
    heroIdsOf(state, player).includes(heroId) &&
    !isLastStanding(state, player) &&
    !isLostWithout(state, heroId)
  )
}
