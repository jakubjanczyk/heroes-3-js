import { BACKPACK_CAPACITY } from '../artifacts.js'
import { describeStack } from '../hero-army.js'

export const BATTLE_DEFENDER_BANK_GUARDS = 'bankGuards'

const GUARD_STACKS = 5
const UPGRADED_STACK = 2

const RESOURCE_ORDER = Object.freeze([
  'WOOD_PILE',
  'MERCURY_PILE',
  'ORE_PILE',
  'SULFUR_PILE',
  'CRYSTAL_PILE',
  'GEMS_PILE',
  'GOLD_PILE'
])

export const isBank = (definition) => Boolean(definition?.bank)

function bankLevel(definition, values) {
  const { levels } = definition.bank
  return levels[(values.level ?? 1) - 1] ?? levels[0]
}

// Five stacks of the bank's creature at its level's count, the third the upgraded creature when
// the bank rolled it; a level that lists its stacks fights those, never upgraded.
export function startingBankGuards(definition, values, definitions) {
  const { creature } = definition.bank
  const { count, guards } = bankLevel(definition, values)
  if (guards) {
    return guards.map((stack) => ({ ...stack }))
  }
  const upgrade = definitions?.monsters?.[creature]?.upgradesTo
  return Array.from({ length: GUARD_STACKS }, (_, index) => ({
    creature: values.upgraded && upgrade && index === UPGRADED_STACK ? upgrade : creature,
    count
  }))
}

export function bankTreasure(definition, values) {
  const { resources = {}, creatures = [], artifacts = [] } = bankLevel(definition, values)
  return { resources, creatures, artifacts }
}

const aiValueOf = ({ creature }, definitions) => definitions?.monsters?.[creature]?.aiValue ?? 0

export function strongestGuardsName(guards, definitions) {
  const strongest = guards.reduce((best, stack) =>
    aiValueOf(stack, definitions) > aiValueOf(best, definitions) ? stack : best
  )
  return describeStack(strongest, definitions).name
}

function describeCreatures({ creature, count }, definitions) {
  const monster = definitions?.monsters?.[creature]
  return `${count} ${(count === 1 ? monster?.name : monster?.namePlural) ?? creature}`
}

export function describeLoot({ resources, creatures, artifacts = [] }, definitions) {
  const resourceNames = RESOURCE_ORDER.filter((resourceType) => resources[resourceType] > 0).map(
    (resourceType) =>
      `${resources[resourceType]} ${definitions?.resources?.[resourceType]?.name ?? resourceType}`
  )
  return [
    ...resourceNames,
    ...creatures.map((stack) => describeCreatures(stack, definitions)),
    ...artifacts.map((artifact) => definitions?.artifacts?.[artifact]?.name ?? artifact)
  ].join(', ')
}

function rollArtifactOfClass(artifactClass, taken, definitions, random) {
  const artifacts = Object.entries(definitions?.artifacts ?? {})
    .filter(
      ([artifactId, artifact]) => artifact.class === artifactClass && !taken.includes(artifactId)
    )
    .map(([artifactId]) => artifactId)
  return artifacts[Math.floor(random() * artifacts.length)]
}

// One artifact of each class the level lists, none twice, as many as the backpack has room for.
export function rollBankArtifacts(classes, { definitions, random, hero }) {
  const room = BACKPACK_CAPACITY - (hero.artifacts?.backpack?.length ?? 0)
  return classes.slice(0, Math.max(room, 0)).reduce((taken, artifactClass) => {
    const artifact = rollArtifactOfClass(artifactClass, taken, definitions, random)
    return artifact ? [...taken, artifact] : taken
  }, [])
}
