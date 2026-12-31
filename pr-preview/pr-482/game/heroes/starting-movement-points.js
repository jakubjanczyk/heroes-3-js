import { DEFAULT_PLAYER } from '../state/core-slices.js'
import {
  artifactLandMovementPoints,
  artifactSeaMovementPoints,
  startingArtifacts
} from './artifacts.js'
import {
  fullMovementPoints,
  fullMovementPointsAtSea,
  kingdomSeaMovementPoints
} from './movement-points.js'
import { heroStartingSecondarySkills, kingdomBonusesOfPlayer } from './state/hero-details.js'
import { lighthousesSlice } from './state/map-objects.js'
import { townsSlice } from './state/towns.js'

function startingSeaPoints(hero, artifacts, definitions, scenario) {
  const world = { scenario, definitions }
  const kingdoms = {
    towns: townsSlice.initial(world),
    lighthouses: lighthousesSlice.initial(world)
  }
  return (
    artifactSeaMovementPoints(artifacts, definitions) +
    kingdomSeaMovementPoints(kingdomBonusesOfPlayer(kingdoms, hero.owner ?? DEFAULT_PLAYER))
  )
}

export function startingMovementPoints(hero, definitions, { isAboard = false, scenario } = {}) {
  const skilledHero = {
    ...hero,
    secondarySkills: heroStartingSecondarySkills(hero, definitions)
  }
  const artifacts = startingArtifacts(hero.artifacts, definitions)
  const max = isAboard
    ? fullMovementPointsAtSea(skilledHero, definitions)
    : fullMovementPoints(skilledHero, definitions)
  const bonusPoints = isAboard
    ? startingSeaPoints(hero, artifacts, definitions, scenario)
    : artifactLandMovementPoints(artifacts, definitions)
  return { value: max + bonusPoints, max }
}
