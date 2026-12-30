// Boats once built stay among the added entities, so the id of a lost one isn't used again.
export function nextBoatId(state, makerId) {
  const prefix = `${makerId}-boat-`
  const builtBefore = state.mapObjects.addedEntities.filter(({ id }) => id.startsWith(prefix))
  return `${prefix}${builtBefore.length + 1}`
}
