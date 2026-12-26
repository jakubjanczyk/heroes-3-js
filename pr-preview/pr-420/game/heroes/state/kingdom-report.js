import { heroIdsOf, playerColors, viewingPlayer } from '../../state/queries.js'
import { getHeroPrimarySkills } from '../primary-skills.js'
import { heroById } from './hero-details.js'
import { dailyIncomeOfPlayer, resourcesOf } from './kingdoms.js'
import { obelisksVisitedBy } from './map-objects.js'
import { townIdsOf } from './towns.js'

function heroReport(state, heroId, definitions) {
  const hero = heroById(state, heroId)
  return {
    name: hero.name,
    level: hero.level,
    experience: hero.experience,
    skills: getHeroPrimarySkills({ entity: hero, definitions }).map(({ name, value }) => ({
      name,
      value
    })),
    army: hero.army,
    artifacts: hero.artifacts
  }
}

export function kingdomReports(state, definitions) {
  return playerColors(state).map((player) => ({
    player,
    isHuman: player === viewingPlayer(state),
    towns: townIdsOf(state, player).length,
    heroes: heroIdsOf(state, player).map((heroId) => heroReport(state, heroId, definitions)),
    resources: resourcesOf(state, player),
    obelisks: obelisksVisitedBy(state, player),
    income: dailyIncomeOfPlayer(state, player, definitions).GOLD_PILE ?? 0
  }))
}
