import { turnNumber } from '../../state/queries.js'
import { hasFullBackpack, randomArtifactOfClass } from '../artifacts.js'
import { calendarDateOfTurn } from '../calendar.js'
import { experienceToNextLevel } from '../hero-experience.js'
import { PRIMARY_SKILLS } from '../primary-skills.js'
import { maxSpellPoints } from '../spell-points.js'
import { fillValues } from './definitions.js'

function primarySkillsOf(reward) {
  return Object.fromEntries(
    PRIMARY_SKILLS.filter(({ key }) => reward[key]).map(({ key }) => [key, reward[key]])
  )
}

export function spellPointsAtPercentOfMax(hero, definitions, percentOfMax) {
  return Math.floor((maxSpellPoints({ entity: hero, definitions }) * percentOfMax) / 100)
}

export function bonusOnTheDay({ byDay, morale = 0, luck = 0 }, state) {
  if (!byDay) {
    return { morale, luck }
  }
  const { day } = calendarDateOfTurn(turnNumber(state))
  const bonus = byDay.find(({ days }) => !days || days.includes(day)) ?? {}
  return { morale: bonus.morale ?? 0, luck: bonus.luck ?? 0 }
}

function upgradedArmy({ upgrades }, army = []) {
  if (!army.some((stack) => upgrades[stack?.creature])) {
    return null
  }
  return army.map((stack) =>
    upgrades[stack?.creature] ? { ...stack, creature: upgrades[stack.creature] } : stack
  )
}

function drownedArmy(army, percent, definitions) {
  const drownedIn = (stack) =>
    stack && stack.count > 1 ? Math.ceil((stack.count * percent) / 100) : 0
  return {
    army: army.map((stack) =>
      drownedIn(stack) > 0 ? { ...stack, count: stack.count - drownedIn(stack) } : stack
    ),
    health: army.reduce(
      (sum, stack) =>
        sum + drownedIn(stack) * (definitions?.monsters?.[stack?.creature]?.health ?? 0),
      0
    )
  }
}

function isFirstWeekOfGame(state) {
  const { month, week } = calendarDateOfTurn(turnNumber(state))
  return month === 1 && week === 1
}

function rolledOneResource({ anyOf, amount, goldPerUnit }, random) {
  const resourceType = anyOf[Math.floor(random() * anyOf.length)]
  const rolled = amount.min + Math.floor(random() * (amount.max - amount.min + 1))
  return { [resourceType]: rolled, ...(goldPerUnit ? { GOLD_PILE: rolled * goldPerUnit } : {}) }
}

export function rolledResources(reward, { state, random }) {
  const { resources, firstWeek, oneOf, anyOf } = reward
  if (oneOf) {
    return oneOf[Math.floor(random() * oneOf.length)]
  }
  if (anyOf) {
    return rolledOneResource(reward, random)
  }
  return firstWeek && isFirstWeekOfGame(state) ? firstWeek : resources
}

// Each reward type turns the object's data into what the hero gains on this visit, or null when
// it gives nothing this time (no creature to upgrade). `describe` is the popup's line on it.
const REWARD_TYPES = Object.freeze({
  experience: {
    gain: ({ amount }) => ({ type: 'experience', amount }),
    describe: ({ amount }) => [`+${amount} Experience`]
  },
  level: {
    gain: (_reward, { hero }) => ({
      type: 'experience',
      amount: experienceToNextLevel(hero.experience ?? 0)
    }),
    describe: () => ['+1 level']
  },
  primarySkills: {
    gain: (reward) => ({ type: 'primarySkills', primarySkills: primarySkillsOf(reward) }),
    describe: (reward) =>
      PRIMARY_SKILLS.filter(({ key }) => reward[key]).map(
        ({ key, name }) => `+${reward[key]} ${name}`
      )
  },
  secondarySkill: {
    gain: ({ skill, level }) => ({ type: 'secondarySkill', skill, level })
  },
  spell: {
    gain: ({ spell }) => ({ type: 'spell', spell })
  },
  battleBonus: {
    gain: (reward, { state }) => ({ type: 'battleBonus', ...bonusOnTheDay(reward, state) })
  },
  movementPoints: {
    gain: ({ amount }) => ({ type: 'movementPoints', amount })
  },
  endsMovement: {
    gain: () => ({ type: 'endsMovement' })
  },
  weekMovementPoints: {
    gain: ({ amount }) => ({ type: 'weekMovementPoints', amount })
  },
  upgradeCreatures: {
    gain: (reward, { hero }) => {
      const army = upgradedArmy(reward, hero.army)
      return army && { type: 'upgradeCreatures', army }
    }
  },
  drownsCreatures: {
    gain: ({ percent }, { hero, definitions }) => {
      const { army, health } = drownedArmy(hero.army ?? [], percent, definitions)
      return health > 0 ? { type: 'drownsCreatures', army, experience: health } : null
    }
  },
  spellPoints: {
    gain: ({ percentOfMax }, { hero, definitions }) => ({
      type: 'spellPoints',
      spellPoints: spellPointsAtPercentOfMax(hero, definitions, percentOfMax)
    })
  },
  artifact: {
    gain: (reward, { hero, definitions, random }) => {
      if (hasFullBackpack(hero.artifacts)) {
        return reward.fullBackpack ? { type: 'resources', resources: reward.fullBackpack } : null
      }
      const artifact = randomArtifactOfClass(definitions, reward.class, random)
      return artifact && { type: 'artifact', artifact }
    }
  },
  resources: {
    gain: (reward, context) => ({ type: 'resources', resources: rolledResources(reward, context) })
  }
})

export function gainsOf(rewards, context) {
  return (rewards ?? [])
    .map((reward) => fillValues(reward, context.values))
    .map((reward) => REWARD_TYPES[reward.type]?.gain(reward, context) ?? null)
    .filter(Boolean)
}

export function withResourcesAsOneGain(gains) {
  const [first, ...others] = gains.filter(({ type }) => type === 'resources')
  if (others.length === 0) {
    return gains
  }
  const resources = { ...first.resources }
  for (const [resource, amount] of others.flatMap((gain) => Object.entries(gain.resources))) {
    resources[resource] = (resources[resource] ?? 0) + amount
  }
  return gains
    .filter((gain) => !others.includes(gain))
    .map((gain) => (gain === first ? { ...first, resources } : gain))
}

export function describeRewards(rewards) {
  return (rewards ?? []).flatMap((reward) => REWARD_TYPES[reward.type]?.describe?.(reward) ?? [])
}

export const REWARD_TYPE_NAMES = Object.freeze(Object.keys(REWARD_TYPES))
