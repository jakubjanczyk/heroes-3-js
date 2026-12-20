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

// Five stacks of the bank's creature at its level's count; the third is the upgraded creature
// when the bank rolled it.
export function startingBankGuards(definition, values, definitions) {
  const { creature } = definition.bank
  const { count } = bankLevel(definition, values)
  const upgrade = definitions?.monsters?.[creature]?.upgradesTo
  return Array.from({ length: GUARD_STACKS }, (_, index) => ({
    creature: values.upgraded && upgrade && index === UPGRADED_STACK ? upgrade : creature,
    count
  }))
}

export function bankTreasure(definition, values) {
  const { resources = {}, creatures = [] } = bankLevel(definition, values)
  return { resources, creatures }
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

export function describeLoot({ resources, creatures }, definitions) {
  const resourceNames = RESOURCE_ORDER.filter((resourceType) => resources[resourceType] > 0).map(
    (resourceType) =>
      `${resources[resourceType]} ${definitions?.resources?.[resourceType]?.name ?? resourceType}`
  )
  return [
    ...resourceNames,
    ...creatures.map((stack) => describeCreatures(stack, definitions))
  ].join(', ')
}
