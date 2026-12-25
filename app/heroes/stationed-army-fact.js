import { stationedArmy } from '../../game/heroes/state/map-objects.js'
import { APP_FACT_GARRISON_CREATURES_CHANGED, APP_FACT_MINE_GARRISON_CHANGED } from '../events.js'

const FACT_BY_KIND = {
  GARRISON: APP_FACT_GARRISON_CREATURES_CHANGED,
  MINE: APP_FACT_MINE_GARRISON_CHANGED
}

export function stationedArmyChanged(state, { entityId, garrison }) {
  return {
    type: FACT_BY_KIND[stationedArmy(state, entityId).kind],
    detail: { entityId, garrison }
  }
}
