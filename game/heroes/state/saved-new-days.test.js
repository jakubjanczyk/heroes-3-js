import { describe, expect, test } from 'vitest'

import { combineSlices } from '../../state/combine-slices.js'
import { CORE_SLICES } from '../../state/core-slices.js'
import { heroMovementPoints } from '../../state/queries.js'
import { heroesContent } from '../content.js'
import { heroDetailsSlice } from './hero-details.js'
import { monsterCount, monsterCountsSlice } from './map-objects.js'
import { availableCreatures, townsSlice } from './towns.js'
import { weekNameSlice } from './week-name.js'

const PIKEMEN_GROWTH = 14
const WEEK_OF_THE_PIKEMAN_GROWTH = 5
const SECOND_WEEK = 8
const SECOND_MONTH = 29

const world = {
  scenario: {
    entities: [
      { id: 'christian', kind: 'HERO', owner: 'red', tile: { x: 0, y: 0 } },
      { id: 'whitemoon', kind: 'TOWN', type: 'CASTLE', owner: 'red', buildings: ['GUARDHOUSE'] }
    ]
  },
  config: { content: heroesContent, maxMovementPoints: 1500 },
  definitions: {
    monsters: { PIKEMAN: { tier: 1, growth: PIKEMEN_GROWTH, cost: { GOLD_PILE: 60 } } },
    towns: { CASTLE: { buildings: { GUARDHOUSE: { creature: 'PIKEMAN' } } } }
  }
}

function replay(facts) {
  const { initialGameState, applyFact } = combineSlices([
    ...CORE_SLICES,
    heroDetailsSlice,
    weekNameSlice,
    townsSlice,
    monsterCountsSlice
  ])
  return facts.reduce((state, fact) => applyFact(state, fact, world), initialGameState(world))
}

const movementPointsSaved = (value, max) => ({
  type: 'fact.hero.movementPoints.changed',
  detail: { heroId: 'christian', value, max }
})

const aGroupOf = (count, x) => ({
  id: `month-group-${x}`,
  kind: 'MONSTER',
  type: 'PIKEMAN',
  count,
  tile: { x, y: 0 }
})

const countSaved = ({ id, count }) => ({
  type: 'fact.monster.count.changed',
  detail: { entityId: id, count }
})

describe('new days saved before a new day was one fact', () => {
  test('given a new week saved as separate week, day and movement points facts when it is replayed then the town grows by the week’s creatures once', () => {
    const state = replay([
      {
        type: 'fact.week.named',
        detail: { turnNumber: SECOND_WEEK, kind: 'creature', creature: 'PIKEMAN' }
      },
      { type: 'fact.turn.ended', detail: { turnNumber: SECOND_WEEK } },
      movementPointsSaved(1500, 1500)
    ])

    expect(availableCreatures(state, 'whitemoon')[0]).toBe(
      PIKEMEN_GROWTH + PIKEMEN_GROWTH + WEEK_OF_THE_PIKEMAN_GROWTH
    )
  })

  test('given a creature’s month saved as separate week, day, group and count facts when it is replayed then each group is on the map once with its saved count', () => {
    const groups = [aGroupOf(20, 3), aGroupOf(30, 5)]

    const state = replay([
      {
        type: 'fact.week.named',
        detail: { turnNumber: SECOND_MONTH, kind: 'creature-month', creature: 'PIKEMAN' }
      },
      { type: 'fact.turn.ended', detail: { turnNumber: SECOND_MONTH } },
      { type: 'fact.entities.added', detail: { entities: groups } },
      ...groups.map(countSaved)
    ])

    expect(state.mapObjects.addedEntities.map(({ id }) => id)).toEqual([
      'month-group-3',
      'month-group-5'
    ])
    expect(monsterCount(state, 'month-group-3')).toBe(20)
    expect(monsterCount(state, 'month-group-5')).toBe(30)
  })

  test('given a new day saved with each hero’s movement points when it is replayed then the heroes have the saved points', () => {
    const state = replay([
      { type: 'fact.turn.ended', detail: { turnNumber: 2 } },
      movementPointsSaved(1730, 1630)
    ])

    expect(heroMovementPoints(state, 'christian')).toEqual({ value: 1730, max: 1630 })
  })
})
