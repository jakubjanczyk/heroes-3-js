import { ARMY_SLOT_COUNT } from './hero-army.js'
import { buildingsInEffect } from './town-income.js'

// The weekly growth of a dwelling, or the one it would have if it stood. The Citadel's and Castle's
// bonus is a share of the creature's own growth, rounded down; a horde building (Griffin Bastion)
// and each map dwelling of the creature flying the town owner's flag add a flat number. The Grail
// building's bonus is a share of all that, rounded down.
export function dwellingGrowth({ dwelling, buildings, built, monsters, flaggedDwellings = {} }) {
  const inEffect = standingBuildings({ buildings, built })
  const creature = monsters[dwelling.creature]
  const growth =
    withBonus(creature.growth, highestPercent(inEffect, 'creatureGrowthPercent')) +
    (flaggedDwellings[plainCreatureOf(dwelling, buildings)] ?? 0) +
    hordeGrowthOf(creature.tier, inEffect)
  return withBonus(growth, highestPercent(inEffect, 'totalGrowthPercent'))
}

// A town's creatures by tier, as the town screen's panel shows them: for each tier with a dwelling,
// the creature it makes (the upgraded one once the upgrade stands) and how many arrive a week;
// null for a tier without one.
export function describeCreatureGrowth({ buildings, built, monsters, flaggedDwellings = {} }) {
  const tiers = Array.from({ length: ARMY_SLOT_COUNT }, () => null)

  for (const dwelling of standingBuildings({ buildings, built })) {
    const creature = monsters?.[dwelling?.creature]
    if (creature) {
      tiers[creature.tier - 1] = {
        creature: dwelling.creature,
        name: creature.namePlural ?? creature.name,
        singularName: creature.name,
        growth: dwellingGrowth({ dwelling, buildings, built, monsters, flaggedDwellings })
      }
    }
  }

  return tiers
}

function standingBuildings({ buildings, built }) {
  return buildingsInEffect({ buildings, built }).map((buildingId) => buildings[buildingId])
}

function hordeGrowthOf(tier, buildingsStanding) {
  return buildingsStanding
    .filter((building) => building?.horde?.tier === tier)
    .reduce((total, building) => total + building.horde.amount, 0)
}

function plainCreatureOf(dwelling, buildings) {
  return dwelling.upgrades ? buildings[dwelling.upgrades]?.creature : dwelling.creature
}

function highestPercent(buildingsStanding, field) {
  return Math.max(0, ...buildingsStanding.map((building) => building?.[field] ?? 0))
}

function withBonus(growth, percent) {
  return Math.floor((growth * (100 + percent)) / 100)
}
