import { describeCreatureGrowth, dwellingGrowth } from './creature-growth.js'
import { ARMY_SLOT_COUNT } from './hero-army.js'
import { fortLevelOf, fortNameOf } from './town-buildings.js'
import { buildingsInEffect } from './town-income.js'

// The Fort window: titled after the town's fort, with a card for each tier, the
// standing dwelling's creature (the upgraded one once its upgrade stands) with how many are
// available. A tier with no dwelling shows the plain dwelling and creature, none to recruit, and
// the growth it would have once built. null when the town has no Fort.
export function describeFort({ buildings, built, monsters, available, flaggedDwellings = {} }) {
  const name = fortNameOf({ buildings, built })
  if (!name) {
    return null
  }

  const growthByTier = describeCreatureGrowth({ buildings, built, monsters, flaggedDwellings })
  const standing = buildingsInEffect({ buildings, built })
  const plain = Object.keys(buildings).filter((id) => !buildings[id]?.upgrades)

  const cards = Array.from({ length: ARMY_SLOT_COUNT }, (_, index) => {
    const tier = index + 1
    const inTier = (id) => monsters?.[buildings[id]?.creature]?.tier === tier
    const builtId = standing.find(inTier)
    const buildingId = builtId ?? plain.find(inTier)
    if (!buildingId) return null

    const dwelling = buildings[buildingId]
    const { namePlural, name, attack, defense, damage, health, speed } = monsters[dwelling.creature]
    const growth = builtId
      ? growthByTier[index].growth
      : dwellingGrowth({ dwelling, buildings, built, monsters, flaggedDwellings })
    return {
      tier,
      buildingId,
      name: namePlural ?? name,
      dwelling: dwelling.name,
      available: builtId ? (available[index] ?? 0) : 0,
      stats: { attack, defense, damage, health, speed, growth },
      canRecruit: Boolean(builtId)
    }
  })

  return { name, level: fortLevelOf(built), cards: cards.filter(Boolean) }
}
