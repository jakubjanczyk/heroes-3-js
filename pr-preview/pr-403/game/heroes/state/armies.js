import { heroOwner, heroTile, viewingPlayer } from '../../state/queries.js'
import { stackUpgrade } from '../creature-upgrade.js'
import { townBuildingsCatalogue } from '../town-buildings.js'
import { heroById } from './hero-details.js'
import { doGarrisonCreaturesStay, garrisonCreatures, garrisonOwner } from './map-objects.js'
import { builtIn, townGarrison, townIdAt, townOwner, townType } from './towns.js'

export function viewingPlayersArmy(state, { heroId, townId, garrisonId }) {
  const player = viewingPlayer(state)
  if (heroId) {
    const hero = heroById(state, heroId)
    return hero && heroOwner(state, heroId) === player ? { army: hero.army, isHero: true } : null
  }
  if (garrisonId) {
    return garrisonOwner(state, garrisonId) === player
      ? {
          army: garrisonCreatures(state, garrisonId),
          isHero: false,
          creaturesStay: doGarrisonCreaturesStay(state, garrisonId)
        }
      : null
  }
  return townOwner(state, townId) === player
    ? { army: townGarrison(state, townId), isHero: false }
    : null
}

// A hero standing in a town counts as visiting it, wherever its army is looked at.
export function upgradeOfStack(state, { heroId, townId, slot }, definitions) {
  const stack = viewingPlayersArmy(state, { heroId, townId })?.army?.[slot]
  const upgradingTownId = heroId ? townIdAt(state, heroTile(state, heroId)) : townId
  if (!stack || !upgradingTownId || townOwner(state, upgradingTownId) !== viewingPlayer(state)) {
    return null
  }
  return stackUpgrade({
    stack,
    buildings: townBuildingsCatalogue(definitions, townType(state, upgradingTownId)).buildings,
    built: builtIn(state, upgradingTownId),
    monsters: definitions?.monsters
  })
}
