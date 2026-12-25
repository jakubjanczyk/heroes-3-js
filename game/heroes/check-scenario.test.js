import { describe, expect, test } from 'vitest'

import { checkScenario } from './check-scenario.js'

const DEFINITIONS = {
  towns: { CASTLE: { name: 'Castle', buildings: {} } },
  buildings: { TAVERN: { name: 'Tavern' } }
}

const aScenarioWithMonster = (monster) => ({ entities: [monster] })
const aScenarioWithHero = (hero) => ({ entities: [{ id: 'hero', kind: 'HERO', ...hero }] })
const aScenarioWithTown = (town) => ({
  entities: [{ id: 'town', kind: 'TOWN', type: 'CASTLE', ...town }]
})

describe('checking the scenario', () => {
  test('rejects scenarios with a monster without a count', () => {
    const scenario = aScenarioWithMonster({
      id: 'monster-1',
      kind: 'MONSTER',
      type: 'SKELETON',
      tile: { x: 1, y: 0 }
    })

    expect(() => checkScenario(scenario, DEFINITIONS)).toThrow(
      'Monster monster-1 must have a count that is a positive whole number'
    )
  })

  test.each([0, -3, 2.5, '12'])('rejects scenarios with a monster count of %j', (count) => {
    const scenario = aScenarioWithMonster({
      id: 'monster-1',
      kind: 'MONSTER',
      type: 'SKELETON',
      count,
      tile: { x: 1, y: 0 }
    })

    expect(() => checkScenario(scenario, DEFINITIONS)).toThrow(
      'Monster monster-1 must have a count that is a positive whole number'
    )
  })

  test.each([0, 8, 2.5, '3'])('rejects scenarios with a monster split into %j stacks', (stacks) => {
    const scenario = aScenarioWithMonster({
      id: 'monster-1',
      kind: 'MONSTER',
      type: 'SKELETON',
      count: 12,
      stacks,
      tile: { x: 1, y: 0 }
    })

    expect(() => checkScenario(scenario, DEFINITIONS)).toThrow(
      'Monster monster-1 must split into 1 to 7 stacks'
    )
  })

  test.each([
    -5,
    2.5,
    '100'
  ])('rejects scenarios with a starting resource amount of %j', (amount) => {
    const scenario = { startingResources: { GOLD_PILE: amount } }

    expect(() => checkScenario(scenario, DEFINITIONS)).toThrow(
      'Starting resource GOLD_PILE must be a whole number of at least 0'
    )
  })

  test('rejects scenarios with a hero primary skill it does not know', () => {
    const scenario = aScenarioWithHero({ primarySkills: { atack: 3 } })

    expect(() => checkScenario(scenario, DEFINITIONS)).toThrow(
      'Hero hero has an unknown primary skill atack'
    )
  })

  test.each([
    ['attack', 2.5, 0],
    ['knowledge', '3', 1],
    ['attack', -1, 0],
    ['defense', -1, 0],
    ['power', 0, 1],
    ['knowledge', 0, 1]
  ])('rejects scenarios with a hero %s of %j', (skill, value, minimum) => {
    const scenario = aScenarioWithHero({ primarySkills: { [skill]: value } })

    expect(() => checkScenario(scenario, DEFINITIONS)).toThrow(
      `Hero hero must have ${skill} as a whole number of at least ${minimum}`
    )
  })

  test('rejects scenarios with a town building its town type does not have', () => {
    const scenario = aScenarioWithTown({ buildings: ['TAVRN'] })

    expect(() => checkScenario(scenario, DEFINITIONS)).toThrow(
      'Town town has an unknown building TAVRN'
    )
  })

  test('rejects scenarios with a town garrison of more than 7 stacks', () => {
    const scenario = aScenarioWithTown({
      owner: 'red',
      garrison: new Array(8).fill({ creature: 'SKELETON', count: 5 })
    })

    expect(() => checkScenario(scenario, DEFINITIONS)).toThrow(
      'Town town must have a garrison of at most 7 stacks'
    )
  })
})
