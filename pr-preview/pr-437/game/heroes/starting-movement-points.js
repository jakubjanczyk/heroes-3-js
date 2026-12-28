import {
  artifactLandMovementPoints,
  artifactSeaMovementPoints,
  startingArtifacts
} from './artifacts.js'
import { fullMovementPoints, fullMovementPointsAtSea } from './movement-points.js'
import { heroStartingSecondarySkills } from './state/hero-details.js'

export function startingMovementPoints(hero, definitions, { isAboard = false } = {}) {
  const skilledHero = {
    ...hero,
    secondarySkills: heroStartingSecondarySkills(hero, definitions)
  }
  const artifacts = startingArtifacts(hero.artifacts, definitions)
  const max = isAboard
    ? fullMovementPointsAtSea(skilledHero, definitions)
    : fullMovementPoints(skilledHero, definitions)
  const artifactPoints = isAboard ? artifactSeaMovementPoints : artifactLandMovementPoints
  return { value: max + artifactPoints(artifacts, definitions), max }
}
