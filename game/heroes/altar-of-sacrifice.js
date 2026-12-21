import { ARTIFACT_SLOTS, artifactDefinition, isWarMachine, takeArtifact } from './artifacts.js'
import { experienceWithLearning } from './secondary-skills.js'

export const ALTAR_CAPACITY = 22

const EXPERIENCE_BY_CLASS = Object.freeze({ TREASURE: 1000, MINOR: 1500, MAJOR: 3000, RELIC: 6000 })

export function maySacrificeArtifacts(hero, definitions) {
  const town = definitions.heroClasses?.[hero.heroClass]?.town
  return definitions.factions?.[town]?.alignment !== 'evil'
}

const baseExperienceOf = (artifactId, definitions) =>
  EXPERIENCE_BY_CLASS[artifactDefinition(artifactId, definitions)?.class] ?? null

// An artifact that can't be sacrificed, such as a spell scroll, has no `experience`.
export function artifactsForAltar(hero, definitions) {
  const { worn, backpack } = hero.artifacts
  return [
    ...ARTIFACT_SLOTS.map(({ id }) => ({ place: { slot: id }, artifactId: worn[id] })),
    ...backpack.map((artifactId, index) => ({ place: { backpack: index }, artifactId }))
  ]
    .filter(({ artifactId }) => artifactId && !isWarMachine(artifactId, definitions))
    .map(({ place, artifactId }) => {
      const { name, description } = artifactDefinition(artifactId, definitions)
      const base = baseExperienceOf(artifactId, definitions)
      return {
        place,
        artifactId,
        name,
        description,
        experience: base && experienceWithLearning(hero, base)
      }
    })
}

const isSamePlace = (one, other) => one.slot === other.slot && one.backpack === other.backpack

// The experience is without Learning, which the hero's experience gain adds.
export function sacrificeArtifacts(hero, places, definitions) {
  const sacrificed = artifactsForAltar(hero, definitions).filter(({ place }) =>
    places.some((candidate) => isSamePlace(candidate, place))
  )
  const isAllowed =
    sacrificed.length > 0 &&
    sacrificed.length <= ALTAR_CAPACITY &&
    sacrificed.every(({ experience }) => experience)
  if (!isAllowed || hero.artifacts.held) {
    return null
  }
  // From the last backpack frame back, so the frames still to be emptied keep their numbers.
  const artifacts = sacrificed.reduceRight(
    (left, { place }) => ({ ...takeArtifact(left, place, definitions), held: null }),
    hero.artifacts
  )
  const experience = sacrificed.reduce(
    (total, { artifactId }) => total + baseExperienceOf(artifactId, definitions),
    0
  )
  return { artifacts, experience }
}
