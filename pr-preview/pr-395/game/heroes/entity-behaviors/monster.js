import { heroOwner } from '../../state/queries.js'
import { addToArmy } from '../creature-recruitment.js'
import {
  INTERACTION_OUTCOME_KIND_BATTLE_STARTED,
  MOVEMENT_INTERACTION_KIND_MONSTER_COMBAT
} from '../interaction-kinds.js'
import { DEFAULT_DISPOSITION, MEETING_FIGHT, meetingWith, rollMood } from '../monster-mood.js'
import { heroById } from '../state/hero-details.js'
import { resourcesOf } from '../state/kingdoms.js'
import { monsterCount, monsterMood } from '../state/map-objects.js'

function moodOf({ entity, state, random }) {
  const saved = state ? monsterMood(state, entity.id) : null
  if (saved !== null) {
    return { mood: saved, isNew: false }
  }
  return { mood: rollMood(entity.disposition ?? DEFAULT_DISPOSITION, random()), isNew: true }
}

function joining({ hero, entity, count, state, heroId, definitions }) {
  const player = heroOwner(state, heroId)
  const price = count * (definitions?.monsters?.[entity.type]?.cost?.GOLD_PILE ?? 0)
  return {
    player,
    price,
    canAfford: (resourcesOf(state, player)?.GOLD_PILE ?? 0) >= price,
    joinedArmy: addToArmy(hero.army, entity.type, count)
  }
}

function meeting({ entity, count, state, heroId, definitions, random }) {
  const hero = state ? heroById(state, heroId) : null
  if (entity.neverFlees || !hero || typeof random !== 'function') {
    return { meeting: MEETING_FIGHT }
  }
  const { mood, isNew } = moodOf({ entity, state, random })
  const { kind, fleesWhenRefused } = meetingWith({
    hero,
    creature: entity.type,
    count,
    mood,
    definitions
  })
  return {
    rolledMood: isNew ? mood : undefined,
    meeting: kind,
    fleesWhenRefused,
    ...joining({ hero, entity, count, state, heroId, definitions })
  }
}

// Attacking a monster starts a battle; the monster leaves the map only once it is defeated.
// It also guards the 8 tiles around it: stepping onto one starts the battle too.
export const monsterBehavior = Object.freeze({
  kind: 'MONSTER',
  guardsSurroundings: true,
  arrivalInteraction: Object.freeze({
    movementInteractionKind: MOVEMENT_INTERACTION_KIND_MONSTER_COMBAT,
    outcomeKind: INTERACTION_OUTCOME_KIND_BATTLE_STARTED,
    requiresSteppingIntoTarget: false,
    definitionsKey: 'monsters',
    defaultName: 'Monster',
    resolveArrivalOutcome({ entity, tile, state, heroId, definitions, random }) {
      const count = monsterCount(state, entity.id) ?? entity.count
      return {
        kind: INTERACTION_OUTCOME_KIND_BATTLE_STARTED,
        entityId: entity.id,
        entityType: entity.type,
        creaturePlural: definitions?.monsters?.[entity.type]?.namePlural ?? entity.type,
        count,
        stacks: entity.stacks,
        battlefieldObstacles: entity.battlefieldObstacles,
        tile,
        ...meeting({ entity, count, state, heroId, definitions, random })
      }
    }
  })
})
