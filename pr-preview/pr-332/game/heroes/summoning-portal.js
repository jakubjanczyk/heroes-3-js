import { flaggedDwellingCountsByCreature } from './map-dwellings.js'

export const NOTHING_TO_SUMMON =
  'An external creature dwelling must be flagged to summon creatures through the portal.'

export function hasSummoningPortal({ buildings, built }) {
  return [...built].some((buildingId) => buildings[buildingId]?.summoningPortal)
}

// Each creature of the owner's flagged dwellings has the same chance, however many of its
// dwellings fly the flag.
export function rollSummoningPortal({ dwellings, player, definitions, isPlague, random }) {
  const creatures = Object.keys(flaggedDwellingCountsByCreature(dwellings, player, definitions))
  if (creatures.length === 0) {
    return null
  }
  const creature =
    creatures[Math.min(creatures.length - 1, Math.floor(random() * creatures.length))]
  const growth = definitions.monsters[creature].growth
  return { creature, count: isPlague ? Math.max(1, Math.floor(growth / 2)) : growth }
}
