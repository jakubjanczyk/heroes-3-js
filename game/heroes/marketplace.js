function rateAt(amounts, marketplaceCount) {
  return amounts ? amounts[Math.min(marketplaceCount, amounts.length) - 1] : 1
}

// A rate is { give, receive }: `give` of the given resource buy `receive` of the other. The data
// lists, by Marketplaces owned, the side of a rate that isn't one; its last entry holds for any
// more Marketplaces than it lists.
export function tradeRate(marketplace, marketplaceCount, given, received) {
  const givenKind = marketplace?.kinds?.[given]
  const receivedKind = marketplace?.kinds?.[received]
  const rates = marketplace?.rates?.[`${givenKind}-${receivedKind}`]
  if (given === received || !rates || marketplaceCount < 1) {
    return null
  }
  return {
    give: rateAt(rates.give, marketplaceCount),
    receive: rateAt(rates.receive, marketplaceCount)
  }
}

export function mostLots(rate, amountHeld) {
  return rate ? Math.floor(Math.max(0, amountHeld) / rate.give) : 0
}

export function tradeOf(rate, lots) {
  return { given: rate.give * lots, received: rate.receive * lots }
}

function shareOf(shares, marketplaceCount) {
  return shares?.[Math.min(marketplaceCount, shares.length) - 1] ?? 0
}

// A creature's share of its gold cost, in hundredths of gold, against the resource's worth in the
// same hundredths: whole numbers, so no lot comes out one off.
export function creatureSaleRate(marketplace, marketplaceCount, goldCost, received) {
  const percent = marketplaceCount < 1 ? 0 : shareOf(marketplace?.creatureShares, marketplaceCount)
  const worth = (marketplace?.worths?.[marketplace?.kinds?.[received]] ?? 0) * 100
  const share = (goldCost ?? 0) * percent
  if (!share || !worth) {
    return null
  }
  if (share >= worth) {
    return { give: 1, receive: Math.ceil(share / worth) }
  }
  return { give: Math.floor((2 * worth + share) / (2 * share)), receive: 1 }
}

// Gold pays an artifact's cost over its share of it; any other resource counts for half its worth.
export function artifactPrice(marketplace, marketplaceCount, cost, given) {
  const percent = shareOf(marketplace?.artifactShares, marketplaceCount)
  const kind = marketplace?.kinds?.[given]
  const worth = marketplace?.worths?.[kind] ?? 0
  const paidWorth = kind === 'gold' ? worth : worth / 2
  if (!cost || !percent || !paidWorth) {
    return null
  }
  return Math.max(1, Math.round((cost * 100) / (percent * paidWorth)))
}
