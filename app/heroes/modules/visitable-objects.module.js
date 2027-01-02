import { computerChoiceAt } from '../../../game/heroes/computer-choices.js'
import { experienceWithLearning } from '../../../game/heroes/secondary-skills.js'
import { addSkills, heroById } from '../../../game/heroes/state/hero-details.js'
import { objectGuards, visitableValues } from '../../../game/heroes/state/map-objects.js'
import { builtIn, townType } from '../../../game/heroes/state/towns.js'
import { townBuildingVisitEntity } from '../../../game/heroes/town-visit-bonuses.js'
import {
  BATTLE_DEFENDER_BANK_GUARDS,
  isBank
} from '../../../game/heroes/visitable-objects/banks.js'
import { BATTLE_DEFENDER_BOX_GUARDS } from '../../../game/heroes/visitable-objects/box-contents.js'
import {
  entranceAt,
  isVisitableObject,
  rollMissingValues,
  visitableDefinition
} from '../../../game/heroes/visitable-objects/definitions.js'
import {
  gainsBesideVisit,
  visitReward
} from '../../../game/heroes/visitable-objects/visit-reward.js'
import {
  resolveAcceptedOffer,
  resolveVisit
} from '../../../game/heroes/visitable-objects/visits.js'
import {
  activePlayer,
  heroMovementPoints,
  heroOwner,
  viewingPlayer
} from '../../../game/state/queries.js'
import {
  APP_COMMAND_GAME_SETUP_REQUESTED,
  APP_FACT_ENTITY_REMOVED,
  APP_FACT_MOVEMENT_POINTS_CHANGED,
  APP_FACT_WORLD_READY,
  APP_UI_INTERACTION_MODAL_CONFIRMED,
  APP_UI_NOTICE_OPENED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_BOX_OPEN_REQUESTED,
  APP_COMMAND_HERO_EXPERIENCE_GAIN_REQUESTED,
  APP_COMMAND_HERO_LEVEL_UP_REQUESTED,
  APP_COMMAND_MAP_OBJECT_VISIT_REQUESTED,
  APP_COMMAND_TOWN_BUILDING_VISIT_REQUESTED,
  APP_FACT_ARTIFACT_PICKED_UP,
  APP_FACT_BATTLE_STARTED,
  APP_FACT_HERO_ARMY_CHANGED,
  APP_FACT_HERO_BATTLE_BONUS_GAINED,
  APP_FACT_HERO_BONUS_OBJECT_VISITED,
  APP_FACT_HERO_PRIMARY_SKILLS_GAINED,
  APP_FACT_HERO_SECONDARY_SKILL_LEARNED,
  APP_FACT_HERO_SPELL_POINTS_RESTORED,
  APP_FACT_HERO_SPELLS_LEARNED,
  APP_FACT_HERO_WEEK_BONUS_GAINED,
  APP_FACT_MAP_OBJECT_VALUES_ROLLED,
  APP_FACT_MAP_OBJECT_VISITED,
  APP_FACT_MAP_REVEALED,
  APP_FACT_QUEST_COMPLETED,
  APP_FACT_RESOURCES_GAINED,
  APP_FACT_RESOURCES_SPENT
} from '../events.js'
import { describeGains } from '../presentation/visit-rewards.js'

const OFFER_SUBJECT = 'mapObject.offer'
const ATTACKED_SUBJECT = 'mapObject.attacked'

const hasAny = (object) => Object.keys(object ?? {}).length > 0

// The events that give the hero each kind of gain.
const EVENTS_BY_GAIN = Object.freeze({
  experience: ({ amount }, { heroId }) => [
    { type: APP_COMMAND_HERO_EXPERIENCE_GAIN_REQUESTED, detail: { heroId, amount } }
  ],
  primarySkills: ({ primarySkills }, { heroId }) => [
    { type: APP_FACT_HERO_PRIMARY_SKILLS_GAINED, detail: { heroId, primarySkills } }
  ],
  secondarySkill: ({ skill, level }, { heroId }) => [
    { type: APP_FACT_HERO_SECONDARY_SKILL_LEARNED, detail: { heroId, skill, level } }
  ],
  spell: ({ spell }, { heroId }) => [
    { type: APP_FACT_HERO_SPELLS_LEARNED, detail: { heroId, spells: [spell] } }
  ],
  battleBonus: ({ morale, luck }, { heroId, entity }) => [
    {
      type: APP_FACT_HERO_BATTLE_BONUS_GAINED,
      detail: { heroId, entityId: entity.id, entityType: entity.type, morale, luck }
    }
  ],
  movementPoints: ({ amount }, { heroId, movementPoints }) => [
    movementPoints(heroId, (value) => value + amount)
  ],
  endsMovement: (_gain, { heroId, movementPoints }) => [movementPoints(heroId, () => 0)],
  weekMovementPoints: ({ amount }, { heroId, entity, movementPoints }) => [
    {
      type: APP_FACT_HERO_WEEK_BONUS_GAINED,
      detail: { heroId, entityId: entity.id, entityType: entity.type, movementPoints: amount }
    },
    movementPoints(heroId, (value) => value + amount)
  ],
  upgradeCreatures: ({ army }, { heroId }) => [
    { type: APP_FACT_HERO_ARMY_CHANGED, detail: { heroId, army } }
  ],
  drownsCreatures: ({ army, experience }, { heroId }) => [
    { type: APP_FACT_HERO_ARMY_CHANGED, detail: { heroId, army } },
    { type: APP_COMMAND_HERO_EXPERIENCE_GAIN_REQUESTED, detail: { heroId, amount: experience } }
  ],
  creatures: ({ army }, { heroId }) => [
    { type: APP_FACT_HERO_ARMY_CHANGED, detail: { heroId, army } }
  ],
  spellPoints: ({ spellPoints }, { heroId, entity }) => [
    {
      type: APP_FACT_HERO_SPELL_POINTS_RESTORED,
      detail: { heroId, entityId: entity.id, entityType: entity.type, spellPoints }
    }
  ],
  artifact: ({ artifact }, { heroId, entity }) => [
    {
      type: APP_FACT_ARTIFACT_PICKED_UP,
      detail: { heroId, entityId: entity.id, entityType: entity.type, artifact }
    }
  ],
  resources: ({ resources }, { player, entity }) => [
    { type: APP_FACT_RESOURCES_GAINED, detail: { player, resources, entityId: entity.id } }
  ]
})

// A level-up opens after the object's message.
const AFTER_MESSAGE = new Set([
  APP_COMMAND_HERO_EXPERIENCE_GAIN_REQUESTED,
  APP_COMMAND_HERO_LEVEL_UP_REQUESTED
])

const GAINS_IN_THE_VISITED_FACT = new Set(['primarySkills', 'experience'])

// What the fact of a visit made once per hero says the hero got, beside the gains that stay events
// of their own.
function gainsOfVisitOncePerHero(hero, gains) {
  const primarySkills = gains
    .filter(({ type }) => type === 'primarySkills')
    .reduce((total, gain) => addSkills(total, gain.primarySkills), {})
  const experience = gains
    .filter(({ type }) => type === 'experience')
    .reduce((total, { amount }) => total + experienceWithLearning(hero, amount), 0)
  return {
    ...(hasAny(primarySkills) ? { primarySkills } : {}),
    ...(experience > 0 ? { experience } : {})
  }
}

// What a visit to a bonus object or resource generator does comes from the object's data: see
// `game/heroes/visitable-objects/`.
// A visit turned away still counts as seen, but doesn't use the object up for the week.
function visitedFact({ heroId, entity, player, result, entrance, reward }) {
  const fact = {
    heroId,
    entityId: entity.id,
    entityType: entity.type,
    player,
    ...(entrance ? { entrance } : {}),
    ...(hasAny(result.rolledValues) ? { rolledValues: result.rolledValues } : {}),
    ...(hasAny(reward) ? { reward } : {})
  }
  return result.outcome === 'refused' ? { ...fact, turnedAway: true } : fact
}

const isOncePerHeroGiven = ({ visits, outcome }) =>
  visits === 'oncePerHero' && outcome !== 'refused'

const isGivenByVisitedFact = (result) =>
  !result.asksEveryVisit &&
  ['given', 'refused'].includes(result.outcome) &&
  !isOncePerHeroGiven(result)

export const registerVisitableObjectsModule = defineModule(
  ({ emit, config, state }) => {
    const random = typeof config?.random === 'function' ? config.random : Math.random
    let definitions = {}
    let entities = new Map()

    function rollMissingGameValues() {
      const current = state.get()
      const values = Object.fromEntries(
        [...entities.values()]
          .map((entity) => [
            entity.id,
            rollMissingValues({
              definitions,
              entity,
              values: visitableValues(current, entity.id),
              per: 'game',
              random
            })
          ])
          .filter(([, rolled]) => hasAny(rolled))
      )
      if (hasAny(values)) {
        emit(APP_FACT_MAP_OBJECT_VALUES_ROLLED, { values })
      }
    }

    // Movement points are worked out as the event is emitted, from what the earlier ones left.
    function movementPointsChanged(heroId, change) {
      return {
        type: APP_FACT_MOVEMENT_POINTS_CHANGED,
        detail: () => {
          const { value, max } = heroMovementPoints(state.get(), heroId)
          return { heroId, value: change(value), max }
        }
      }
    }

    function emitAll(events) {
      for (const { type, detail } of events) {
        emit(type, typeof detail === 'function' ? detail() : detail)
      }
    }

    function pay({ entity, player }, cost) {
      if (hasAny(cost)) {
        emit(APP_FACT_RESOURCES_SPENT, {
          player,
          resources: cost,
          reason: 'mapObject.visit',
          entityId: entity.id
        })
      }
    }

    function giveGains({ heroId, entity, player }, gains) {
      const context = { heroId, player, entity, movementPoints: movementPointsChanged }
      const events = gains.flatMap((gain) => EVENTS_BY_GAIN[gain.type]?.(gain, context) ?? [])
      emitAll(events.filter(({ type }) => !AFTER_MESSAGE.has(type)))
      return events.filter(({ type }) => AFTER_MESSAGE.has(type))
    }

    const levelUpAfter = (heroId, { experience }) =>
      experience ? [{ type: APP_COMMAND_HERO_LEVEL_UP_REQUESTED, detail: { heroId } }] : []

    function giveOncePerHero({ heroId, entity, player }, { cost, gains }) {
      const afterMessage = giveGains(
        { heroId, entity, player },
        gains.filter(({ type }) => !GAINS_IN_THE_VISITED_FACT.has(type))
      )
      const visitGains = gainsOfVisitOncePerHero(heroById(state.get(), heroId), gains)
      emit(APP_FACT_HERO_BONUS_OBJECT_VISITED, {
        heroId,
        entityId: entity.id,
        entityType: entity.type,
        player,
        ...(hasAny(cost) ? { cost } : {}),
        ...visitGains
      })
      return [...afterMessage, ...levelUpAfter(heroId, visitGains)]
    }

    function completeQuest({ heroId, entity, player }, { cost, completedQuest }) {
      const { handedOver, reward } = completedQuest
      emit(APP_FACT_QUEST_COMPLETED, {
        entityId: entity.id,
        entityType: entity.type,
        heroId,
        player,
        ...(hasAny(cost) ? { cost } : {}),
        ...(handedOver ? { handedOver } : {}),
        ...(hasAny(reward) ? { reward } : {})
      })
      return levelUpAfter(heroId, reward)
    }

    // Gives the gains and returns what has to wait until the message is shown.
    function give({ heroId, entity }, result) {
      const { cost, gains, completedQuest, soldMap } = result
      const visitor = { heroId, entity, player: heroOwner(state.get(), heroId) }
      if (completedQuest) {
        return completeQuest(visitor, result)
      }
      const isOncePerHero = isOncePerHeroGiven(result)
      pay(visitor, isOncePerHero || soldMap ? {} : cost)
      if (soldMap) {
        emit(APP_FACT_MAP_REVEALED, {
          entityId: entity.id,
          heroId,
          player: visitor.player,
          terrain: soldMap,
          ...(isOncePerHero ? {} : { cost })
        })
      }
      return isOncePerHero ? giveOncePerHero(visitor, result) : giveGains(visitor, gains)
    }

    function openMessage(message, extra = {}) {
      if (message) {
        emit(APP_UI_NOTICE_OPENED, { title: null, message, ...extra })
      }
    }

    function rewardsOf(gains) {
      const rewards = describeGains(gains, definitions)
      return rewards.length > 0 ? { rewards } : {}
    }

    function noticesOf(result) {
      return (
        result.notices ?? [{ message: result.message, gains: result.shownGains ?? result.gains }]
      )
    }

    function openNotices(notices) {
      for (const { message, gains } of notices) {
        openMessage(message, rewardsOf(gains))
      }
    }

    function giveBesideVisit(visit, result, reward) {
      return [
        ...give(visit, { ...result, gains: gainsBesideVisit(result.gains) }),
        ...levelUpAfter(visit.heroId, reward)
      ]
    }

    function giveAndTell(visit, result, savedReward = null) {
      const afterMessage = savedReward
        ? giveBesideVisit(visit, result, savedReward)
        : give(visit, result)
      if (result.removesEntity) {
        emit(APP_FACT_ENTITY_REMOVED, { entityId: visit.entity.id })
      }
      if (isViewingPlayers(visit.heroId)) {
        openNotices(noticesOf(result))
      }
      emitAll(afterMessage)
    }

    function isViewingPlayers(heroId) {
      return heroOwner(state.get(), heroId) === viewingPlayer(state.get())
    }

    // Another player's hero says yes to a price, and picks a choice by the computer's rule. It
    // leaves a guarded box and a creature bank alone.
    function answerForOtherPlayer({ heroId, entity }, result) {
      if (
        objectGuards(state.get(), entity.id).length > 0 ||
        isBank(visitableDefinition(definitions, entity))
      ) {
        return
      }
      const choice =
        result.outcome === 'choice'
          ? computerChoiceAt({
              hero: heroById(state.get(), heroId),
              choices: result.choices,
              definitions
            })
          : 'yes'
      accept({ heroId, entityId: entity.id, isQuestion: result.outcome === 'question' }, choice)
    }

    function offer({ heroId, entity }, result) {
      const subject = { kind: OFFER_SUBJECT, heroId, entityId: entity.id }
      if (result.outcome === 'choice') {
        const choices = result.choices.map((gains, index) => ({
          id: String(index),
          ...describeGains(gains, definitions)[0]
        }))
        openMessage(result.message, { choices, canCancel: hasAny(result.cost), subject })
        return
      }
      openNotices(result.notices ?? [])
      openMessage(result.message, {
        ...rewardsOf(result.gains),
        isQuestion: true,
        subject: { ...subject, isQuestion: true }
      })
    }

    function townBuildingOf({ townId, buildingId }) {
      const current = state.get()
      if (!builtIn(current, townId).has(buildingId)) {
        return null
      }
      return townBuildingVisitEntity(definitions, {
        townId,
        townType: townType(current, townId),
        buildingId
      })
    }

    // Returns what the saved visit gives the hero, or null when the gains are still to be given.
    function saveVisit({ heroId, entity, player, result, entrance }) {
      const reward = isGivenByVisitedFact(result)
        ? visitReward(result.gains, heroById(state.get(), heroId))
        : null
      if (!result.asksEveryVisit) {
        emit(
          APP_FACT_MAP_OBJECT_VISITED,
          visitedFact({ heroId, entity, player, result, entrance, reward })
        )
      }
      return reward
    }

    function visit(heroId, entity, tile) {
      const current = state.get()
      const player = heroOwner(current, heroId)
      if (!entity || player !== activePlayer(current)) {
        return
      }
      const entrance = entranceAt(definitions, entity, tile)
      const result = resolveVisit({ state: current, definitions, entity, heroId, random, entrance })
      if (!result) {
        return
      }

      if (result.outcome === 'attacked') {
        attackedBy({ heroId, entityId: entity.id }, result)
        return
      }
      const reward = saveVisit({ heroId, entity, player, result, entrance })
      if (result.outcome === 'choice' || result.outcome === 'question') {
        if (isViewingPlayers(heroId)) {
          offer({ heroId, entity }, result)
        } else {
          answerForOtherPlayer({ heroId, entity }, result)
        }
        return
      }
      giveAndTell({ heroId, entity }, result, reward)
    }

    function accept({ heroId, entityId, isQuestion }, choice) {
      const entity = entities.get(entityId)
      if (!entity || choice === null || (isQuestion && choice !== 'yes')) {
        return
      }
      const accepted = resolveAcceptedOffer({
        state: state.get(),
        definitions,
        entity,
        heroId,
        choice: isQuestion ? null : choice,
        random
      })
      if (!accepted) {
        return
      }
      if (accepted.outcome === 'attacked') {
        attackedBy({ heroId, entityId }, accepted)
        return
      }
      if (accepted.message === undefined && !accepted.notices) {
        emitAll(give({ heroId, entity }, accepted))
        return
      }
      if (accepted.usesUp) {
        const player = heroOwner(state.get(), heroId)
        emit(APP_FACT_MAP_OBJECT_VISITED, visitedFact({ heroId, entity, player, result: accepted }))
      }
      giveAndTell({ heroId, entity }, accepted)
    }

    function attackedBy({ heroId, entityId }, accepted) {
      if (accepted.fightsAtOnce) {
        fightGuards({ heroId, entityId }, accepted.guards, BATTLE_DEFENDER_BANK_GUARDS)
        return
      }
      if (!isViewingPlayers(heroId)) {
        fightGuards({ heroId, entityId })
        return
      }
      openMessage(accepted.message, { subject: { kind: ATTACKED_SUBJECT, heroId, entityId } })
    }

    function fightGuards(
      { heroId, entityId },
      stacks = objectGuards(state.get(), entityId),
      kind = BATTLE_DEFENDER_BOX_GUARDS
    ) {
      const entity = entities.get(entityId)
      emit(APP_FACT_BATTLE_STARTED, {
        formationAnchor: 'rear',
        heroId,
        entityId,
        entityType: entity.type,
        tile: entity.tile,
        defender: { kind, stacks }
      })
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            definitions = event.detail.definitions ?? {}
            entities = new Map(
              (event.detail.scenario?.entities ?? [])
                .filter(isVisitableObject)
                .map((entity) => [entity.id, entity])
            )
          }
        },
        {
          type: APP_COMMAND_GAME_SETUP_REQUESTED,
          handler: rollMissingGameValues
        },
        {
          type: APP_COMMAND_MAP_OBJECT_VISIT_REQUESTED,
          handler: ({ detail }) => visit(detail.heroId, entities.get(detail.entityId), detail.tile)
        },
        {
          type: APP_COMMAND_TOWN_BUILDING_VISIT_REQUESTED,
          handler: ({ detail }) => visit(detail.heroId, townBuildingOf(detail))
        },
        {
          type: APP_UI_INTERACTION_MODAL_CONFIRMED,
          handler: (event) => {
            const { choice, subject } = event.detail
            if (subject?.kind === OFFER_SUBJECT) {
              accept(subject, choice)
            }
            if (subject?.kind === ATTACKED_SUBJECT) {
              fightGuards(subject)
            }
          }
        },
        {
          type: APP_COMMAND_BOX_OPEN_REQUESTED,
          handler: ({ detail }) => accept({ ...detail, isQuestion: true }, 'yes')
        }
      ]
    }
  },
  {
    id: 'visitable-objects',
    phase: 'domain',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_COMMAND_GAME_SETUP_REQUESTED,
      APP_COMMAND_MAP_OBJECT_VISIT_REQUESTED,
      APP_COMMAND_TOWN_BUILDING_VISIT_REQUESTED,
      APP_UI_INTERACTION_MODAL_CONFIRMED,
      APP_COMMAND_BOX_OPEN_REQUESTED
    ],
    produces: [
      APP_FACT_ARTIFACT_PICKED_UP,
      APP_FACT_BATTLE_STARTED,
      APP_FACT_ENTITY_REMOVED,
      APP_FACT_MAP_REVEALED,
      APP_FACT_MAP_OBJECT_VISITED,
      APP_FACT_MAP_OBJECT_VALUES_ROLLED,
      APP_FACT_HERO_BONUS_OBJECT_VISITED,
      APP_FACT_HERO_PRIMARY_SKILLS_GAINED,
      APP_FACT_HERO_SECONDARY_SKILL_LEARNED,
      APP_FACT_HERO_SPELLS_LEARNED,
      APP_FACT_HERO_SPELL_POINTS_RESTORED,
      APP_FACT_HERO_BATTLE_BONUS_GAINED,
      APP_FACT_HERO_WEEK_BONUS_GAINED,
      APP_FACT_HERO_ARMY_CHANGED,
      APP_FACT_MOVEMENT_POINTS_CHANGED,
      APP_FACT_QUEST_COMPLETED,
      APP_FACT_RESOURCES_GAINED,
      APP_FACT_RESOURCES_SPENT,
      APP_UI_NOTICE_OPENED,
      APP_COMMAND_HERO_EXPERIENCE_GAIN_REQUESTED,
      APP_COMMAND_HERO_LEVEL_UP_REQUESTED
    ]
  }
)
