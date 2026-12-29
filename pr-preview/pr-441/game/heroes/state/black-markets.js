export const blackMarketsSlice = {
  key: 'blackMarkets',
  initial: () => ({}),
  on: {
    'fact.blackMarket.stocked': (blackMarkets, { entityId, artifacts }) => ({
      ...blackMarkets,
      [entityId]: artifacts
    }),
    'fact.blackMarket.artifactBought': (blackMarkets, { entityId, index }) => ({
      ...blackMarkets,
      [entityId]: blackMarkets[entityId].with(index, null)
    })
  }
}

// The artifact in each of its places, null where one was bought; null before the first visit.
export function blackMarketStockOf(state, entityId) {
  return state.blackMarkets?.[entityId] ?? null
}
