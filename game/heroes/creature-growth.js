import { ARMY_SLOT_COUNT } from './hero-army.js'
import { buildingsInEffect } from './town-income.js'

// The weekly growth of a dwelling, or the one it would have if it stood. The Citadel's and Castle's
// bonus is a share of the creature's own growth, rounded down; a horde building (Griffin Bastion)
// and each map dwelling of the creature flying the town owner's flag add a flat number. The Grail
// building's bonus is a share of all that, rounded down.
export function dwellingGrowth(dwellingInTown) {
  return totalOf(dwellingGrowthParts(dwellingInTown))
}

function dwellingGrowthParts({ dwelling, buildings, built, monsters, flaggedDwellings = {} }) {
  const inEffect = standingBuildings({ buildings, built })
  const { growth, tier } = monsters[dwelling.creature]
  const flagged = flaggedDwellings[plainCreatureOf(dwelling, buildings)] ?? 0
  const parts = [
    { amount: growth, line: `Basic growth ${growth}` },
    percentPart(growth, inEffect, 'creatureGrowthPercent'),
    ...inEffect
      .filter((building) => building?.horde?.tier === tier)
      .map((building) => buildingPart(building, building.horde.amount)),
    { amount: flagged, line: `External dwellings +${flagged}` }
  ]
  return [...parts, percentPart(totalOf(parts), inEffect, 'totalGrowthPercent')].filter(
    ({ amount }) => amount > 0
  )
}

// A town's creatures by tier, as the town screen's panel shows them: for each tier with a dwelling,
// the creature it makes (the upgraded one once the upgrade stands) and how many arrive a week;
// null for a tier without one.
export function describeCreatureGrowth({ buildings, built, monsters, flaggedDwellings = {} }) {
  const tiers = Array.from({ length: ARMY_SLOT_COUNT }, () => null)

  for (const dwelling of standingBuildings({ buildings, built })) {
    const creature = monsters?.[dwelling?.creature]
    if (creature) {
      const growthParts = dwellingGrowthParts({
        dwelling,
        buildings,
        built,
        monsters,
        flaggedDwellings
      })
      tiers[creature.tier - 1] = {
        creature: dwelling.creature,
        name: creature.namePlural ?? creature.name,
        singularName: creature.name,
        growth: totalOf(growthParts),
        growthParts
      }
    }
  }

  return tiers
}

function standingBuildings({ buildings, built }) {
  return buildingsInEffect({ buildings, built }).map((buildingId) => buildings[buildingId])
}

function plainCreatureOf(dwelling, buildings) {
  return dwelling.upgrades ? buildings[dwelling.upgrades]?.creature : dwelling.creature
}

function buildingPart(building, amount) {
  return { amount, line: `${building.name} +${amount}` }
}

function percentPart(growth, buildingsStanding, field) {
  const percentOf = (building) => building?.[field] ?? 0
  const highest = buildingsStanding.reduce(
    (best, building) => (percentOf(building) > percentOf(best) ? building : best),
    null
  )
  return buildingPart(highest ?? {}, Math.floor((growth * percentOf(highest)) / 100))
}

function totalOf(parts) {
  return parts.reduce((total, { amount }) => total + amount, 0)
}
