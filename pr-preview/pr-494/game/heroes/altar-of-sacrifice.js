import { ARTIFACT_SLOTS, artifactDefinition, isWarMachine, takeArtifact } from './artifacts.js'
import { experienceWithLearning } from './secondary-skills.js'

export const ALTAR_CAPACITY = 22

const EXPERIENCE_BY_CLASS = Object.freeze({ TREASURE: 1000, MINOR: 1500, MAJOR: 3000, RELIC: 6000 })

function alignmentOf(hero, definitions) {
  const town = definitions.heroClasses?.[hero.heroClass]?.town
  return definitions.factions?.[town]?.alignment
}

export const maySacrificeArtifacts = (hero, definitions) =>
  alignmentOf(hero, definitions) !== 'evil'

export const maySacrificeCreatures = (hero, definitions) =>
  ['evil', 'neutral'].includes(alignmentOf(hero, definitions))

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

const creatureExperience = ({ aiValue = 0 }) => 5 * Math.floor(aiValue / 40)

// The experience of one creature is without Learning, which is added to the whole sacrifice.
export function creaturesForAltar(hero, definitions) {
  return hero.army.map((stack) => {
    const definition = stack && definitions.monsters?.[stack.creature]
    return definition
      ? {
          name: definition.namePlural ?? definition.name,
          count: stack.count,
          experience: creatureExperience(definition)
        }
      : null
  })
}

const sum = (numbers) => numbers.reduce((total, number) => total + number, 0)

export const altarExperience = (stacks, counts) =>
  sum(stacks.map((stack, slot) => (stack?.experience ?? 0) * counts[slot]))

const creaturesLeft = (stacks, counts) =>
  sum(stacks.map((stack, slot) => (stack?.count ?? 0) - counts[slot]))

export function mostOnAltar(stacks, counts, slot) {
  const { count } = stacks[slot]
  const leftInOtherSlots = creaturesLeft(stacks, counts) - (count - counts[slot])
  return leftInOtherSlots > 0 ? count : count - 1
}

export function allButOneOnAltar(stacks, counts) {
  const keepingOne = stacks.findIndex((stack, slot) => stack && counts[slot] < stack.count)
  return stacks.map((stack, slot) => (stack?.count ?? 0) - (slot === keepingOne ? 1 : 0))
}

export function sacrificeCreatures(hero, counts, definitions) {
  const stacks = creaturesForAltar(hero, definitions)
  const areCountsAllowed = stacks.every(
    (stack, slot) =>
      Number.isInteger(counts[slot]) && counts[slot] >= 0 && counts[slot] <= (stack?.count ?? 0)
  )
  if (!areCountsAllowed || creaturesLeft(stacks, counts) === 0) {
    return null
  }
  const experience = altarExperience(stacks, counts)
  const army = hero.army.map((stack, slot) =>
    stack && stack.count > counts[slot] ? { ...stack, count: stack.count - counts[slot] } : null
  )
  return experience > 0 ? { army, experience } : null
}
