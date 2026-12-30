import { heroOwner, selectedHeroIdOf, viewingPlayer } from '../../state/queries.js'
import { borderGuardKey, playerHasKey } from '../border-guard.js'
import { joinCreatures } from '../creature-recruitment.js'
import { experienceWithLearning, MAX_SECONDARY_SKILLS } from '../secondary-skills.js'
import { hasSpellBook, maxLearnableSpellLevel } from '../spell-book.js'
import { getHeroSpellPoints } from '../spell-points.js'
import { heroById } from '../state/hero-details.js'
import { resourcesOf } from '../state/kingdoms.js'
import {
  foughtObjectGuards,
  hasAnyoneBeenInside,
  hasBeenInside,
  hasBoughtMapFromKind,
  objectGuards,
  visitableValues,
  wasVisitedThisWeek
} from '../state/map-objects.js'
import { canAfford } from '../treasury.js'
import {
  bankTreasure,
  describeLoot,
  isBank,
  rollBankArtifacts,
  startingBankGuards,
  strongestGuardsName
} from './banks.js'
import { ATTACKED_MESSAGE, contentsNotices } from './box-contents.js'
import {
  choicesOf,
  describePrice,
  fillText,
  fillValues,
  isVisitableObject,
  mapSoldBy,
  rollMissingValues,
  rollsPer,
  rollWeighted,
  visitableDefinition
} from './definitions.js'
import { completeQuest, questStatusText, visitQuestGiver } from './quests.js'
import {
  describeRewards,
  gainsOf,
  spellPointsAtPercentOfMax,
  withResourcesAsOneGain
} from './rewards.js'

function hasLastingBonusFrom(state, heroId, entityType) {
  const hero = state.heroDetails[heroId]
  return (
    (hero?.battleBonuses ?? []).some((bonus) => bonus.entityType === entityType) ||
    hero?.weekBonus?.entityType === entityType
  )
}

// Whether the hero may not take the object's rewards again yet.
const VISIT_LIMITS = Object.freeze({
  always: () => false,
  oncePerHero: ({ state, heroId, entity }) =>
    state.heroDetails[heroId]?.visitedBonusObjects.includes(entity.id) ?? false,
  // A hero can't take a bonus while one from an object of the same kind lasts.
  whileBonusLasts: ({ state, heroId, entity }) => hasLastingBonusFrom(state, heroId, entity.type),
  oncePerGame: ({ state, entity }) => hasAnyoneBeenInside(state, entity.id),
  oncePerPlayer: ({ state, heroId, entity, definitions }) =>
    playerHasKey(
      state,
      heroOwner(state, heroId),
      visitableDefinition(definitions, entity).key,
      definitions
    ),
  oncePerPlayerOfKind: ({ state, heroId, entity }) =>
    hasBoughtMapFromKind(state, entity.type, heroOwner(state, heroId)),
  oncePerPlayerEach: ({ state, heroId, entity }) =>
    hasBeenInside(state, entity.id, heroOwner(state, heroId)),
  oncePerWeek: ({ state, entity, entrance }) => wasVisitedThisWeek(state, entity.id, entrance),
  oncePerDayOfKind: ({ state, heroId, entity }) =>
    state.heroDetails[heroId]?.drankToday?.includes(entity.type) ?? false,
  untilHeroKnowsSpell: ({ state, heroId, values }) =>
    (state.heroDetails[heroId]?.spells ?? []).includes(values?.spell)
})

export const VISIT_LIMIT_NAMES = Object.freeze(Object.keys(VISIT_LIMITS))

const LIMITS_OF_EACH_HERO = Object.freeze(['oncePerHero', 'whileBonusLasts', 'oncePerDayOfKind'])

function hasUsed(definition, context) {
  return (VISIT_LIMITS[definition.visits] ?? VISIT_LIMITS.always)(context)
}

function diplomacyLevel(hero) {
  return hero.secondarySkills.find(({ skill }) => skill === 'DIPLOMACY')?.level
}

const REQUIREMENTS = Object.freeze({
  minimumHeroLevel: ({ level, withDiplomacy = {} }, { hero }) =>
    hero.level >= (withDiplomacy[diplomacyLevel(hero)] ?? level),
  lacksSecondarySkill: ({ skill }, { hero }) =>
    !hero.secondarySkills.some((known) => known.skill === skill),
  hasRoomForSecondarySkill: (_requirement, { hero }) =>
    hero.secondarySkills.length < MAX_SECONDARY_SKILLS,
  hasSpellBook: (_requirement, { hero }) => hasSpellBook(hero),
  canLearnSpellLevel: ({ level }, { hero }) => maxLearnableSpellLevel(hero) >= level,
  spellPointsBelow: ({ percentOfMax }, { hero, definitions }) =>
    getHeroSpellPoints({ entity: hero, definitions }).value <
    spellPointsAtPercentOfMax(hero, definitions, percentOfMax)
})

export const REQUIREMENT_TYPE_NAMES = Object.freeze(Object.keys(REQUIREMENTS))

function unmetRequirement(definition, context) {
  return (definition.requires ?? [])
    .map((requirement) => fillValues(requirement, context.values))
    .find((requirement) => !REQUIREMENTS[requirement.type]?.(requirement, context))
}

function costOf(definition, values) {
  return fillValues(definition.cost, values) ?? {}
}

const hasCost = (cost) => Object.keys(cost).length > 0

function canPay({ state, heroId, treasury }, cost) {
  return canAfford(treasury ?? resourcesOf(state, heroOwner(state, heroId)), cost)
}

function contextOf({ state, definitions, entity, heroId, random, treasury, entrance }) {
  const hero = heroById(state, heroId)
  if (!hero) {
    return null
  }
  const values = visitableValues(state, entity.id)
  return { state, definitions, entity, heroId, hero, values, random, treasury, entrance }
}

function everyVisitGains(definition, context) {
  return gainsOf(
    (definition.rewards ?? []).filter((reward) => reward.everyVisit),
    context
  )
}

function refusal(messageKey, gains = []) {
  return { outcome: 'refused', messageKey, gains, cost: {} }
}

// The values rolled for the week on its first visit that gives the object's rewards.
function withWeekValues(context) {
  const rolledValues = rollMissingValues({ ...context, per: 'week' })
  return { ...context, values: { ...context.values, ...rolledValues }, rolledValues }
}

function refusalOf(definition, visitContext) {
  if (hasUsed(definition, visitContext)) {
    return refusal('visited', everyVisitGains(definition, visitContext))
  }
  const unmet = unmetRequirement(definition, visitContext)
  if (unmet) {
    return refusal(unmet.message)
  }
  const cost = costOf(definition, visitContext.values)
  return hasCost(cost) && !canPay(visitContext, cost) ? refusal('tooPoor') : null
}

// An object with chances of what it holds rolls one of them on the visit.
function rolledChance(definition, random) {
  if (!definition.rewardChances) {
    return { rewards: [], messageKey: 'gives' }
  }
  const weighted = definition.rewardChances.map(({ chance, rewards, message = 'gives' }) => ({
    chance,
    value: { rewards, messageKey: message }
  }))
  return rollWeighted(weighted, random())
}

const asksEveryVisit = (definition) => definition.asksFirst === 'always'

function foundValues(gains, { hero, definitions }) {
  const found = gains.find((gain) => gain.type === 'artifact')
  const drowned = gains.find((gain) => gain.type === 'drownsCreatures')
  return {
    ...(found && { artifact: definitions?.artifacts?.[found.artifact]?.name ?? found.artifact }),
    ...(drowned && { experience: experienceWithLearning(hero, drowned.experience) })
  }
}

function decide(definition, visitContext) {
  if (isBank(definition) && hasUsed(definition, visitContext)) {
    return refusal(
      'visited',
      withoutLastingBonus(everyVisitGains(definition, visitContext), visitContext)
    )
  }
  if (asksEveryVisit(definition)) {
    return { outcome: 'question', messageKey: 'offer', gains: [], cost: {}, rolledValues: {} }
  }
  const refused = refusalOf(definition, visitContext)
  if (refused) {
    return refused
  }

  const cost = costOf(definition, visitContext.values)
  const context = withWeekValues(visitContext)
  const offer = { cost, rolledValues: context.rolledValues }
  if (definition.choices) {
    const choices = definition.choices.map((rewards) => gainsOf(rewards, context))
    return { ...offer, outcome: 'choice', messageKey: 'offer', choices, gains: [] }
  }
  const rolled = rolledChance(definition, context.random)
  const gains = withResourcesAsOneGain(
    gainsOf([...(definition.rewards ?? []), ...rolled.rewards], context)
  )
  if (definition.asksFirst && hasCost(cost)) {
    return { ...offer, outcome: 'question', messageKey: 'offer', gains }
  }
  return { ...offer, outcome: 'given', messageKey: rolled.messageKey, gains }
}

// A message can have its own wording when one of the gains is given, as 'gives.upgradeCreatures'.
function messageKeyFor(definition, messageKey, gains) {
  const specific = gains
    .map((gain) => `${messageKey}.${gain.type}`)
    .find((key) => definition.messages?.[key])
  return specific ?? messageKey
}

// What the hero's visit does: `refused` with only a message (and any rewards given on every
// visit), a `choice` of rewards or a yes/no `question` for the player, or the rewards `given`.
export function resolveVisit({ state, definitions, entity, heroId, random, entrance }) {
  const context = contextOf({ state, definitions, entity, heroId, random, entrance })
  if (!context) {
    return null
  }

  if (entity.kind === 'EVENT') {
    return eventAttacked(context) ?? setOff(context)
  }
  const definition = visitableDefinition(definitions, entity)
  if (definition.holdsQuest) {
    return { rolledValues: {}, visits: definition.visits, ...visitQuestGiver(context) }
  }
  const decision = decide(definition, context)
  const values = {
    ...context.values,
    ...decision.rolledValues,
    ...foundValues(decision.gains, context)
  }
  const key = messageKeyFor(definition, decision.messageKey, decision.gains)
  return {
    rolledValues: {},
    ...decision,
    message: fillText(definition.messages?.[key], definition, values, definitions),
    visits: definition.visits,
    asksEveryVisit: asksEveryVisit(definition)
  }
}

// A value the object shows only once a hero of `player`'s has been inside (in its status text)
// is `{ oneOf }` the values it could be until then.
function valuesSeenBy(context, definition, player) {
  if (!player || hasBeenInside(context.state, context.entity.id, player)) {
    return context
  }
  const hidden = rollsPer(definition, 'game')
    .filter(([name]) => definition.statusText?.includes(`{${name}}`))
    .map(([name, roll]) => [name, { oneOf: choicesOf(roll, context.definitions) }])
  return { ...context, values: { ...context.values, ...Object.fromEntries(hidden) } }
}

const givesSomething = ({ rewards, choices, rewardChances, holdsContents, bank }) =>
  Boolean(rewards || choices || rewardChances || holdsContents || bank)

// What a visit would offer the hero, without rolling anything: the choices of rewards, each
// as its gains, or none for an object with no choice; the rewards as the object's data has them,
// with the values known so far (to `seenBy`, when given), and the price; null when the hero would
// get nothing, or when `treasury` (the owner's resources by default) can't pay the price.
export function visitOffer({ state, definitions, entity, heroId, treasury, seenBy }) {
  const definition = visitableDefinition(definitions, entity)
  const known = contextOf({ state, definitions, entity, heroId, treasury })
  const context = known && valuesSeenBy(known, definition, seenBy)
  if (!context || !givesSomething(definition) || refusalOf(definition, context)) {
    return null
  }
  const filled = (rewards) => (rewards ?? []).map((reward) => fillValues(reward, context.values))
  return {
    choices: definition.choices?.map((rewards) => gainsOf(rewards, context)) ?? null,
    rewards: filled(definition.rewards),
    choiceRewards: definition.choices?.map(filled) ?? null,
    cost: costOf(definition, context.values)
  }
}

const rewardsBought = (definition) => definition.rewards ?? (mapSoldBy(definition) ? [] : null)

// The rewards for the choice the player picked, or for saying yes; null when the hero can't
// take them any more.
export function resolveAcceptedOffer({ state, definitions, entity, heroId, choice, random }) {
  const context = contextOf({ state, definitions, entity, heroId, random })
  if (!context) {
    return null
  }
  if (entity.kind === 'EVENT') {
    return { ...setOff(context, { saysMessage: false }), usesUp: true }
  }
  return acceptedFrom(visitableDefinition(definitions, entity), context, choice)
}

function acceptedFrom(definition, context, choice) {
  if (definition.holdsQuest) {
    return completeQuest(context)
  }
  if (isBank(definition)) {
    return bankAttacked(definition, context) ?? looted(definition, context)
  }
  if (definition.holdsContents) {
    return attacked(context) ?? opened(definition, context)
  }
  if (asksEveryVisit(definition)) {
    return searched(definition, context)
  }
  if (hasUsed(definition, context)) {
    return null
  }
  const cost = costOf(definition, context.values)
  const soldMap = mapSoldBy(definition)
  const rewards = choice === null ? rewardsBought(definition) : definition.choices?.[Number(choice)]
  if (!rewards || !canPay(context, cost)) {
    return null
  }
  return { cost, gains: gainsOf(rewards, context), visits: definition.visits, soldMap }
}

function withoutLastingBonus(gains, { state, heroId, entity }) {
  return hasLastingBonusFrom(state, heroId, entity.type)
    ? gains.filter((gain) => gain.type !== 'battleBonus')
    : gains
}

// What saying yes to an object that asks on every visit gives; the message shows only what was
// found, or the rewards given on every visit when nothing was. A rolled reward the hero can't
// take (an artifact with a full backpack) leaves the object as it was for the next hero.
function searched(definition, context) {
  const used = hasUsed(definition, context)
  const rolled = used
    ? { rewards: [], messageKey: 'visited' }
    : rolledChance(definition, context.random)
  const rolledGains = gainsOf(rolled.rewards, context)
  const gains = withoutLastingBonus(
    [...everyVisitGains(definition, context), ...rolledGains],
    context
  )
  const key = messageKeyFor(definition, rolled.messageKey, gains)
  const values = { ...context.values, ...foundValues(gains, context) }
  return {
    cost: {},
    gains,
    visits: definition.visits,
    usesUp: !used && rolledGains.length === rolled.rewards.length,
    shownGains: rolledGains.length > 0 ? rolledGains : gains,
    message: fillText(definition.messages?.[key], definition, values, context.definitions)
  }
}

// A box with guards left is fought for first; it opens once they are beaten.
function attacked({ state, entity }) {
  const guards = objectGuards(state, entity.id)
  if (guards.length === 0) {
    return null
  }
  return { outcome: 'attacked', guards, message: ATTACKED_MESSAGE }
}

function eventAttacked(context) {
  const attack = attacked(context)
  return attack && { ...attack, message: context.entity.message ?? attack.message }
}

export function bankGuardsLeft({ state, definitions, entity }) {
  const definition = visitableDefinition(definitions, entity)
  return (
    foughtObjectGuards(state, entity.id) ??
    startingBankGuards(definition, visitableValues(state, entity.id), definitions)
  )
}

// A bank's guards fight as soon as the hero says yes.
function bankAttacked(_definition, context) {
  const guards = bankGuardsLeft(context)
  return guards.length > 0 ? { outcome: 'attacked', guards, fightsAtOnce: true } : null
}

function joiningCreatures(heroArmy, creatures) {
  const { army, joined } = joinCreatures(heroArmy, creatures)
  return joined.length > 0 ? [{ type: 'creatures', army, joined }] : []
}

// The beaten bank gives its treasure once; the message names the guards by their strongest stack.
function looted(definition, context) {
  if (hasUsed(definition, context)) {
    return null
  }
  const { values, definitions, hero } = context
  const rolled = bankTreasure(definition, values)
  const treasure = { ...rolled, artifacts: rollBankArtifacts(rolled.artifacts, context) }
  const gains = [
    { type: 'resources', resources: treasure.resources },
    ...joiningCreatures(hero.army, treasure.creatures),
    ...treasure.artifacts.map((artifact) => ({ type: 'artifact', artifact }))
  ]
  const found = {
    ...values,
    guards: strongestGuardsName(startingBankGuards(definition, values, definitions), definitions),
    loot: describeLoot(treasure, definitions)
  }
  return {
    cost: {},
    gains,
    visits: definition.visits,
    usesUp: true,
    message: fillText(definition.messages?.gives, definition, found, definitions)
  }
}

function contentsNoticesOf(context) {
  const { state, heroId, entity } = context
  return contentsNotices(entity.contents, context, resourcesOf(state, heroOwner(state, heroId)))
}

// What opening an object that holds what the map put in it gives: each group of what it holds
// comes with its own message, and the object is gone.
function opened(definition, context) {
  const found = contentsNoticesOf(context)
  const notices = found.length > 0 ? found : [{ message: definition.messages?.empty, gains: [] }]
  return {
    cost: {},
    gains: notices.flatMap(({ gains }) => gains),
    visits: definition.visits,
    usesUp: true,
    removesEntity: true,
    notices
  }
}

// An event tile says its own message first, unless its guards came after it, then what it gives.
function setOff(context, { saysMessage = true } = {}) {
  const message = saysMessage && context.entity.message
  const found = contentsNoticesOf(context)
  return {
    outcome: 'given',
    rolledValues: {},
    cost: {},
    gains: found.flatMap(({ gains }) => gains),
    notices: [...(message ? [{ message, gains: [] }] : []), ...found]
  }
}

// The popup's lines on what the object gives: its own description, or each reward's with its
// price ('+1 level for 2000 gold'). An object that offers a choice has its own line, or none.
export function describeVisitableObject(definitions, entity, values = {}) {
  const definition = visitableDefinition(definitions, entity)
  if (definition.description || definition.choices) {
    return definition.description ? [definition.description] : []
  }

  const lines = describeRewards(definition.rewards)
  const priceText = describePrice(definitions, costOf(definition, values))
  if (!priceText || lines.length === 0) {
    return lines
  }
  return [...lines.slice(0, -1), `${lines.at(-1)} for ${priceText}`]
}

function statusTextOf(state, entity, definition, definitions) {
  if (!hasBeenInside(state, entity.id, viewingPlayer(state))) {
    return definition.unseenStatusText ?? null
  }
  const values = visitableValues(state, entity.id)
  const heroId = selectedHeroIdOf(state, viewingPlayer(state))
  if (
    definition.usedStatusText &&
    heroId &&
    hasUsed(definition, { state, heroId, entity, values })
  ) {
    return definition.usedStatusText
  }
  return fillText(definition.statusText, definition, values, definitions)
}

const VISITED_BY_PLAYER = Object.freeze({
  oncePerGame: ({ state, player, entity }) => hasBeenInside(state, entity.id, player),
  oncePerPlayer: ({ state, player, definition, definitions }) =>
    playerHasKey(state, player, definition.key, definitions),
  oncePerPlayerOfKind: ({ state, player, entity }) =>
    hasBoughtMapFromKind(state, entity.type, player),
  oncePerPlayerEach: ({ state, player, entity }) => hasBeenInside(state, entity.id, player)
})

const visitedLabel = (visited) => (visited ? '(Visited)' : '(Not visited)')

// What the status bar and popup add to the object's name: whether the player's selected hero
// has used it, or the object's own text once a hero of the player has been inside.
export function visitedText(state, entity, definitions) {
  if (entity?.kind === 'BORDER_GUARD') {
    const key = borderGuardKey(entity, definitions)
    return visitedLabel(playerHasKey(state, viewingPlayer(state), key, definitions))
  }
  if (!isVisitableObject(entity)) {
    return null
  }

  const definition = visitableDefinition(definitions, entity)
  if (definition.holdsQuest) {
    return questStatusText(state, entity, definitions)
  }
  if (definition.statusText) {
    return statusTextOf(state, entity, definition, definitions)
  }
  const player = viewingPlayer(state)
  const visitedByPlayer = VISITED_BY_PLAYER[definition.visits]
  if (visitedByPlayer) {
    return visitedLabel(visitedByPlayer({ state, player, entity, definition, definitions }))
  }
  const heroId = selectedHeroIdOf(state, player)
  if (!heroId || !LIMITS_OF_EACH_HERO.includes(definition.visits)) {
    return null
  }
  return visitedLabel(hasUsed(definition, { state, heroId, entity }))
}
