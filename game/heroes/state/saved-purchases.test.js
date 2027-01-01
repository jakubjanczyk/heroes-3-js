import { describe, expect, test } from 'vitest'

import { combineSlices } from '../../state/combine-slices.js'
import { CORE_SLICES } from '../../state/core-slices.js'
import { selectedHeroIdOf } from '../../state/queries.js'
import { heroById, heroDetailsSlice } from './hero-details.js'
import { kingdomsSlice, resourcesOf } from './kingdoms.js'
import { lighthousesSlice } from './map-objects.js'
import { tavernOf, tavernSlice } from './tavern.js'
import { availableCreatures, builtIn, townGarrison, townsSlice } from './towns.js'

const PIKEMEN_GROWTH = 14

const world = {
  scenario: {
    startingResources: { GOLD_PILE: 1000 },
    entities: [
      { id: 'edric', kind: 'HERO', owner: 'red', tile: { x: 2, y: 0 } },
      { id: 'christian', kind: 'HERO', owner: 'red', tile: { x: 0, y: 0 } },
      { id: 'whitemoon', kind: 'TOWN', type: 'CASTLE', owner: 'red', buildings: ['GUARDHOUSE'] }
    ]
  },
  definitions: {
    monsters: { PIKEMAN: { tier: 1, growth: PIKEMEN_GROWTH, cost: { GOLD_PILE: 60 } } },
    tavern: { cost: { GOLD_PILE: 400 } },
    buildings: { TAVERN: { cost: { GOLD_PILE: 500 } } },
    towns: { CASTLE: { buildings: { GUARDHOUSE: { creature: 'PIKEMAN' } } } }
  }
}

function replay(facts) {
  const { initialGameState, applyFact } = combineSlices([
    ...CORE_SLICES,
    heroDetailsSlice,
    lighthousesSlice,
    townsSlice,
    kingdomsSlice,
    tavernSlice
  ])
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

  test('given a dwelling recruit saved as separate payment, recruit and army facts when it is replayed then it is paid for once and the hero gets the creatures once', () => {
    const state = replay([
      { type: 'fact.resources.spent', detail: { player: 'red', resources: { GOLD_PILE: 300 } } },
      {
        type: 'fact.dwelling.creatures.recruited',
        detail: { entityId: 'guardhouse', creature: 'PIKEMAN', count: 5 }
      },
      {
        type: 'fact.hero.army.changed',
        detail: { heroId: 'christian', army: [{ creature: 'PIKEMAN', count: 5 }] }
      }
    ])

    expect(resourcesOf(state, 'red').GOLD_PILE).toBe(700)
    expect(heroById(state, 'christian').army).toEqual([{ creature: 'PIKEMAN', count: 5 }])
    expect(heroById(state, 'edric').army).toEqual([])
  })

  test.each([
    {
      purchase: 'spell book',
      bought: {
        type: 'fact.hero.spellBook.bought',
        detail: { heroId: 'christian', entityId: 'whitemoon' }
      }
    },
    {
      purchase: 'University skill',
      bought: {
        type: 'fact.hero.secondarySkill.learned',
        detail: { heroId: 'christian', skill: 'WISDOM', level: 'BASIC' }
      }
    },
    {
      purchase: 'boat',
      bought: {
        type: 'fact.entities.added',
        detail: { entities: [{ id: 'boat-1', kind: 'BOAT', type: 'BOAT', tile: { x: 1, y: 0 } }] }
      }
    }
  ])('given a $purchase saved as separate payment and purchase facts when it is replayed then it is paid for once', ({
    bought
  }) => {
    const state = replay([
      { type: 'fact.resources.spent', detail: { player: 'red', resources: { GOLD_PILE: 400 } } },
      bought
    ])

    expect(resourcesOf(state, 'red').GOLD_PILE).toBe(600)
  })

  test('given a hire saved as separate payment, hire, offer and selection facts when it is replayed then it is paid for once, the tavern has the saved offer and the hero is selected', () => {
    const state = replay([
      { type: 'fact.resources.spent', detail: { player: 'red', resources: { GOLD_PILE: 400 } } },
      {
        type: 'fact.hero.hired',
        detail: {
          heroId: 'hired-hero-3',
          player: 'red',
          tile: { x: 4, y: 0 },
          entityId: 'whitemoon',
          name: 'Orrin',
          heroClass: 'KNIGHT',
          army: [{ creature: 'PIKEMAN', count: 10 }],
          movementPoints: { value: 1560, max: 1560 }
        }
      },
      {
        type: 'fact.tavern.heroesOffered',
        detail: {
          player: 'red',
          heroes: [{ name: 'Sorsha' }, { name: 'Valeska' }],
          rumour: { text: 'The scarlet swan swims in a small lake.' }
        }
      },
      { type: 'fact.hero.selected', detail: { heroId: 'hired-hero-3', player: 'red' } }
    ])

    expect(resourcesOf(state, 'red').GOLD_PILE).toBe(600)
    expect(tavernOf(state, 'red')).toEqual({
      heroes: [{ name: 'Sorsha' }, { name: 'Valeska' }],
      rumour: { text: 'The scarlet swan swims in a small lake.' }
    })
    expect(selectedHeroIdOf(state, 'red')).toBe('hired-hero-3')
  })

  test('given a group that joined for gold saved as separate payment, army and removal facts when it is replayed then it is paid for once and the hero gets the creatures once', () => {
    const state = replay([
      { type: 'fact.resources.spent', detail: { player: 'red', resources: { GOLD_PILE: 300 } } },
      {
        type: 'fact.hero.army.changed',
        detail: { heroId: 'christian', army: [{ creature: 'PIKEMAN', count: 5 }] }
      },
      { type: 'fact.entity.removed', detail: { entityId: 'pikemen', player: 'red' } }
    ])

    expect(resourcesOf(state, 'red').GOLD_PILE).toBe(700)
    expect(heroById(state, 'christian').army).toEqual([{ creature: 'PIKEMAN', count: 5 }])
    expect(heroById(state, 'edric').army).toEqual([])
  })

  test('given a surrender saved as separate payment, gain and battle facts when it is replayed then it is paid for once and the enemy gets the gold once', () => {
    const blueGold = resourcesOf(replay([]), 'blue').GOLD_PILE ?? 0
    const state = replay([
      { type: 'fact.resources.spent', detail: { player: 'red', resources: { GOLD_PILE: 300 } } },
      { type: 'fact.resources.gained', detail: { player: 'blue', resources: { GOLD_PILE: 300 } } },
      { type: 'fact.battle.finished', detail: { outcome: 'surrendered' } }
    ])

    expect(resourcesOf(state, 'red').GOLD_PILE).toBe(700)
    expect(resourcesOf(state, 'blue').GOLD_PILE).toBe(blueGold + 300)
  })

  test("given a school's skill saved as separate payment, skill and visit facts when it is replayed then it is paid for once and the hero gets the skill once", () => {
    const state = replay([
      { type: 'fact.resources.spent', detail: { player: 'red', resources: { GOLD_PILE: 300 } } },
      {
        type: 'fact.hero.primarySkills.gained',
        detail: { heroId: 'christian', primarySkills: { attack: 1 } }
      },
      {
        type: 'fact.hero.bonusObject.visited',
        detail: { heroId: 'christian', entityId: 'school', entityType: 'SCHOOL_OF_WAR' }
      }
    ])

    expect(resourcesOf(state, 'red').GOLD_PILE).toBe(700)
    expect(heroById(state, 'christian').bonusPrimarySkills.attack).toBe(1)
    expect(heroById(state, 'christian').visitedBonusObjects).toEqual(['school'])
    expect(heroById(state, 'edric').bonusPrimarySkills).toEqual({})
  })

  test("given a tree's level saved as separate payment, visit and experience facts when it is replayed then it is paid for once and the hero gets the experience once", () => {
    const state = replay([
      { type: 'fact.resources.spent', detail: { player: 'red', resources: { GOLD_PILE: 300 } } },
      {
        type: 'fact.hero.bonusObject.visited',
        detail: { heroId: 'christian', entityId: 'tree', entityType: 'TREE_OF_KNOWLEDGE' }
      },
      { type: 'fact.hero.experience.gained', detail: { heroId: 'christian', amount: 1000 } }
    ])

    expect(resourcesOf(state, 'red').GOLD_PILE).toBe(700)
    expect(heroById(state, 'christian').experience).toBe(1000)
    expect(heroById(state, 'edric').experience).toBe(0)
  })

  test('given a map saved as separate payment and map facts when it is replayed then it is paid for once', () => {
    const state = replay([
      { type: 'fact.resources.spent', detail: { player: 'red', resources: { GOLD_PILE: 300 } } },
      {
        type: 'fact.map.revealed',
        detail: { entityId: 'seller', heroId: 'christian', player: 'red', terrain: 'land' }
      }
    ])

    expect(resourcesOf(state, 'red').GOLD_PILE).toBe(700)
  })
})
