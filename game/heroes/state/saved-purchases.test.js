import { describe, expect, test } from 'vitest'

import { combineSlices } from '../../state/combine-slices.js'
import { kingdomsSlice, resourcesOf } from './kingdoms.js'
import { availableCreatures, builtIn, townGarrison, townsSlice } from './towns.js'

const PIKEMEN_GROWTH = 14

const world = {
  scenario: {
    startingResources: { GOLD_PILE: 1000 },
    entities: [
      { id: 'whitemoon', kind: 'TOWN', type: 'CASTLE', owner: 'red', buildings: ['GUARDHOUSE'] }
    ]
  },
  definitions: {
    monsters: { PIKEMAN: { tier: 1, growth: PIKEMEN_GROWTH, cost: { GOLD_PILE: 60 } } },
    buildings: { TAVERN: { cost: { GOLD_PILE: 500 } } },
    towns: { CASTLE: { buildings: { GUARDHOUSE: { creature: 'PIKEMAN' } } } }
  }
}

function replay(facts) {
  const { initialGameState, applyFact } = combineSlices([townsSlice, kingdomsSlice])
  return facts.reduce((state, fact) => applyFact(state, fact, world), initialGameState(world))
}

describe('purchases saved before a purchase was one fact', () => {
  test('given a recruit saved as separate payment, recruit and garrison facts when it is replayed then it is paid for once and the garrison gets the creatures once', () => {
    const state = replay([
      { type: 'fact.resources.spent', detail: { player: 'red', resources: { GOLD_PILE: 300 } } },
      {
        type: 'fact.town.creatures.recruited',
        detail: { entityId: 'whitemoon', tier: 1, creature: 'PIKEMAN', count: 5 }
      },
      {
        type: 'fact.town.garrison.changed',
        detail: { entityId: 'whitemoon', garrison: [{ creature: 'PIKEMAN', count: 5 }] }
      }
    ])

    expect(resourcesOf(state, 'red').GOLD_PILE).toBe(700)
    expect(townGarrison(state, 'whitemoon')).toEqual([{ creature: 'PIKEMAN', count: 5 }])
    expect(availableCreatures(state, 'whitemoon')[0]).toBe(PIKEMEN_GROWTH - 5)
  })

  test('given a building saved as separate payment and building facts when it is replayed then it is paid for once', () => {
    const state = replay([
      { type: 'fact.resources.spent', detail: { player: 'red', resources: { GOLD_PILE: 500 } } },
      {
        type: 'fact.town.building.built',
        detail: { entityId: 'whitemoon', buildingId: 'TAVERN' }
      }
    ])

    expect(resourcesOf(state, 'red').GOLD_PILE).toBe(500)
    expect(builtIn(state, 'whitemoon').has('TAVERN')).toBe(true)
  })
})
