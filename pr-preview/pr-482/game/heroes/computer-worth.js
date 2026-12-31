import { heroMovementPoints, heroOwner } from '../state/queries.js'
import { artifactDefinition, carriesGrail } from './artifacts.js'
import { computerChoiceAt } from './computer-choices.js'
import { GRAIL_SPOT, isObelisk } from './computer-grail.js'
import { dwellingRecruitCount, stacksLedOutOfTown } from './computer-recruiting.js'
import { fightingStrength, magicStrength } from './computer-strength.js'
import { recruitableCreaturesByTier, weeklyGrowthByTier } from './creature-recruitment.js'
import { experienceToNextLevel } from './hero-experience.js'
import {
  MOVEMENT_INTERACTION_KIND_ARTIFACT_PICK_UP,
  MOVEMENT_INTERACTION_KIND_BONUS_OBJECT_VISIT,
  MOVEMENT_INTERACTION_KIND_DWELLING_VISIT,
  MOVEMENT_INTERACTION_KIND_GARRISON_ATTACK,
  MOVEMENT_INTERACTION_KIND_HERO_MEET,
  MOVEMENT_INTERACTION_KIND_LIGHTHOUSE_VISIT,
  MOVEMENT_INTERACTION_KIND_MINE_ENTER,
  MOVEMENT_INTERACTION_KIND_MONSTER_COMBAT,
  MOVEMENT_INTERACTION_KIND_RESOURCE_COLLECT,
  MOVEMENT_INTERACTION_KIND_RESOURCE_GENERATOR_VISIT,
  MOVEMENT_INTERACTION_KIND_SHIPYARD_VISIT,
  MOVEMENT_INTERACTION_KIND_TOWN_VISIT,
  MOVEMENT_INTERACTION_KIND_TREASURE_CHEST_OPEN
} from './interaction-kinds.js'
import { dwellingCreature } from './map-dwellings.js'
import { incomeOfMine } from './mine-income.js'
import { getArmyStrength } from './monster-stacks.js'
import { PRIMARY_SKILLS } from './primary-skills.js'
import { heroById } from './state/hero-details.js'
import {
  dwellingOwner,
  garrisonCreatures,
  mineOwner,
  monsterCount,
  treasureChestContents
} from './state/map-objects.js'
import { builtIn, townOwner, townType } from './state/towns.js'
import { townBuildingsCatalogue } from './town-buildings.js'
import { GRAIL_BUILDING } from './town-grail.js'
import { dailyIncomeOfTown } from './town-income.js'
import { openChest } from './treasure-chest.js'
import { bonusOnTheDay, spellPointsAtPercentOfMax } from './visitable-objects/rewards.js'
import { visitOffer } from './visitable-objects/visits.js'

// An income is worth this many days of it.
const INCOME_DAYS = 5
const HERO_ELIMINATION_WORTH = 1250
const ENEMY_ARMY_COST_SHARE = 0.2
const DEFEATED_HERO_EXPERIENCE = 500
const PRIMARY_SKILL_POINT_WORTH = 1000
const MORALE_OR_LUCK_POINT_WORTH = 250
const DAY_OF_MOVEMENT_WORTH = 1000
// What an unopened chest is worth: the middle tier's experience.
const UNKNOWN_CHEST_WORTH = 1000
const OBELISK_WORTH = 5000
const GRAIL_WORTH = 25000
const SHIPYARD_WORTH = 1000
const LIGHTHOUSE_WORTH = 500

const average = (values) =>
  values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length

const amountOf = (value) => Number(value) || 0

export function resourcesWorth(resources, definitions) {
  return Object.entries(resources ?? {}).reduce(
    (sum, [resourceType, amount]) =>
      sum + amountOf(amount) * (definitions?.resources?.[resourceType]?.price ?? 0),
    0
  )
}

function priceOf(resourceType, definitions) {
  return definitions?.resources?.[resourceType]?.price ?? 0
}

function rolledResourcesWorth({ resources, firstWeek, oneOf, anyOf, amount }, definitions) {
  if (oneOf) {
    return average(oneOf.map((option) => resourcesWorth(option, definitions)))
  }
  if (anyOf) {
    const meanAmount = (amountOf(amount?.min) + amountOf(amount?.max)) / 2
    return meanAmount * average(anyOf.map((resourceType) => priceOf(resourceType, definitions)))
  }
  return resourcesWorth(resources ?? firstWeek, definitions)
}

const skillWorth = (skill, definitions) => definitions?.secondarySkills?.[skill]?.worth ?? 0

// A skill the hero's owner hasn't seen yet, `{ oneOf }`, is worth the average of those the hero
// lacks.
export function secondarySkillWorth(skill, { hero, definitions }) {
  if (typeof skill === 'string') {
    return skillWorth(skill, definitions)
  }
  const known = new Set(hero.secondarySkills.map((learned) => learned.skill))
  return average(
    (skill?.oneOf ?? [])
      .filter((candidate) => !known.has(candidate))
      .map((candidate) => skillWorth(candidate, definitions))
  )
}

// A skill takes one of the hero's few slots, so one worth nothing isn't worth learning.
export function teachesWorthlessSkill(rewards, context) {
  return rewards.some(
    (reward) => reward.type === 'secondarySkill' && secondarySkillWorth(reward.skill, context) <= 0
  )
}

function movementWorth({ amount }, { maxMovementPoints }) {
  return (amountOf(amount) / maxMovementPoints) * DAY_OF_MOVEMENT_WORTH
}

// Spell points are worth the strength they give the hero back.
function spellPointsWorth(reward, { hero, definitions }) {
  const restored =
    reward.spellPoints ?? spellPointsAtPercentOfMax(hero, definitions, reward.percentOfMax)
  const gained = magicStrength(hero, definitions, restored) - magicStrength(hero, definitions)
  return (
    Math.max(0, gained) *
    getArmyStrength(hero.army, definitions) *
    fightingStrength(hero, definitions)
  )
}

const REWARD_WORTH = Object.freeze({
  spellPoints: spellPointsWorth,
  experience: ({ amount }) => amountOf(amount),
  level: (_reward, { hero }) => experienceToNextLevel(hero.experience ?? 0),
  primarySkills: (reward) =>
    PRIMARY_SKILLS.reduce((sum, { key }) => sum + amountOf(reward[key]), 0) *
    PRIMARY_SKILL_POINT_WORTH,
  secondarySkill: (reward, context) => secondarySkillWorth(reward.skill, context),
  battleBonus: (reward, { state }) => {
    const { morale, luck } = bonusOnTheDay(reward, state)
    return (amountOf(morale) + amountOf(luck)) * MORALE_OR_LUCK_POINT_WORTH
  },
  movementPoints: movementWorth,
  weekMovementPoints: movementWorth,
  resources: (reward, { definitions }) => rolledResourcesWorth(reward, definitions)
})

function rewardsWorth(rewards, context) {
  return rewards.reduce(
    (sum, reward) => sum + (REWARD_WORTH[reward.type]?.(reward, context) ?? 0),
    0
  )
}

function visitWorth(target, context) {
  if (isObelisk(target)) {
    return OBELISK_WORTH
  }
  const { state, heroId, player, hero, definitions, treasury } = context
  const entity = { id: target.id, kind: target.entityKind, type: target.type }
  const offer = visitOffer({ state, definitions, entity, heroId, treasury, seenBy: player })
  if (!offer) {
    return 0
  }
  const choice = offer.choices && computerChoiceAt({ hero, choices: offer.choices, definitions })
  const rewards = offer.choices ? (offer.choiceRewards[Number(choice)] ?? []) : offer.rewards
  return rewardsWorth(rewards, context) - resourcesWorth(offer.cost, definitions)
}

function armyExperience(army, definitions) {
  return army
    .filter(Boolean)
    .reduce(
      (sum, { creature, count }) => sum + (definitions?.monsters?.[creature]?.health ?? 0) * count,
      0
    )
}

function armyCost(army, definitions) {
  return army
    .filter(Boolean)
    .reduce(
      (sum, { creature, count }) =>
        sum + resourcesWorth(definitions?.monsters?.[creature]?.cost, definitions) * count,
      0
    )
}

// What a hero loses where an enemy beats it: its army, itself as the enemy counts it, and the
// Grail it carries.
export function heroRisk(hero, definitions) {
  return (
    getArmyStrength(hero.army, definitions) +
    HERO_ELIMINATION_WORTH +
    (carriesGrail(hero.artifacts) ? GRAIL_WORTH : 0)
  )
}

const aiValueOf = (creature, definitions) => definitions?.monsters?.[creature]?.aiValue ?? 0

function dwellingWorth(target, { state, heroId, player, definitions, treasury }) {
  const creature = dwellingCreature(target.type, definitions)
  if (!creature) {
    return 0
  }
  const recruits = dwellingRecruitCount({
    state,
    dwellingId: target.id,
    heroId,
    definitions,
    treasury
  })
  const growth = dwellingOwner(state, target.id) === player ? 0 : (creature.growth ?? 0)
  return (recruits + growth) * (creature.aiValue ?? 0)
}

// A week of each dwelling's creatures at the strongest a tier recruits, and five days of income.
export function townDevelopmentWorth({ buildings, built, definitions }) {
  const monsters = definitions?.monsters
  const growth = weeklyGrowthByTier({ buildings, built, monsters, flaggedDwellings: {} })
  const growthWorth = recruitableCreaturesByTier({ buildings, built, monsters }).reduce(
    (sum, creatures, tier) =>
      sum +
      (growth[tier] ?? 0) *
        Math.max(0, ...creatures.map((creature) => aiValueOf(creature, definitions))),
    0
  )
  return (
    INCOME_DAYS * resourcesWorth(dailyIncomeOfTown({ buildings, built }), definitions) + growthWorth
  )
}

export const canSettleGrailIn = (state, townId, hero) =>
  carriesGrail(hero.artifacts) && !builtIn(state, townId).has(GRAIL_BUILDING)

function grailBuildingWorth({ buildings, built, definitions }) {
  const withGrail = new Set([...built, GRAIL_BUILDING])
  return (
    townDevelopmentWorth({ buildings, built: withGrail, definitions }) -
    townDevelopmentWorth({ buildings, built, definitions })
  )
}

// Its owner's town is worth what the hero would lead out of it, and what the Grail it carries
// would add there.
function townWorth(target, { state, heroId, player, hero, definitions, treasury }) {
  const { buildings } = townBuildingsCatalogue(definitions, townType(state, target.id))
  if (townOwner(state, target.id) === player) {
    const stacks = stacksLedOutOfTown({
      state,
      townId: target.id,
      heroId,
      buildings,
      monsters: definitions?.monsters,
      treasury
    })
    const built = builtIn(state, target.id)
    return (
      getArmyStrength(stacks, definitions) +
      (canSettleGrailIn(state, target.id, hero)
        ? grailBuildingWorth({ buildings, built, definitions })
        : 0)
    )
  }
  return townDevelopmentWorth({ buildings, built: builtIn(state, target.id), definitions })
}

function chestWorth(target, { state, hero, definitions }) {
  const opened = openChest(treasureChestContents(state, target.id), hero.artifacts)
  if (opened.artifact) {
    return artifactDefinition(opened.artifact, definitions)?.cost ?? 0
  }
  return opened.rewards?.experience ?? UNKNOWN_CHEST_WORTH
}

function enemyHeroWorth(target, { state, definitions }) {
  const { army } = heroById(state, target.id)
  return (
    HERO_ELIMINATION_WORTH +
    ENEMY_ARMY_COST_SHARE * armyCost(army, definitions) +
    armyExperience(army, definitions) +
    DEFEATED_HERO_EXPERIENCE
  )
}

// What an Abandoned Mine gives nobody knows until it is taken: it is worth what it could give on
// average.
function mineWorth(target, { state, definitions }) {
  const { incomes } = definitions?.mines?.[target.type] ?? {}
  const possible =
    incomes && mineOwner(state, target.id) === null
      ? incomes
      : [incomeOfMine(state.mines[target.id], definitions)].filter(Boolean)
  return (
    INCOME_DAYS *
    average(
      possible.map(({ resource, amount }) => amountOf(amount) * priceOf(resource, definitions))
    )
  )
}

const WORTH_OF_KIND = Object.freeze({
  [MOVEMENT_INTERACTION_KIND_RESOURCE_COLLECT]: (target, { definitions }) =>
    amountOf(definitions?.resources?.[target.type]?.amount) * priceOf(target.type, definitions),
  [MOVEMENT_INTERACTION_KIND_MINE_ENTER]: mineWorth,
  [MOVEMENT_INTERACTION_KIND_DWELLING_VISIT]: dwellingWorth,
  [MOVEMENT_INTERACTION_KIND_MONSTER_COMBAT]: (target, { state, definitions }) =>
    armyExperience(
      [{ creature: target.type, count: monsterCount(state, target.id) ?? target.count }],
      definitions
    ),
  [MOVEMENT_INTERACTION_KIND_GARRISON_ATTACK]: (target, { state, definitions }) =>
    armyExperience(garrisonCreatures(state, target.id), definitions),
  [MOVEMENT_INTERACTION_KIND_HERO_MEET]: enemyHeroWorth,
  [MOVEMENT_INTERACTION_KIND_TOWN_VISIT]: townWorth,
  [MOVEMENT_INTERACTION_KIND_ARTIFACT_PICK_UP]: (target, { definitions }) =>
    artifactDefinition(target.type, definitions)?.cost ?? 0,
  [MOVEMENT_INTERACTION_KIND_TREASURE_CHEST_OPEN]: chestWorth,
  [MOVEMENT_INTERACTION_KIND_RESOURCE_GENERATOR_VISIT]: visitWorth,
  [MOVEMENT_INTERACTION_KIND_BONUS_OBJECT_VISIT]: visitWorth,
  [MOVEMENT_INTERACTION_KIND_SHIPYARD_VISIT]: () => SHIPYARD_WORTH,
  [MOVEMENT_INTERACTION_KIND_LIGHTHOUSE_VISIT]: () => LIGHTHOUSE_WORTH,
  [GRAIL_SPOT]: () => GRAIL_WORTH
})

// What each of the hero's targets is worth to it, in gold; a creature's AI value counts as its
// worth in gold, and a point of experience as one gold.
export function createTargetWorth({ state, heroId, definitions, treasury }) {
  const maxMovementPoints = heroMovementPoints(state, heroId)?.max || 1
  const context = {
    state,
    heroId,
    player: heroOwner(state, heroId),
    hero: heroById(state, heroId),
    definitions,
    treasury,
    maxMovementPoints
  }
  return { worthOf: (target) => WORTH_OF_KIND[target.kind]?.(target, context) ?? 0 }
}
