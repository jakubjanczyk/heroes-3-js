import { sameTile } from '../../../engine/tile-utils.js'
import { isHero } from '../../domain/entity-queries.js'
import { updateHero } from '../../state/core-slices.js'
import {
  artifactGrantsSpellBook,
  NO_ARTIFACTS,
  putOnArtifact,
  startingArtifacts
} from '../artifacts.js'
import { calendarDateOfTurn } from '../calendar.js'
import { giveUpArtifacts } from '../combination-artifacts.js'
import { addToArmy, giveUpCreatures } from '../creature-recruitment.js'
import { isTown } from '../entity-kinds.js'
import { levelForExperience } from '../hero-experience.js'
import { prisonerInFact } from '../prisoners.js'
import {
  heroOfTheGame,
  lastOfferedLevelsAfter,
  learnSecondarySkill,
  startingSecondarySkills
} from '../secondary-skills.js'
import { maxSpellPoints, spellPointsOnNewDay } from '../spell-points.js'
import { townBuildingsCatalogue } from '../town-buildings.js'
import { townDefenderBonuses } from '../town-visit-bonuses.js'
import { heroBonusesFromLighthousesOf } from './map-objects.js'
import { builtIn, heroBonusesFromTownsOf, townType } from './towns.js'

const DEFAULT_HERO_NAME = 'Hero'

const wearAll = (artifacts, gained, definitions) =>
  gained.reduce((wearing, artifact) => putOnArtifact(wearing, artifact, definitions), artifacts)

const wearCaptured = (heroes, detail, definitions) =>
  updateHero((hero, { artifacts }) => ({
    artifacts: wearAll(hero.artifacts, artifacts, definitions)
  }))(heroes, detail)

const loseArtifacts = updateHero(() => ({ artifacts: NO_ARTIFACTS }))

const wearGained = (heroes, detail, { definitions }) =>
  updateHero((hero, { artifact }) => ({
    artifacts: putOnArtifact(hero.artifacts, artifact, definitions)
  }))(heroes, detail)

function captureArtifacts(heroes, detail, { definitions }) {
  const captured = wearCaptured(heroes, detail, definitions)
  return loseArtifacts(captured, { heroId: detail.fromHeroId })
}

const spendSpellPoints = updateHero((hero, { cost }) => ({ spellPoints: hero.spellPoints - cost }))

// The spell book stays when the artifact that gave it comes off.
function withGrantedSpellBook(hero, definitions) {
  return !hero.spellBook && artifactGrantsSpellBook(hero.artifacts, definitions)
    ? { ...hero, spellBook: true }
    : hero
}

function grantSpellBooks(heroes, definitions) {
  return Object.fromEntries(
    Object.entries(heroes).map(([heroId, hero]) => [
      heroId,
      withGrantedSpellBook(hero, definitions)
    ])
  )
}

const grantingSpellBooks = (handlers) =>
  Object.fromEntries(
    Object.entries(handlers).map(([fact, handler]) => [
      fact,
      (heroes, detail, context) =>
        grantSpellBooks(handler(heroes, detail, context), context.definitions)
    ])
  )

function detailsOf(hero, definitions) {
  const details = withGrantedSpellBook(startingDetailsOf(hero, definitions), definitions)
  return {
    ...details,
    spellPoints: hero.spellPoints ?? maxSpellPoints({ entity: details, definitions })
  }
}

// A scenario may give a hero a spell book; otherwise the game's hero of that name brings theirs.
function startingSpellBook(hero, name, definitions) {
  const source = hero.spellBook === undefined ? heroOfTheGame(definitions?.heroes, name) : hero
  const spellBook = Boolean(source?.spellBook)
  return { spellBook, spells: spellBook ? (source.spells ?? []) : [] }
}

const startingNameOf = (hero, definitions) =>
  hero.name ?? definitions?.hero?.name ?? DEFAULT_HERO_NAME

export function heroStartingSecondarySkills(hero, definitions) {
  return startingSecondarySkills(
    { name: startingNameOf(hero, definitions), secondarySkills: hero.secondarySkills },
    definitions
  )
}

function startingDetailsOf(hero, definitions) {
  const name = startingNameOf(hero, definitions)
  return {
    name,
    heroClass: hero.heroClass ?? definitions?.hero?.heroClass ?? null,
    primarySkills: hero.primarySkills ?? null,
    secondarySkills: heroStartingSecondarySkills(hero, definitions),
    army: hero.army ?? [],
    artifacts: startingArtifacts(hero.artifacts, definitions),
    ...startingSpellBook(hero, name, definitions),
    experience: hero.experience ?? 0,
    level: levelForExperience(hero.experience ?? 0),
    levelUpSkills: [],
    lastOfferedLevels: {},
    pendingLevelUp: null,
    bonusPrimarySkills: {},
    visitedBonusObjects: [],
    battleBonuses: [],
    weekBonus: null,
    adventureCastsToday: {},
    drankToday: [],
    flight: null,
    waterWalk: null,
    visions: null
  }
}

function endWeekBonuses(heroes, { turnNumber }) {
  if (calendarDateOfTurn(turnNumber).day !== 1) {
    return heroes
  }

  return Object.fromEntries(
    Object.entries(heroes).map(([heroId, hero]) => [heroId, { ...hero, weekBonus: null }])
  )
}

function hasMageGuild(town) {
  return (town?.built ?? []).some((buildingId) => buildingId.startsWith('MAGE_GUILD_'))
}

function isInTownWithMageGuild(heroId, { scenario, previousState }) {
  const tile = previousState.heroes[heroId]?.tile
  return (scenario?.entities ?? []).some(
    (entity) =>
      isTown(entity) &&
      sameTile(entity.tile, tile) &&
      hasMageGuild(previousState.towns?.byId?.[entity.id])
  )
}

function regainSpellPoints(heroes, context) {
  return Object.fromEntries(
    Object.entries(heroes).map(([heroId, hero]) => [
      heroId,
      {
        ...hero,
        spellPoints: spellPointsOnNewDay({
          entity: { ...context.previousState.heroes[heroId], ...hero },
          definitions: context.definitions,
          isInTownWithMageGuild: isInTownWithMageGuild(heroId, context)
        })
      }
    ])
  )
}

function forgetAdventureCasts(heroes) {
  return Object.fromEntries(
    Object.entries(heroes).map(([heroId, hero]) => [
      heroId,
      {
        ...hero,
        adventureCastsToday: {},
        drankToday: [],
        flight: null,
        waterWalk: null,
        visions: null
      }
    ])
  )
}

function startNewDay(heroes, detail, context) {
  return forgetAdventureCasts(regainSpellPoints(endWeekBonuses(heroes, detail), context))
}

const castAdventureSpell = updateHero((hero, { cost, spellId, flight, waterWalk, visions }) => ({
  spellPoints: hero.spellPoints - cost,
  ...(flight ? { flight } : {}),
  ...(waterWalk ? { waterWalk } : {}),
  ...(visions ? { visions } : {}),
  adventureCastsToday: {
    ...hero.adventureCastsToday,
    [spellId]: (hero.adventureCastsToday?.[spellId] ?? 0) + 1
  }
}))

const lendSpellPoints = (heroes, { defender }, { previousState, definitions }) => {
  if (!defender?.heroId || !defender.townId) {
    return heroes
  }
  const { spellPoints } = townDefenderBonuses({
    built: builtIn(previousState, defender.townId),
    buildings: townBuildingsCatalogue(definitions, townType(previousState, defender.townId))
      .buildings
  })
  return updateHero((hero) => ({
    spellPoints: hero.spellPoints + spellPoints,
    spellPointsBeforeBattle: hero.spellPoints
  }))(heroes, defender)
}

function takeBackLentSpellPoints(heroes) {
  return Object.fromEntries(
    Object.entries(heroes).map(([heroId, { spellPointsBeforeBattle, ...hero }]) => [
      heroId,
      spellPointsBeforeBattle === undefined
        ? hero
        : { ...hero, spellPoints: Math.min(hero.spellPoints, spellPointsBeforeBattle) }
    ])
  )
}

function endBattle(heroes, detail) {
  const settled = takeBackLentSpellPoints(heroes)
  return detail.heroId ? updateHero(() => ({ battleBonuses: [] }))(settled, detail) : settled
}

export function addSkills(skills, added) {
  return Object.fromEntries(
    [...new Set([...Object.keys(skills), ...Object.keys(added)])].map((key) => [
      key,
      (skills[key] ?? 0) + (added[key] ?? 0)
    ])
  )
}

const withCreatures = (army, { creature, count }) => addToArmy(army, creature, count) ?? army

const recruitIntoArmy = updateHero((hero, recruited) => ({
  army: withCreatures(hero.army, recruited)
}))

const withSpells = (known, learned) => [...new Set([...known, ...learned])]

const hasSpellPoints = (reward) => reward.spellPoints !== undefined

const withBattleBonus = (battleBonuses, { entityType, morale = 0, luck = 0 }) => [
  ...battleBonuses,
  { entityType, morale, luck }
]

function rewarded(hero, reward, { entityType, definitions }) {
  const { morale, luck } = reward
  return {
    experience: hero.experience + (reward.experience ?? 0),
    bonusPrimarySkills: addSkills(hero.bonusPrimarySkills, reward.primarySkills ?? {}),
    secondarySkills: (reward.secondarySkills ?? []).reduce(
      learnSecondarySkill,
      hero.secondarySkills
    ),
    spellPoints: hero.spellPoints + (reward.spellPoints ?? 0),
    battleBonuses:
      morale !== undefined || luck !== undefined
        ? withBattleBonus(hero.battleBonuses, { entityType, morale, luck })
        : hero.battleBonuses,
    artifacts: wearAll(hero.artifacts, reward.artifacts ?? [], definitions),
    spells: withSpells(hero.spells, reward.spells ?? []),
    army: (reward.creatures ?? []).reduce(withCreatures, reward.army ?? hero.army)
  }
}

// In old saves a visit names no reward: what it gave are facts of their own.
const rewardVisit = (heroes, detail, { definitions }) =>
  detail.reward
    ? updateHero((hero, { entityType, reward }) => ({
        ...rewarded(hero, reward, { entityType, definitions }),
        ...(reward.weekMovementPoints
          ? { weekBonus: { entityType, movementPoints: reward.weekMovementPoints } }
          : {}),
        ...(hasSpellPoints(reward) ? { drankToday: [...(hero.drankToday ?? []), entityType] } : {})
      }))(heroes, detail)
    : heroes

function withoutHandedOver(hero, { artifacts = [], creatures = [] }, definitions) {
  return {
    ...hero,
    artifacts: giveUpArtifacts(hero.artifacts, artifacts, definitions) ?? hero.artifacts,
    army: giveUpCreatures(hero.army, creatures) ?? hero.army
  }
}

// What is handed over goes first: what is gained may need its place.
const completeQuest = (heroes, detail, { definitions }) =>
  updateHero((hero, { entityType, handedOver = {}, reward = {} }) =>
    rewarded(withoutHandedOver(hero, handedOver, definitions), reward, { entityType, definitions })
  )(heroes, detail)

export const heroDetailsSlice = {
  key: 'heroDetails',
  initial: ({ scenario, definitions }) =>
    Object.fromEntries(
      (scenario?.entities ?? [])
        .filter(isHero)
        .map((hero) => [hero.id, detailsOf(hero, definitions)])
    ),
  on: grantingSpellBooks({
    'fact.hero.experience.gained': updateHero((hero, { amount }) => ({
      experience: hero.experience + amount
    })),
    'fact.hero.leveledUp': updateHero((hero, { level, primarySkill, skillOffers = [] }) => ({
      level,
      levelUpSkills: [...hero.levelUpSkills, primarySkill],
      lastOfferedLevels: lastOfferedLevelsAfter(hero.lastOfferedLevels, { level, skillOffers }),
      pendingLevelUp: skillOffers.length > 0 ? { level, primarySkill, skillOffers } : null
    })),
    'fact.hero.secondarySkill.learned': updateHero((hero, { skill, level }) => ({
      secondarySkills: learnSecondarySkill(hero.secondarySkills, { skill, level }),
      pendingLevelUp: null
    })),
    // In old saves the visit names no gains: those are facts of their own.
    'fact.hero.bonusObject.visited': updateHero(
      (hero, { entityId, primarySkills = {}, experience = 0 }) => ({
        visitedBonusObjects: [...hero.visitedBonusObjects, entityId],
        bonusPrimarySkills: addSkills(hero.bonusPrimarySkills, primarySkills),
        experience: hero.experience + experience
      })
    ),
    'fact.hero.primarySkills.gained': updateHero((hero, { primarySkills }) => ({
      bonusPrimarySkills: addSkills(hero.bonusPrimarySkills, primarySkills)
    })),
    'fact.hero.battleBonus.gained': updateHero((hero, bonus) => ({
      battleBonuses: withBattleBonus(hero.battleBonuses, bonus)
    })),
    'fact.hero.weekBonus.gained': updateHero((_hero, { entityType, movementPoints }) => ({
      weekBonus: { entityType, movementPoints }
    })),
    'fact.hero.spellPoints.restored': updateHero((hero, { entityType, spellPoints }) => ({
      spellPoints,
      drankToday: [...(hero.drankToday ?? []), entityType]
    })),
    'fact.turn.ended': startNewDay,
    'fact.battle.started': lendSpellPoints,
    'fact.battle.ended': endBattle,
    'fact.battle.spell.cast': spendSpellPoints,
    'fact.battle.spellPoints.drained': updateHero((hero, { spellPoints }) => ({
      spellPoints: hero.spellPoints - spellPoints
    })),
    'fact.hero.adventureSpell.cast': castAdventureSpell,
    'fact.hero.spellBook.bought': updateHero(() => ({ spellBook: true })),
    'fact.hero.spells.learned': updateHero((hero, { spells }) => ({
      spells: withSpells(hero.spells, spells)
    })),
    // In old saves a finished quest names nothing handed over or gained: those are facts of their own.
    'fact.quest.completed': completeQuest,
    'fact.mapObject.visited': rewardVisit,
    'fact.hero.army.changed': updateHero((_hero, { army }) => ({ army })),
    // In old saves the recruit names no hero, and a `fact.hero.army.changed` follows it.
    'fact.dwelling.creatures.recruited': (heroes, recruited) =>
      recruited.heroId ? recruitIntoArmy(heroes, recruited) : heroes,
    'fact.entity.removed': (heroes, { heroId, joined }) =>
      joined ? recruitIntoArmy(heroes, { heroId, ...joined }) : heroes,
    'fact.hero.creaturesSold': updateHero((hero, { slot, count }) => ({
      army: hero.army.map((stack, index) => {
        if (index !== slot || !stack) {
          return stack
        }
        return stack.count > count ? { ...stack, count: stack.count - count } : null
      })
    })),
    'fact.hero.artifacts.changed': updateHero((_hero, { artifacts }) => ({ artifacts })),
    'fact.hero.artifacts.captured': captureArtifacts,
    'fact.artifact.pickedUp': wearGained,
    'fact.blackMarket.artifactBought': wearGained,
    'fact.treasureChest.opened': (heroes, detail, context) =>
      detail.artifact ? wearGained(heroes, detail, context) : heroes,
    // A hero hired back from the tavern is who they were, with the army they came back with.
    'fact.hero.hired': (
      heroes,
      { heroId, name, heroClass, army, warMachines, spellPoints },
      { definitions }
    ) => ({
      ...heroes,
      [heroId]: heroes[heroId]
        ? { ...heroes[heroId], army, ...(spellPoints === undefined ? {} : { spellPoints }) }
        : detailsOf({ name, heroClass, army, artifacts: warMachines }, definitions)
    }),
    'fact.hero.freed': (heroes, detail, { scenario, definitions }) => ({
      ...heroes,
      [detail.heroId]: detailsOf(prisonerInFact(scenario, detail), definitions)
    })
  })
}

export function kingdomBonusesOfPlayer(state, player) {
  return [...heroBonusesFromTownsOf(state, player), ...heroBonusesFromLighthousesOf(state, player)]
}

// A hero off the map, such as one waiting in a tavern, still has their old owner in the state.
function kingdomBonusesOf(state, hero) {
  return hero && !hero.removed ? kingdomBonusesOfPlayer(state, hero.owner) : []
}

export function heroById(state, heroId) {
  const details = state.heroDetails[heroId]
  const hero = state.heroes[heroId]
  return details
    ? { id: heroId, ...hero, ...details, kingdomBonuses: kingdomBonusesOf(state, hero) }
    : null
}
