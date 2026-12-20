import { heroIdAt } from '../state/queries.js'
import { builtIn, townIdsOf, townOwner, townType } from './state/towns.js'
import { townBuildingsCatalogue } from './town-buildings.js'

export const TOWN_GATE_PROMPT = 'Select a town through the gate.'
export const ONLY_VISITING_HEROES_USE_THE_GATE = 'Only visiting heroes may use the Town Gate.'

export function hasTownGate(state, definitions, townId) {
  const { buildings } = townBuildingsCatalogue(definitions, townType(state, townId))
  return [...builtIn(state, townId)].some((buildingId) => buildings[buildingId]?.townGate)
}

// The towns a hero in `townId` can go to through its gate: the owner's other towns of the same
// type that have a gate and no hero in their entrance. `tileOf` gives a town's entrance.
export function townGateDestinations({ state, definitions, townId, tileOf }) {
  const type = townType(state, townId)
  return townIdsOf(state, townOwner(state, townId)).filter(
    (otherId) =>
      otherId !== townId &&
      townType(state, otherId) === type &&
      hasTownGate(state, definitions, otherId) &&
      !heroIdAt(state, tileOf(otherId))
  )
}
