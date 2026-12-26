export const BATTLE_DEFENDER_MINE_GUARDS = 'MINE_GUARDS'
export const BATTLE_DEFENDER_MINE_GARRISON = 'MINE_GARRISON'

export const mineBattleTerrain = (mineType, definitions) =>
  definitions?.mines?.[mineType]?.battleTerrain ?? null
