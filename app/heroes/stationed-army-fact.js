import { APP_FACT_GARRISON_CREATURES_CHANGED } from '../events.js'

export function stationedArmyChanged({ entityId, garrison }) {
  return { type: APP_FACT_GARRISON_CREATURES_CHANGED, detail: { entityId, garrison } }
}
