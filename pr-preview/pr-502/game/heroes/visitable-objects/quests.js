import { heroOwner, turnNumber, viewingPlayer } from '../../state/queries.js'
import { artifactDefinition } from '../artifacts.js'
import { giveUpArtifacts } from '../combination-artifacts.js'
import { giveUpCreatures } from '../creature-recruitment.js'
import { getHeroPrimarySkills, PRIMARY_SKILLS } from '../primary-skills.js'
import { experienceWithLearning, learnSecondarySkill } from '../secondary-skills.js'
import { resourcesOf } from '../state/kingdoms.js'
import { hasBeenInside, isQuestCompleted, visitableValues } from '../state/map-objects.js'
import { isTargetBeatenBy, questTarget } from '../state/quest-targets.js'
import { isHeroNamedBeatenBy } from '../state/scenario-goal.js'
import { canAfford } from '../treasury.js'
import { listOf } from '../word-lists.js'
import { contentsNotices, rewardOf } from './box-contents.js'
import { fillText, visitableDefinition } from './definitions.js'

const treasuryOf = ({ state, heroId }) => resourcesOf(state, heroOwner(state, heroId))

const FREE = Object.freeze({ cost: {}, left: {} })

const QUEST_KINDS = Object.freeze({
  level: {
    pay: (level, { hero }) => (hero.level >= level ? FREE : null),
    describe: (level) => String(level),
    pictured: (level) => ({ type: 'wantedLevel', level })
  },
  primarySkills: {
    pay: (wanted, { hero, definitions }) =>
      getHeroPrimarySkills({ entity: hero, definitions }).every(
        ({ key, value }) => value >= (wanted[key] ?? 0)
      )
        ? FREE
        : null,
    describe: (wanted) =>
      listOf(
        PRIMARY_SKILLS.filter(({ key }) => wanted[key]).map(
          ({ key, name }) => `${wanted[key]} ${name}`
        )
      ),
    pictured: (primarySkills) => ({ type: 'wantedPrimarySkills', primarySkills })
  },
  resources: {
    pay: (wanted, context) =>
      canAfford(treasuryOf(context), wanted) ? { cost: wanted, left: {} } : null,
    describe: (wanted, definitions) =>
      listOf(
        Object.entries(wanted).map(
          ([type, amount]) => `${amount} ${definitions.resources?.[type]?.name ?? type}`
        )
      ),
    pictured: (resources) => ({ type: 'resources', resources })
  },
  artifacts: {
    pay: (wanted, { hero, definitions }) => {
      const artifacts = giveUpArtifacts(hero.artifacts, wanted, definitions)
      return artifacts && { cost: {}, left: { artifacts }, handedOver: { artifacts: wanted } }
    },
    describe: (wanted, definitions) =>
      listOf(wanted.map((id) => artifactDefinition(id, definitions)?.name ?? id)),
    pictured: (wanted) => wanted.map((artifact) => ({ type: 'artifact', artifact }))
  },
  creatures: {
    pay: (wanted, { hero, entity }) => {
      const army = giveUpCreatures(hero.army, wanted)
      const keepsAnArmy = army?.some(Boolean) || entity.reward?.creatures?.length > 0
      return army && keepsAnArmy
        ? { cost: {}, left: { army }, handedOver: { creatures: wanted } }
        : null
    },
    describe: (wanted, definitions) =>
      listOf(
        wanted.map(
          ({ creature, count }) =>
            definitions.monsters?.[creature]?.[count === 1 ? 'name' : 'namePlural'] ?? creature
        )
      ),
    pictured: (joined) => ({ type: 'creatures', joined })
  },
  hero: {
    pay: (name, { hero }) => (hero.name === name ? FREE : null),
    describe: (name) => name,
    pictured: (name) => ({ type: 'wantedHero', name })
  },
  player: {
    pay: (player, { state, heroId }) => (heroOwner(state, heroId) === player ? FREE : null),
    describe: (player) => player,
    pictured: (player) => ({ type: 'wantedFlag', player }),
    isLogged: false
  },
  beatenHero: {
    isToBeat: true,
    pay: (name, { state, heroId }) =>
      isHeroNamedBeatenBy(state, name, heroOwner(state, heroId)) ? FREE : null,
    describe: (name) => name,
    pictured: (name) => ({ type: 'wantedHero', name })
  },
  beatenMonster: {
    isToBeat: true,
    pay: (entityId, { state, heroId }) =>
      isTargetBeatenBy(state, entityId, heroOwner(state, heroId)) ? FREE : null,
    describe: (entityId, definitions, state) => {
      const { creature } = questTarget(state, entityId)
      return definitions.monsters?.[creature]?.namePlural ?? creature
    },
    region: (entityId, state) => questTarget(state, entityId).region,
    pictured: (entityId, state) => ({
      type: 'wantedCreature',
      creature: questTarget(state, entityId).creature
    })
  }
})

export const QUEST_KIND_NAMES = Object.freeze(Object.keys(QUEST_KINDS))

const daysLeft = (state, { lastDay = Number.POSITIVE_INFINITY }) => lastDay - turnNumber(state)

function openQuest(state, entity) {
  if (!entity.quest || isQuestCompleted(state, entity.id) || daysLeft(state, entity.quest) < 0) {
    return null
  }
  const kind = QUEST_KIND_NAMES.find((name) => entity.quest[name] !== undefined)
  return kind ? { kind, wanted: entity.quest[kind], ...QUEST_KINDS[kind] } : null
}

function questText({ state, entity, definitions }, quest, key) {
  const definition = visitableDefinition(definitions, entity)
  const values = visitableValues(state, entity.id)
  const texts = definition.quests[values.variant ?? 0]
  return fillText(
    quest ? texts[quest.kind][key] : texts[key],
    definition,
    {
      ...values,
      wanted: quest?.describe(quest.wanted, definitions, state),
      region: quest?.region?.(quest.wanted, state)
    },
    definitions
  )
}

function withTimeLimit(text, { state, entity, definitions }) {
  if (entity.quest.lastDay === undefined) {
    return text
  }
  const definition = visitableDefinition(definitions, entity)
  const days = daysLeft(state, entity.quest)
  return `${text} ${fillText(definition.timeLimit, definition, { days }, definitions)}`
}

function questReward(context, left) {
  const paidContext = { ...context, hero: { ...context.hero, ...left } }
  const notices = contentsNotices(context.entity.reward, paidContext, treasuryOf(context))
  return notices.flatMap(({ gains }) => gains)
}

const refused = (message, shownGains = []) => ({
  outcome: 'refused',
  message,
  gains: [],
  shownGains,
  cost: {}
})

export function visitQuestGiver(context) {
  const { state, entity, heroId } = context
  const quest = openQuest(state, entity)
  if (!quest) {
    return refused(questText(context, null, 'empty'))
  }

  const isTold = hasBeenInside(state, entity.id, heroOwner(state, heroId))
  const pictured = [quest.pictured(quest.wanted, state)].flat()
  const payment = quest.pay(quest.wanted, context)
  if (!payment) {
    const text = questText(context, quest, isTold ? 'progress' : 'quest')
    return refused(withTimeLimit(text, context), pictured)
  }
  return {
    outcome: 'question',
    message: questText(context, quest, 'complete'),
    gains: questReward(context, payment.left),
    cost: payment.cost,
    notices: isTold
      ? []
      : [{ message: withTimeLimit(questText(context, quest, 'quest'), context), gains: pictured }]
  }
}

function withLearning(reward, { hero }) {
  if (!reward.experience) {
    return reward
  }
  const secondarySkills = (reward.secondarySkills ?? []).reduce(
    learnSecondarySkill,
    hero.secondarySkills
  )
  return {
    ...reward,
    experience: experienceWithLearning({ ...hero, secondarySkills }, reward.experience)
  }
}

const leavesTheMap = ({ definitions, entity }) =>
  visitableDefinition(definitions, entity).goneOnceDone ? { removesEntity: true, notices: [] } : {}

export function completeQuest(context) {
  const quest = openQuest(context.state, context.entity)
  const payment = quest?.pay(quest.wanted, context)
  if (!payment) {
    return null
  }
  const { cost, left, handedOver } = payment
  const gains = questReward(context, left)
  return {
    cost,
    ...leavesTheMap(context),
    gains,
    completedQuest: { handedOver, reward: withLearning(rewardOf(gains), context) }
  }
}

function questKnownToPlayer(state, entity) {
  return hasBeenInside(state, entity.id, viewingPlayer(state)) ? openQuest(state, entity) : null
}

export function questStatusText(state, entity, definitions) {
  const quest = questKnownToPlayer(state, entity)
  return quest && questText({ state, entity, definitions }, quest, 'rollover')
}

export function withQuestGiverName(state, entity, definitions) {
  const definition = visitableDefinition(definitions, entity ?? undefined)
  if (!definition.holdsQuest || !questKnownToPlayer(state, entity)) {
    return entity
  }
  const values = visitableValues(state, entity.id)
  return { ...entity, displayName: fillText(definition.toldName, definition, values, definitions) }
}

export function playerQuests(state, entities, definitions) {
  const quests = entities.flatMap((entity) => {
    const quest = questKnownToPlayer(state, entity)
    if (!quest || quest.isLogged === false) {
      return []
    }
    const definition = visitableDefinition(definitions, entity)
    const { displayName } = withQuestGiverName(state, entity, definitions)
    return [
      {
        entity,
        name: displayName ?? definition.name,
        wanted: [quest.pictured(quest.wanted, state)].flat(),
        isToBeat: Boolean(quest.isToBeat),
        isGuard: Boolean(definition.goneOnceDone)
      }
    ]
  })
  return [...quests.filter(({ isGuard }) => !isGuard), ...quests.filter(({ isGuard }) => isGuard)]
}
