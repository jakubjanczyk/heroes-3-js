const REGIONS = Object.freeze([
  ['northwestern', 'northern', 'northeastern'],
  ['western', 'central', 'eastern'],
  ['southwestern', 'southern', 'southeastern']
])

const thirdOf = (position, size) => Math.floor((position * 3) / size)

const regionOf = ({ x, y }, { width, height }) => REGIONS[thirdOf(y, height)][thirdOf(x, width)]

export const questTargetsSlice = {
  key: 'questTargets',
  initial: ({ scenario }) => {
    const entities = scenario?.entities ?? []
    const wantedIds = new Set(entities.map(({ quest }) => quest?.beatenMonster).filter(Boolean))
    return Object.fromEntries(
      entities
        .filter(({ id }) => wantedIds.has(id))
        .map(({ id, type, tile }) => [
          id,
          { creature: type, region: regionOf(tile, scenario.terrain), beatenBy: null }
        ])
    )
  },
  on: {
    'fact.entity.removed': (targets, { entityId, player = null }) =>
      targets[entityId]
        ? { ...targets, [entityId]: { ...targets[entityId], beatenBy: player } }
        : targets
  }
}

export const questTarget = (state, entityId) => state.questTargets[entityId]

export const isTargetBeatenBy = (state, entityId, player) =>
  questTarget(state, entityId).beatenBy === player
