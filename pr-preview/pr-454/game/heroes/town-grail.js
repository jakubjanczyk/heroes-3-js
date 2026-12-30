import { builtIn, townIdsOf } from './state/towns.js'

export const GRAIL_BUILDING = 'GRAIL'

export const HOME_OF_THE_GRAIL_QUESTION = 'Do you wish this to be the permanent home of the Grail?'

export const hasGrailBuilding = (state, player) =>
  townIdsOf(state, player).some((townId) => builtIn(state, townId).has(GRAIL_BUILDING))
