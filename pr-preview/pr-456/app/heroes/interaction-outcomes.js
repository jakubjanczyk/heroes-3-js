import { BATTLE_DEFENDER_ARTIFACT_GUARDS } from '../../game/heroes/artifacts.js'
import { BORDER_GUARD_NO_KEY, BORDER_GUARD_PASS_QUESTION } from '../../game/heroes/border-guard.js'
import { BATTLE_DEFENDER_ENEMY_HERO } from '../../game/heroes/enemy-hero-battle.js'
import {
  INTERACTION_OUTCOME_KIND_ARTIFACT_PICKED_UP,
  INTERACTION_OUTCOME_KIND_BATTLE_STARTED,
  INTERACTION_OUTCOME_KIND_BONUS_OBJECT_VISITED,
  INTERACTION_OUTCOME_KIND_BORDER_GUARD_MET,
  INTERACTION_OUTCOME_KIND_DEN_OF_THIEVES_VISITED,
  INTERACTION_OUTCOME_KIND_DWELLING_VISITED,
  INTERACTION_OUTCOME_KIND_GARRISON_ATTACKED,
  INTERACTION_OUTCOME_KIND_HERO_ATTACKED,
  INTERACTION_OUTCOME_KIND_HEROES_MET,
  INTERACTION_OUTCOME_KIND_HILL_FORT_VISITED,
  INTERACTION_OUTCOME_KIND_MARKET_VISITED,
  INTERACTION_OUTCOME_KIND_MINE_ENTERED,
  INTERACTION_OUTCOME_KIND_MONOLITH_ENTERED,
  INTERACTION_OUTCOME_KIND_MONOLITH_EXIT_VISITED,
  INTERACTION_OUTCOME_KIND_PRISON_VISITED,
  INTERACTION_OUTCOME_KIND_REFUGEE_CAMP_VISITED,
  INTERACTION_OUTCOME_KIND_RESOURCE_COLLECTED,
  INTERACTION_OUTCOME_KIND_RESOURCE_GENERATOR_VISITED,
  INTERACTION_OUTCOME_KIND_TOWN_VISITED,
  INTERACTION_OUTCOME_KIND_TREASURE_CHEST_FOUND,
  INTERACTION_OUTCOME_KIND_UNIVERSITY_VISITED,
  INTERACTION_OUTCOME_KIND_WAR_MACHINE_FACTORY_VISITED,
  INTERACTION_OUTCOME_KIND_WHIRLPOOL_ENTERED
} from '../../game/heroes/interaction-kinds.js'
import { BATTLE_DEFENDER_DWELLING_GUARDS } from '../../game/heroes/map-dwellings.js'
import { BATTLE_DEFENDER_MAP_GARRISON } from '../../game/heroes/map-garrison.js'
import { MONOLITH_NO_LONGER_WORKS } from '../../game/heroes/map-gates.js'
import {
  BATTLE_DEFENDER_MINE_GARRISON,
  BATTLE_DEFENDER_MINE_GUARDS
} from '../../game/heroes/mine-battles.js'
import { describeMonsterGroupInText } from '../../game/heroes/monster-count.js'
import { MEETING_FLEE, MEETING_JOIN, MEETING_OFFER } from '../../game/heroes/monster-mood.js'
import { PRISON_FREED, PRISON_NO_ROOM } from '../../game/heroes/prison.js'
import { BATTLE_DEFENDER_TOWN_GARRISON } from '../../game/heroes/town-garrison.js'
import { TREASURE_CHEST_GOLD_RESOURCE } from '../../game/heroes/treasure-chest.js'
import { APP_FACT_ENTITY_REMOVED, APP_FACT_HERO_FREED } from '../events.js'
import {
  APP_COMMAND_DWELLING_RECRUIT_REQUESTED,
  APP_COMMAND_HERO_EXPERIENCE_GAIN_REQUESTED,
  APP_COMMAND_HEROES_SPELLS_TEACH_REQUESTED,
  APP_COMMAND_HILL_FORT_OPEN_REQUESTED,
  APP_COMMAND_MAP_GATE_ENTER_REQUESTED,
  APP_COMMAND_MAP_OBJECT_VISIT_REQUESTED,
  APP_COMMAND_MARKETPLACE_OPEN_REQUESTED,
  APP_COMMAND_REFUGEE_CAMP_VISIT_REQUESTED,
  APP_COMMAND_THIEVES_GUILD_OPEN_REQUESTED,
  APP_COMMAND_UNIVERSITY_OPEN_REQUESTED,
  APP_COMMAND_WAR_MACHINE_FACTORY_OPEN_REQUESTED,
  APP_FACT_ARTIFACT_PICKED_UP,
  APP_FACT_BATTLE_STARTED,
  APP_FACT_HERO_ARMY_CHANGED,
  APP_FACT_MONSTER_MOOD_ROLLED,
  APP_FACT_RESOURCE_COLLECTED,
  APP_FACT_RESOURCES_SPENT,
  APP_FACT_TOWN_VISITED,
  APP_FACT_TREASURE_CHEST_OPENED,
  APP_UI_DWELLING_RECRUIT_OPEN_REQUESTED,
  APP_UI_HERO_EXCHANGE_OPEN_REQUESTED
} from './events.js'
import { getChestExperiencePicture, getChestGoldPicture } from './presentation/adventure-sprites.js'

// The chest dialog's title and text.
const TREASURE_CHEST_TITLE = 'Chest'
const TREASURE_CHEST_MESSAGE =
  'After scouring the area, you fall upon a hidden treasure cache. You may take the gold or ' +
  'distribute it to the peasants for experience. Which do you choose?'

function findArtifactInChest(outcome, opened) {
  return {
    modal: {
      interactionKind: outcome.kind,
      entityId: outcome.entityId,
      entityType: outcome.entityType,
      title: TREASURE_CHEST_TITLE,
      message: `After scouring the area, you fall upon a hidden chest, containing the ancient artifact '${outcome.artifactName}'.`
    },
    factsOnModalClosed: [opened({ choice: 'artifact', artifact: outcome.artifact })]
  }
}

function askToFightGuards(outcome) {
  const { creature, count } = outcome.guards
  const guards = describeMonsterGroupInText(count, outcome.creaturePlural)
  return {
    modal: {
      interactionKind: outcome.kind,
      entityId: outcome.entityId,
      entityType: outcome.entityType,
      title: null,
      message: `Much to your dismay, the ${outcome.dwellingName} is guarded by ${guards}. Do you wish to fight the guards?`,
      isQuestion: true
    },
    factsOnModalClosed: [],
    otherPlayersChoice: 'yes',
    eventsByChoice: {
      yes: [
        {
          type: APP_FACT_BATTLE_STARTED,
          detail: {
            ...battleStartDetail(outcome),
            defender: { kind: BATTLE_DEFENDER_DWELLING_GUARDS, creature, count }
          }
        }
      ]
    }
  }
}

const GUARDED_ARTIFACT_MESSAGE =
  "Through a clearing you observe an ancient artifact. Unfortunately, it's guarded. " +
  'Do you want to fight the guards for the artifact?'

function askToFightArtifactGuards(outcome) {
  return {
    modal: {
      interactionKind: outcome.kind,
      entityId: outcome.entityId,
      entityType: outcome.entityType,
      title: 'Artifact',
      message: GUARDED_ARTIFACT_MESSAGE,
      isQuestion: true
    },
    factsOnModalClosed: [],
    otherPlayersChoice: 'yes',
    eventsByChoice: {
      yes: [
        {
          type: APP_FACT_BATTLE_STARTED,
          detail: {
            ...battleStartDetail(outcome),
            defender: { kind: BATTLE_DEFENDER_ARTIFACT_GUARDS, stacks: outcome.guards },
            artifact: outcome.artifact
          }
        }
      ]
    }
  }
}

const ABANDONED_MINE_MESSAGE =
  'You come upon an abandoned mine.  The mine appears to be infested with Troglodytes.  ' +
  'Do you wish to enter?'

const LEFT_GUARDS_MESSAGE =
  'Unfortunately, it appears that the owner has left some guards.  Do you wish to fight them?'

function askToFightInMine(outcome, { message, defender }) {
  return {
    modal: {
      interactionKind: outcome.kind,
      entityId: outcome.entityId,
      entityType: outcome.entityType,
      title: null,
      message,
      isQuestion: true
    },
    factsOnModalClosed: [],
    otherPlayersChoice: 'yes',
    eventsByChoice: {
      yes: [
        {
          type: APP_FACT_BATTLE_STARTED,
          detail: {
            ...battleStartDetail(outcome),
            defender
          }
        }
      ]
    }
  }
}

function enterMine(outcome) {
  if (outcome.guards) {
    return askToFightInMine(outcome, {
      message: ABANDONED_MINE_MESSAGE,
      defender: { kind: BATTLE_DEFENDER_MINE_GUARDS, stacks: outcome.guards }
    })
  }
  if (outcome.garrison) {
    return askToFightInMine(outcome, {
      message: LEFT_GUARDS_MESSAGE,
      defender: { kind: BATTLE_DEFENDER_MINE_GARRISON, stacks: outcome.garrison }
    })
  }
  return { facts: [] }
}

const FULL_LOAD_MESSAGE = 'You cannot pick up this artifact, you already have a full load!'

function tellBackpackIsFull(outcome) {
  return {
    modal: {
      interactionKind: outcome.kind,
      entityId: outcome.entityId,
      entityType: outcome.entityType,
      title: null,
      message: FULL_LOAD_MESSAGE
    },
    factsOnModalClosed: []
  }
}

function pickUpArtifact(outcome) {
  if (outcome.guards) {
    return askToFightArtifactGuards(outcome)
  }
  if (outcome.cannotCarry) {
    return tellBackpackIsFull(outcome)
  }
  return {
    facts: [
      {
        type: APP_FACT_ARTIFACT_PICKED_UP,
        detail: { ...toEntityFactDetail(outcome), artifact: outcome.artifact }
      }
    ]
  }
}

function toEntityFactDetail(outcome) {
  return {
    heroId: outcome.heroId,
    entityId: outcome.entityId,
    entityType: outcome.entityType,
    tile: outcome.tile
  }
}

function battleStartDetail(outcome) {
  return { ...toEntityFactDetail(outcome), formationAnchor: 'rear' }
}

function monsterMoodRolled(outcome) {
  if (outcome.rolledMood === undefined) {
    return []
  }
  return [
    {
      type: APP_FACT_MONSTER_MOOD_ROLLED,
      detail: { entityId: outcome.entityId, mood: outcome.rolledMood }
    }
  ]
}

function monsterQuestion(outcome, message, title = null) {
  return {
    interactionKind: outcome.kind,
    entityId: outcome.entityId,
    entityType: outcome.entityType,
    title,
    message,
    isQuestion: true
  }
}

function monsterMessage(outcome, message) {
  return { ...monsterQuestion(outcome, message), isQuestion: false }
}

function battleWithMonsters(outcome) {
  return {
    type: APP_FACT_BATTLE_STARTED,
    detail: {
      ...battleStartDetail(outcome),
      count: outcome.count,
      stacks: outcome.stacks,
      battlefieldObstacles: outcome.battlefieldObstacles
    }
  }
}

function groupLeaves({ entityId, player }) {
  return { type: APP_FACT_ENTITY_REMOVED, detail: { entityId, player } }
}

function askToPursue(outcome) {
  return {
    modal: monsterQuestion(
      outcome,
      `The ${outcome.creaturePlural}, awed by the power of your forces, begin to scatter.  Do you wish to pursue and engage them?`
    ),
    otherPlayersChoice: 'yes',
    eventsByChoice: { yes: [battleWithMonsters(outcome)], no: [groupLeaves(outcome)] }
  }
}

function offerRefused(outcome) {
  if (outcome.fleesWhenRefused) {
    return askToPursue(outcome)
  }
  return {
    modal: monsterMessage(outcome, 'Insulted by your refusal of their offer, the monsters attack!'),
    factsOnModalClosed: [battleWithMonsters(outcome)]
  }
}

function joinFacts(outcome, price) {
  if (!outcome.joinedArmy) {
    return [groupLeaves(outcome)]
  }
  const payment =
    price > 0
      ? [
          {
            type: APP_FACT_RESOURCES_SPENT,
            detail: { player: outcome.player, resources: { GOLD_PILE: price } }
          }
        ]
      : []
  return [
    ...payment,
    {
      type: APP_FACT_HERO_ARMY_CHANGED,
      detail: { heroId: outcome.heroId, army: outcome.joinedArmy }
    },
    groupLeaves(outcome)
  ]
}

function computerChoice(outcome, isFree) {
  return outcome.joinedArmy && (isFree || outcome.canAfford) ? 'yes' : 'fight'
}

function offerToJoin(outcome) {
  const isFree = outcome.meeting === MEETING_JOIN
  const price = isFree ? 0 : outcome.price
  const modal = isFree
    ? monsterQuestion(
        outcome,
        `A group of ${outcome.creaturePlural} with a desire for greater glory wish to join you.  Do you accept?`,
        'Followers'
      )
    : monsterQuestion(
        outcome,
        `The ${outcome.creaturePlural} is swayed by your diplomatic tongue, and offers to join your army for the sum of ${price} gold.  Do you accept?`
      )
  const canPay = isFree || outcome.canAfford
  const notEnoughGold = {
    modal: monsterMessage(outcome, "You don't have enough gold"),
    nextByChoice: { closed: offerRefused(outcome) }
  }
  return {
    modal,
    otherPlayersChoice: computerChoice(outcome, isFree),
    eventsByChoice: {
      yes: canPay ? joinFacts(outcome, price) : [],
      fight: [battleWithMonsters(outcome)]
    },
    nextByChoice: { ...(canPay ? {} : { yes: notEnoughGold }), no: offerRefused(outcome) }
  }
}

function meetMonsters(outcome) {
  const moodRolled = monsterMoodRolled(outcome)
  if (outcome.meeting === MEETING_FLEE) {
    return { facts: moodRolled, ...askToPursue(outcome) }
  }
  if (outcome.meeting === MEETING_JOIN || outcome.meeting === MEETING_OFFER) {
    return { facts: moodRolled, ...offerToJoin(outcome) }
  }
  return { facts: [...moodRolled, battleWithMonsters(outcome)] }
}

function meetBorderGuard(outcome) {
  const modal = {
    interactionKind: outcome.kind,
    entityId: outcome.entityId,
    entityType: outcome.entityType,
    title: null
  }
  if (!outcome.hasKey) {
    return { modal: { ...modal, message: BORDER_GUARD_NO_KEY }, factsOnModalClosed: [] }
  }
  return {
    modal: { ...modal, message: BORDER_GUARD_PASS_QUESTION, isQuestion: true },
    factsOnModalClosed: [],
    eventsByChoice: {
      yes: [{ type: APP_FACT_ENTITY_REMOVED, detail: { entityId: outcome.entityId } }]
    }
  }
}

const DEN_OF_THIEVES_TITLE = 'Den of Thieves'
const DEN_OF_THIEVES_MESSAGE =
  'Searching through the underbrush, you find the secret entrance to the Den of Thieves.  ' +
  'An old "acquaintance" fills you in on all he has learned since your last meeting.'

function visitDenOfThieves(outcome) {
  return {
    modal: {
      interactionKind: outcome.kind,
      entityId: outcome.entityId,
      entityType: outcome.entityType,
      title: DEN_OF_THIEVES_TITLE,
      message: DEN_OF_THIEVES_MESSAGE
    },
    factsOnModalClosed: [
      {
        type: APP_COMMAND_THIEVES_GUILD_OPEN_REQUESTED,
        detail: { entityId: outcome.entityId },
        viewingPlayerOnly: true
      }
    ]
  }
}

function freePrisoner(outcome) {
  const { entityId, entityType, tile, freed } = outcome
  const modal = { interactionKind: outcome.kind, entityId, entityType, title: null }
  if (!freed) {
    return { modal: { ...modal, message: PRISON_NO_ROOM } }
  }
  return {
    facts: [
      { type: APP_FACT_ENTITY_REMOVED, detail: { entityId } },
      { type: APP_FACT_HERO_FREED, detail: { ...freed, entityId, tile } }
    ],
    modal: { ...modal, message: PRISON_FREED }
  }
}

const enterMapGate = ({ heroId, entityId }) => ({
  facts: [{ type: APP_COMMAND_MAP_GATE_ENTER_REQUESTED, detail: { heroId, entityId } }]
})

// Every event the outcomes below can emit, declared so the interaction module may emit them.
export const heroesOutcomeEvents = Object.freeze([
  APP_FACT_ARTIFACT_PICKED_UP,
  APP_COMMAND_MAP_GATE_ENTER_REQUESTED,
  APP_COMMAND_THIEVES_GUILD_OPEN_REQUESTED,
  APP_COMMAND_DWELLING_RECRUIT_REQUESTED,
  APP_UI_DWELLING_RECRUIT_OPEN_REQUESTED,
  APP_FACT_BATTLE_STARTED,
  APP_FACT_ENTITY_REMOVED,
  APP_FACT_HERO_ARMY_CHANGED,
  APP_FACT_HERO_FREED,
  APP_FACT_MONSTER_MOOD_ROLLED,
  APP_FACT_RESOURCE_COLLECTED,
  APP_FACT_RESOURCES_SPENT,
  APP_FACT_TOWN_VISITED,
  APP_FACT_TREASURE_CHEST_OPENED,
  APP_COMMAND_HERO_EXPERIENCE_GAIN_REQUESTED,
  APP_COMMAND_MAP_OBJECT_VISIT_REQUESTED,
  APP_COMMAND_HILL_FORT_OPEN_REQUESTED,
  APP_COMMAND_UNIVERSITY_OPEN_REQUESTED,
  APP_COMMAND_WAR_MACHINE_FACTORY_OPEN_REQUESTED,
  APP_COMMAND_REFUGEE_CAMP_VISIT_REQUESTED,
  APP_COMMAND_MARKETPLACE_OPEN_REQUESTED,
  APP_UI_HERO_EXCHANGE_OPEN_REQUESTED,
  APP_COMMAND_HEROES_SPELLS_TEACH_REQUESTED
])

export const heroesOutcomeEffects = Object.freeze({
  [INTERACTION_OUTCOME_KIND_BORDER_GUARD_MET]: meetBorderGuard,
  [INTERACTION_OUTCOME_KIND_ARTIFACT_PICKED_UP]: pickUpArtifact,
  [INTERACTION_OUTCOME_KIND_BATTLE_STARTED]: meetMonsters,
  [INTERACTION_OUTCOME_KIND_DEN_OF_THIEVES_VISITED]: visitDenOfThieves,
  [INTERACTION_OUTCOME_KIND_MONOLITH_ENTERED]: enterMapGate,
  [INTERACTION_OUTCOME_KIND_WHIRLPOOL_ENTERED]: enterMapGate,
  [INTERACTION_OUTCOME_KIND_MONOLITH_EXIT_VISITED]: (outcome) => ({
    modal: {
      interactionKind: outcome.kind,
      entityId: outcome.entityId,
      entityType: outcome.entityType,
      title: null,
      message: MONOLITH_NO_LONGER_WORKS
    }
  }),
  [INTERACTION_OUTCOME_KIND_DWELLING_VISITED]: (outcome) => {
    const dwelling = { heroId: outcome.heroId, entityId: outcome.entityId }
    if (outcome.guards) {
      return askToFightGuards(outcome)
    }

    if (!outcome.isFree) {
      return { facts: [{ type: APP_UI_DWELLING_RECRUIT_OPEN_REQUESTED, detail: dwelling }] }
    }

    return {
      modal: {
        interactionKind: outcome.kind,
        entityId: outcome.entityId,
        entityType: outcome.entityType,
        title: null,
        message: `Would you like to recruit ${outcome.creaturePlural}?`,
        isQuestion: true
      },
      factsOnModalClosed: [],
      eventsByChoice: {
        yes: [{ type: APP_COMMAND_DWELLING_RECRUIT_REQUESTED, detail: dwelling }]
      }
    }
  },
  [INTERACTION_OUTCOME_KIND_HERO_ATTACKED]: (outcome) => ({
    facts: [
      {
        type: APP_FACT_BATTLE_STARTED,
        detail: {
          ...battleStartDetail(outcome),
          defender: {
            kind: BATTLE_DEFENDER_ENEMY_HERO,
            heroId: outcome.entityId,
            ...(outcome.townId ? { townId: outcome.townId } : {})
          }
        }
      }
    ]
  }),
  [INTERACTION_OUTCOME_KIND_HEROES_MET]: (outcome) => ({
    facts: [
      {
        type: APP_UI_HERO_EXCHANGE_OPEN_REQUESTED,
        detail: { heroId: outcome.heroId, otherHeroId: outcome.entityId }
      },
      {
        type: APP_COMMAND_HEROES_SPELLS_TEACH_REQUESTED,
        detail: { heroIds: { left: outcome.heroId, right: outcome.entityId } }
      }
    ]
  }),
  [INTERACTION_OUTCOME_KIND_MINE_ENTERED]: enterMine,
  [INTERACTION_OUTCOME_KIND_RESOURCE_COLLECTED]: (outcome) => ({
    facts: [
      {
        type: APP_FACT_RESOURCE_COLLECTED,
        detail: { ...toEntityFactDetail(outcome), amount: outcome.amount }
      }
    ]
  }),
  [INTERACTION_OUTCOME_KIND_RESOURCE_GENERATOR_VISITED]: (outcome) => ({
    facts: [
      {
        type: APP_COMMAND_MAP_OBJECT_VISIT_REQUESTED,
        detail: { heroId: outcome.heroId, entityId: outcome.entityId }
      }
    ]
  }),
  [INTERACTION_OUTCOME_KIND_HILL_FORT_VISITED]: (outcome) => ({
    facts: [{ type: APP_COMMAND_HILL_FORT_OPEN_REQUESTED, detail: { entityId: outcome.entityId } }]
  }),
  [INTERACTION_OUTCOME_KIND_UNIVERSITY_VISITED]: (outcome) => ({
    facts: [{ type: APP_COMMAND_UNIVERSITY_OPEN_REQUESTED, detail: { entityId: outcome.entityId } }]
  }),
  [INTERACTION_OUTCOME_KIND_WAR_MACHINE_FACTORY_VISITED]: (outcome) => ({
    modal: {
      interactionKind: outcome.kind,
      entityId: outcome.entityId,
      entityType: outcome.entityType,
      title: null,
      message: 'Would you like to purchase War Machines?',
      isQuestion: true
    },
    factsOnModalClosed: [],
    eventsByChoice: {
      yes: [
        {
          type: APP_COMMAND_WAR_MACHINE_FACTORY_OPEN_REQUESTED,
          detail: { heroId: outcome.heroId, entityId: outcome.entityId }
        }
      ]
    }
  }),
  [INTERACTION_OUTCOME_KIND_PRISON_VISITED]: freePrisoner,
  [INTERACTION_OUTCOME_KIND_REFUGEE_CAMP_VISITED]: (outcome) => ({
    facts: [
      {
        type: APP_COMMAND_REFUGEE_CAMP_VISIT_REQUESTED,
        detail: { heroId: outcome.heroId, entityId: outcome.entityId }
      }
    ]
  }),
  [INTERACTION_OUTCOME_KIND_MARKET_VISITED]: (outcome) => ({
    facts: [
      { type: APP_COMMAND_MARKETPLACE_OPEN_REQUESTED, detail: { entityId: outcome.entityId } }
    ]
  }),
  [INTERACTION_OUTCOME_KIND_BONUS_OBJECT_VISITED]: (outcome) => ({
    facts: [
      {
        type: APP_COMMAND_MAP_OBJECT_VISIT_REQUESTED,
        detail: { heroId: outcome.heroId, entityId: outcome.entityId, tile: outcome.tile }
      }
    ]
  }),
  [INTERACTION_OUTCOME_KIND_GARRISON_ATTACKED]: (outcome) => ({
    facts: [
      {
        type: APP_FACT_BATTLE_STARTED,
        detail: {
          ...battleStartDetail(outcome),
          defender: { kind: BATTLE_DEFENDER_MAP_GARRISON, stacks: outcome.garrison }
        }
      }
    ]
  }),
  [INTERACTION_OUTCOME_KIND_TOWN_VISITED]: (outcome) => ({
    facts: [
      outcome.garrison
        ? {
            type: APP_FACT_BATTLE_STARTED,
            detail: {
              ...battleStartDetail(outcome),
              defender: { kind: BATTLE_DEFENDER_TOWN_GARRISON, stacks: outcome.garrison }
            }
          }
        : {
            type: APP_FACT_TOWN_VISITED,
            detail: toEntityFactDetail(outcome),
            viewingPlayerOnly: true
          }
    ]
  }),
  // The player picks the gold or the experience; nothing happens until they confirm with OK. A
  // computer hero takes the experience.
  [INTERACTION_OUTCOME_KIND_TREASURE_CHEST_FOUND]: (outcome) => {
    const opened = (detail) => ({
      type: APP_FACT_TREASURE_CHEST_OPENED,
      detail: { ...toEntityFactDetail(outcome), ...detail }
    })
    if (outcome.artifact) {
      return findArtifactInChest(outcome, opened)
    }
    if (!outcome.rewards) {
      return null
    }

    const { gold, experience } = outcome.rewards
    return {
      modal: {
        interactionKind: outcome.kind,
        entityId: outcome.entityId,
        entityType: outcome.entityType,
        title: TREASURE_CHEST_TITLE,
        message: TREASURE_CHEST_MESSAGE,
        choices: [
          {
            id: 'gold',
            amount: gold,
            label: `${gold} gold`,
            picture: getChestGoldPicture()
          },
          {
            id: 'experience',
            amount: experience,
            label: `${experience} experience`,
            picture: getChestExperiencePicture()
          }
        ]
      },
      factsOnModalClosed: [],
      otherPlayersChoice: 'experience',
      eventsByChoice: {
        gold: [opened({ choice: 'gold', resources: { [TREASURE_CHEST_GOLD_RESOURCE]: gold } })],
        experience: [
          opened({ choice: 'experience' }),
          {
            type: APP_COMMAND_HERO_EXPERIENCE_GAIN_REQUESTED,
            detail: { heroId: outcome.heroId, amount: experience }
          }
        ]
      }
    }
  }
})
