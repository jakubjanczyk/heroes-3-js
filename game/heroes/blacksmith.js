import { artifactDefinition } from './artifacts.js'
import { describeRecruit } from './creature-recruitment.js'

export const ONLY_VISITING_HEROES = 'Only visiting heroes may use the Blacksmith.'

export const warMachineSoldBy = (building) => building?.warMachine ?? null

const hasWarMachine = (hero, artifactId) =>
  Object.values(hero?.artifacts?.worn ?? {}).includes(artifactId)

function describeWarMachine({ artifactId, hero, definitions, treasury }) {
  const artifact = artifactDefinition(artifactId, definitions)
  const available = hasWarMachine(hero, artifactId) ? 0 : 1
  const recruit = describeRecruit({
    creature: artifact.creature,
    monsters: definitions.monsters,
    resources: definitions.resources,
    available,
    treasury
  })
  return { ...recruit, available, creature: artifactId, name: artifact.name }
}

export function describeWarMachineOffer({ artifactIds, hero, definitions, treasury }) {
  const recruits = artifactIds.map((artifactId) =>
    describeWarMachine({ artifactId, hero, definitions, treasury })
  )
  return { available: recruits[0].available, recruits }
}

export const warMachineCost = (artifactId, definitions) =>
  definitions.monsters[artifactDefinition(artifactId, definitions).creature].cost ?? {}
