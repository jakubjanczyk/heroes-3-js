import { describeSecondarySkill } from '../secondary-skills.js'
import { TOWN_BUILDING_KIND, townBuildingVisit } from '../town-visit-bonuses.js'

const DEFINITIONS_KEY_BY_KIND = Object.freeze({
  BONUS_OBJECT: 'bonusObjects',
  EVENT: 'events',
  RESOURCE_GENERATOR: 'resourceGenerators'
})

const PLACEHOLDER = /^\{(\w+)\}$/
const PLACEHOLDERS_IN_TEXT = /\{(\w+)\}/g

export function isVisitableObject(entity) {
  return Boolean(DEFINITIONS_KEY_BY_KIND[entity?.kind])
}

export function visitableDefinition(definitions, { kind, type, townType, buildingId } = {}) {
  if (kind === TOWN_BUILDING_KIND) {
    return townBuildingVisit(definitions, townType, buildingId) ?? {}
  }
  return definitions?.[DEFINITIONS_KEY_BY_KIND[kind]]?.[type] ?? {}
}

export const mapSoldBy = (definition) => definition.reveals?.terrain ?? null

export function revealCentres(scenario, definitions, entity) {
  const definition = visitableDefinition(definitions, entity)
  const { reveals } = definition
  if (!reveals || mapSoldBy(definition)) {
    return []
  }
  return reveals.around
    ? scenario.entities.filter(({ type }) => type === reveals.around).map(({ tile }) => tile)
    : [entity.tile]
}

export function visitableFootprint(definitions, entity) {
  return visitableDefinition(definitions, entity).footprint ?? []
}

export function visitableEntrances(definitions, entity) {
  return visitableDefinition(definitions, entity).entrances ?? []
}

// Which of the object's further entrances is at `tile`, or null for its own tile.
export function entranceAt(definitions, entity, tile) {
  if (!tile || !entity?.tile) {
    return null
  }
  const offset = { x: tile.x - entity.tile.x, y: tile.y - entity.tile.y }
  return (
    visitableEntrances(definitions, entity).find(({ x, y }) => x === offset.x && y === offset.y) ??
    null
  )
}

// A '2000 gold' price in the words of the messages, or null when it costs nothing.
export function describePrice(definitions, cost = {}) {
  const [resourceType, amount] = Object.entries(cost ?? {})[0] ?? []
  if (!resourceType) {
    return null
  }

  const name = definitions?.resources?.[resourceType]?.name ?? resourceType
  return `${amount} ${name.toLowerCase()}`
}

// A '{price}' in the object's data stands for the value it rolled under that name.
export function fillValues(spec, values) {
  if (typeof spec === 'string') {
    const [, name] = spec.match(PLACEHOLDER) ?? []
    return name ? values[name] : spec
  }
  if (Array.isArray(spec)) {
    return spec.map((item) => fillValues(item, values))
  }
  if (spec && typeof spec === 'object') {
    return Object.fromEntries(
      Object.entries(spec).map(([key, value]) => [key, fillValues(value, values)])
    )
  }
  return spec
}

const VALUE_TEXT_BY_KIND = Object.freeze({
  resources: (value, definitions) => describePrice(definitions, value),
  secondarySkill: (skill, definitions) => describeSecondarySkill({ skill }, definitions).name,
  spell: (spell, definitions) => definitions?.spells?.[spell]?.name ?? spell,
  number: (value) => String(value)
})

function describeValue(definition, name, values, definitions) {
  const value = values[name]
  if (value === undefined || value === null) {
    return null
  }
  const describe = VALUE_TEXT_BY_KIND[definition.rolls?.[name]?.as] ?? VALUE_TEXT_BY_KIND.number
  return describe(value, definitions)
}

// The text with each '{name}' replaced by the rolled value in words, or null while one of them
// is not rolled yet.
export function fillText(text, definition, values, definitions) {
  if (!text) {
    return null
  }

  let complete = true
  const filled = text.replace(PLACEHOLDERS_IN_TEXT, (_placeholder, name) => {
    const described = describeValue(definition, name, values, definitions)
    complete &&= described !== null
    return described ?? ''
  })
  return complete ? filled : null
}

export function rollWeighted(weighted, roll) {
  let threshold = 0
  for (const { chance, value } of weighted) {
    threshold += chance
    if (roll * 100 < threshold) {
      return value
    }
  }
  return weighted.at(-1)?.value
}

export function choicesOf(roll, definitions) {
  if (roll.as === 'secondarySkill') {
    const except = roll.except ?? []
    return Object.keys(definitions?.secondarySkills ?? {}).filter(
      (skill) => !except.includes(skill)
    )
  }
  if (roll.as === 'spell') {
    return Object.entries(definitions?.spells ?? {})
      .filter(([, spell]) => spell.level === roll.level && !spell.special)
      .map(([id]) => id)
  }
  return roll.anyOf ?? []
}

function rollValue(roll, definitions, random) {
  if (roll.weighted) {
    return rollWeighted(roll.weighted, random())
  }
  const choices = choicesOf(roll, definitions)
  return choices[Math.floor(random() * choices.length)] ?? null
}

export function rollsPer(definition, per) {
  return Object.entries(definition.rolls ?? {}).filter(([, roll]) => roll.per === per)
}

// The values of the object that are rolled `per` game or week and not known yet.
export function rollMissingValues({ definitions, entity, values, per, random }) {
  return Object.fromEntries(
    rollsPer(visitableDefinition(definitions, entity), per)
      .filter(([name]) => values[name] === undefined || values[name] === null)
      .map(([name, roll]) => [name, rollValue(roll, definitions, random)])
  )
}

// A scenario can set the values rolled once per game, such as a Witch Hut's `skill`.
export function scenarioValues(definitions, entity) {
  return Object.fromEntries(
    rollsPer(visitableDefinition(definitions, entity), 'game')
      .filter(([name]) => entity[name] !== undefined && entity[name] !== null)
      .map(([name]) => [name, entity[name]])
  )
}
