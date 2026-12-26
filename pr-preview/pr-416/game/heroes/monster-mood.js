import { heroStrength } from './computer-strength.js'
import { getArmyStrength } from './monster-stacks.js'
import { secondarySkillLevel } from './secondary-skills.js'

export const DEFAULT_DISPOSITION = 'AGGRESSIVE'

const MOOD_RANGES = Object.freeze({
  COMPLIANT: [-4, -4],
  FRIENDLY: [1, 7],
  AGGRESSIVE: [1, 10],
  HOSTILE: [4, 10],
  SAVAGE: [10, 10]
})

const DIPLOMACY_VALUE = Object.freeze({ BASIC: 2, ADVANCED: 3, EXPERT: 4 })
const DIPLOMACY_WITHOUT_SKILL = 1

function diplomacyValue(hero) {
  return DIPLOMACY_VALUE[secondarySkillLevel(hero, 'DIPLOMACY')] ?? DIPLOMACY_WITHOUT_SKILL
}

export function rollMood(disposition, roll) {
  const [lowest, highest] = MOOD_RANGES[disposition] ?? MOOD_RANGES[DEFAULT_DISPOSITION]
  return lowest + Math.min(Math.floor(roll * (highest - lowest + 1)), highest - lowest)
}

function strengthValue(ratio) {
  if (ratio >= 7) {
    return 11
  }
  if (ratio >= 1) {
    return Math.floor(2 * (ratio - 1))
  }
  if (ratio >= 0.5) {
    return -1
  }
  return ratio >= 1 / 3 ? -2 : -3
}

function isSameKind(creature, other, monsters) {
  return (
    creature === other ||
    monsters?.[creature]?.upgradesTo === other ||
    monsters?.[other]?.upgradesTo === creature
  )
}

function sympathy(army, creature, monsters) {
  const stacks = army.filter(Boolean)
  const total = stacks.reduce((sum, { count }) => sum + count, 0)
  const sameKind = stacks
    .filter((stack) => isSameKind(stack.creature, creature, monsters))
    .reduce((sum, { count }) => sum + count, 0)
  if (sameKind * 2 > total) {
    return 2
  }
  return sameKind > 0 ? 1 : 0
}

export const MEETING_FIGHT = 'FIGHT'
export const MEETING_JOIN = 'JOIN'
export const MEETING_OFFER = 'OFFER'
export const MEETING_FLEE = 'FLEE'

const OFFER_REACH = 2

function meetingKind(charisma, persuasion, mood) {
  if (charisma < mood) {
    return MEETING_FIGHT
  }
  if (persuasion >= mood) {
    return MEETING_JOIN
  }
  return persuasion + OFFER_REACH >= mood ? MEETING_OFFER : MEETING_FLEE
}

export function meetingWith({ hero, creature, count, mood, definitions }) {
  const monsterStrength = getArmyStrength([{ creature, count }], definitions)
  const ratio = heroStrength(hero, definitions) / monsterStrength
  const persuasion =
    diplomacyValue(hero) + sympathy(hero.army ?? [], creature, definitions?.monsters)
  const charisma = strengthValue(ratio) + persuasion
  return {
    kind: meetingKind(charisma, persuasion, mood),
    fleesWhenRefused: charisma > mood
  }
}
