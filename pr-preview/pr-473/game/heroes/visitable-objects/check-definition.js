import { mapSoldBy } from './definitions.js'
import { QUEST_KIND_NAMES } from './quests.js'
import { REWARD_TYPE_NAMES } from './rewards.js'
import { REQUIREMENT_TYPE_NAMES, VISIT_LIMIT_NAMES } from './visits.js'

const PLACEHOLDERS = /\{(\w+)\}/g
const ROLL_PERIODS = Object.freeze(['game', 'week'])

function allRewards(definition) {
  return [
    ...(definition.rewards ?? []),
    ...(definition.choices ?? []).flat(),
    ...(definition.rewardChances ?? []).flatMap(({ rewards }) => rewards)
  ]
}

// The messages a visit can show, given what the object does.
function neededMessages(definition) {
  if (definition.holdsQuest) {
    return []
  }
  if (definition.holdsContents) {
    return ['offer', 'empty']
  }
  const asks =
    definition.choices ||
    (definition.asksFirst && definition.cost) ||
    definition.asksFirst === 'always'
  return [
    definition.visits === 'always' ? null : 'visited',
    definition.choices || mapSoldBy(definition) ? null : 'gives',
    asks ? 'offer' : null,
    definition.cost ? 'tooPoor' : null,
    ...(definition.requires ?? []).map(({ message }) => message),
    ...(definition.rewardChances ?? []).map(({ message }) => message)
  ].filter(Boolean)
}

const QUEST_TEXTS = Object.freeze(['quest', 'progress', 'complete', 'rollover'])

function missingQuestTexts({ holdsQuest, timeLimit, quests = [] }) {
  if (!holdsQuest) {
    return []
  }
  if (quests.length === 0) {
    return ['it has no quest texts']
  }
  return [
    ...(timeLimit ? [] : ['its "timeLimit" text is missing']),
    ...quests.flatMap((texts, variant) =>
      QUEST_KIND_NAMES.flatMap((kind) =>
        QUEST_TEXTS.filter((key) => !texts[kind]?.[key]).map(
          (key) => `quest text "${kind}.${key}" of variant ${variant} is missing`
        )
      )
    )
  ]
}

// '{artifact}' is the artifact the visit found, '{experience}' what the drowned creatures bring,
// '{hero}' the hero who opened what the map filled.
const isFoundValue = (definition, placeholder) =>
  (['guards', 'loot'].includes(placeholder) && Boolean(definition.bank)) ||
  (placeholder === 'artifact' && allRewards(definition).some(({ type }) => type === 'artifact')) ||
  (placeholder === 'experience' &&
    allRewards(definition).some(({ type }) => type === 'drownsCreatures')) ||
  (['wanted', 'region', 'days'].includes(placeholder) && Boolean(definition.holdsQuest)) ||
  (['hero', 'creatures'].includes(placeholder) && definition.holdsContents)

function placeholdersIn(definition) {
  const { name, ...rest } = definition
  return [...JSON.stringify(rest).matchAll(PLACEHOLDERS)].map(([, placeholder]) => placeholder)
}

// What is wrong with a bonus object's or resource generator's data, as sentences; none when it
// can be visited as it is.
export function definitionProblems(definition) {
  const rolls = definition.rolls ?? {}
  return [
    ...(definition.name ? [] : ['it has no name']),
    ...(definition.bank && !definition.bank.levels?.length ? ['its bank has no levels'] : []),
    ...(VISIT_LIMIT_NAMES.includes(definition.visits)
      ? []
      : [`"visits" is "${definition.visits}", not one of ${VISIT_LIMIT_NAMES.join(', ')}`]),
    ...allRewards(definition)
      .filter(({ type }) => !REWARD_TYPE_NAMES.includes(type))
      .map(({ type }) => `reward type "${type}" is unknown`),
    ...(definition.requires ?? [])
      .filter(({ type }) => !REQUIREMENT_TYPE_NAMES.includes(type))
      .map(({ type }) => `requirement type "${type}" is unknown`),
    ...neededMessages(definition)
      .filter((key) => !definition.messages?.[key])
      .map((key) => `message "${key}" is missing`),
    ...missingQuestTexts(definition),
    ...Object.entries(rolls)
      .filter(([, roll]) => !ROLL_PERIODS.includes(roll.per))
      .map(([rollName]) => `roll "${rollName}" is not rolled per game or week`),
    ...[...new Set(placeholdersIn(definition))]
      .filter((placeholder) => !rolls[placeholder] && !isFoundValue(definition, placeholder))
      .map((placeholder) => `"{${placeholder}}" is not one of its rolls`)
  ]
}
