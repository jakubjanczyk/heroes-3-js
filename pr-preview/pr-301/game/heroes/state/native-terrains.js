export const nativeTerrainsSlice = {
  key: 'nativeTerrains',
  initial: ({ definitions }) =>
    Object.fromEntries(
      Object.entries(definitions?.monsters ?? {}).flatMap(([creatureId, { faction }]) => {
        const terrain = definitions?.factions?.[faction]?.nativeTerrain
        return terrain ? [[creatureId, terrain]] : []
      })
    ),
  on: {}
}

export function armyNativeTerrain(state, army = []) {
  const terrains = new Set(
    army.filter(Boolean).map(({ creature }) => state.nativeTerrains?.[creature] ?? null)
  )
  const [terrain] = terrains
  return terrains.size === 1 ? terrain : null
}
