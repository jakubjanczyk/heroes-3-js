import { artifactLandMovementPoints, startingArtifacts } from './artifacts.js'
import { fullMovementPoints } from './movement-points.js'
import { heroStartingSecondarySkills } from './state/hero-details.js'

export function startingMovementPoints(hero, definitions) {
  const max = fullMovementPoints(
    { ...hero, secondarySkills: heroStartingSecondarySkills(hero, definitions) },
    definitions
  )
  const artifacts = startingArtifacts(hero.artifacts, definitions)
  return { value: max + artifactLandMovementPoints(artifacts, definitions), max }
}
