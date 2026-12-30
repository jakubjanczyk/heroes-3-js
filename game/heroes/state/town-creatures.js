import { describeRecruit, describeTownCreatures } from '../creature-recruitment.js'
import { townBuildingsCatalogue } from '../town-buildings.js'
import { resourcesOf } from './kingdoms.js'
import { flaggedDwellingsOf } from './map-objects.js'
import { availableCreatures, builtIn, summoningPortalOf, townOwner, townType } from './towns.js'

export function townCreaturesOf(state, townId, definitions) {
  const owner = townOwner(state, townId)
  return describeTownCreatures({
    buildings: townBuildingsCatalogue(definitions, townType(state, townId)).buildings,
    built: builtIn(state, townId),
    monsters: definitions.monsters,
    resources: definitions.resources,
    available: availableCreatures(state, townId),
    treasury: resourcesOf(state, owner),
    flaggedDwellings: flaggedDwellingsOf(state, owner, definitions)
  })
}

export function portalOfferOf(state, townId, definitions) {
  const portal = summoningPortalOf(state, townId)
  if (!portal) {
    return null
  }
  return {
    available: portal.count,
    recruits: [
      describeRecruit({
        creature: portal.creature,
        monsters: definitions.monsters,
        resources: definitions.resources,
        available: portal.count,
        treasury: resourcesOf(state, townOwner(state, townId))
      })
    ]
  }
}
