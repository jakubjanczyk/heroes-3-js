import { aCreatureDefinition, aHero } from './builders.js'

const WEAKLING_AI_VALUE = 60

export const WEAKLING = aCreatureDefinition()
  .withName('Weakling')
  .withNamePlural('Weaklings')
  .withAiValue(WEAKLING_AI_VALUE)
  .build()

export const weaklings = (count) => [{ creature: 'WEAKLING', count }]

export const NO_SKILLS = { attack: 0, defense: 0, power: 1, knowledge: 1 }

export const aHeroWithoutSkills = (army) => aHero().withPrimarySkills(NO_SKILLS).withArmy(army)
