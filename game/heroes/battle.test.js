import { readFileSync } from 'node:fs'

import { describe, expect, test } from 'vitest'

import {
  createBattle,
  endTurn,
  getShotTargets,
  planStackAttack,
  planStackShot,
  resolveAttack,
  shootStack
} from './battle.js'

const monsters = JSON.parse(readFileSync(new URL('../data/monsters.json', import.meta.url), 'utf8'))

const LOWEST_ROLLS = () => 0

const archersAgainstPikemen = () =>
  createBattle({
    attacker: { army: [{ creature: 'ARCHER', count: 10 }] },
    defender: { army: [{ creature: 'PIKEMAN', count: 50 }] },
    definitions: { monsters }
  })

const findStack = (battle, side) => battle.stacks.find((stack) => stack.side === side)

// The Pikemen pass their turns, so they never come next to the Archers.
function shootTimes(battle, times) {
  let current = battle
  for (let shot = 0; shot < times; shot += 1) {
    const archers = findStack(current, 'attacker')
    const pikemen = findStack(current, 'defender')
    const plan = planStackShot(current, archers, { targetId: pikemen.id, random: LOWEST_ROLLS })
    current = endTurn(
      shootStack(current, { stackId: archers.id, targetId: pikemen.id, ...plan }),
      pikemen.id
    )
  }
  return current
}

// A player would need a dozen rounds with the enemy kept away from the shooter to get here, which
// the battlefield cannot set up yet, so this is checked below the behavior tests.
describe('battle shots', () => {
  test('given a shooter has used all its shots then it can no longer shoot', () => {
    const battle = shootTimes(archersAgainstPikemen(), 12)

    expect(getShotTargets(battle, findStack(battle, 'attacker'))).toEqual([])
  })

  test('given a shooter has one shot left then it can still shoot', () => {
    const battle = shootTimes(archersAgainstPikemen(), 11)

    expect(getShotTargets(battle, findStack(battle, 'attacker'))).toHaveLength(1)
  })
})

const BREATHER = {
  name: 'Breather',
  namePlural: 'Breathers',
  attack: 5,
  defense: 5,
  damage: { min: 10, max: 10 },
  health: 100,
  speed: 1,
  abilities: ['doubleWide'],
  breath: true
}

const hex = (row, column) => ({ row, column })

const ABOVE_THE_MIDDLE_OF_THE_BREATHERS = hex(4, 7)
const BEYOND_FROM_THE_BREATHERS_FRONT = hex(3, 8)
const BEYOND_FROM_THE_BREATHERS_BACK = hex(3, 7)
const TEN_LESS_THE_THREE_THE_BREATH_KILLS = 7

const placed = (battle, hexes) => ({
  ...battle,
  stacks: battle.stacks.map((stack) =>
    hexes[stack.id] ? { ...stack, hex: hexes[stack.id] } : stack
  )
})

describe('battle breath', () => {
  test('given a stack touching both halves of the Breathers attacks them then their strike back breathes on from their front hex', () => {
    const battle = placed(
      createBattle({
        attacker: {
          army: [
            { creature: 'PIKEMAN', count: 50 },
            { creature: 'PIKEMAN', count: 10 },
            { creature: 'PIKEMAN', count: 10 }
          ]
        },
        defender: { army: [{ creature: 'BREATHER', count: 3 }] },
        definitions: { monsters: { ...monsters, BREATHER } }
      }),
      {
        'attacker-0': ABOVE_THE_MIDDLE_OF_THE_BREATHERS,
        'attacker-1': BEYOND_FROM_THE_BREATHERS_FRONT,
        'attacker-2': BEYOND_FROM_THE_BREATHERS_BACK,
        'defender-0': hex(5, 7)
      }
    )
    const attackers = battle.stacks.find(({ id }) => id === 'attacker-0')
    const plan = planStackAttack(battle, attackers, {
      targetId: 'defender-0',
      fromHex: ABOVE_THE_MIDDLE_OF_THE_BREATHERS,
      random: LOWEST_ROLLS
    })

    const attacked = resolveAttack(battle, {
      stackId: 'attacker-0',
      targetId: 'defender-0',
      ...plan
    })

    const countOf = (id) => attacked.stacks.find((stack) => stack.id === id).count
    expect(countOf('attacker-1')).toBe(TEN_LESS_THE_THREE_THE_BREATH_KILLS)
    expect(countOf('attacker-2')).toBe(10)
  })
})

// Two-hex Biters standing right above the target touch it with both halves.
const BITER = {
  name: 'Biter',
  namePlural: 'Biters',
  attack: 5,
  defense: 5,
  damage: { min: 10, max: 10 },
  health: 100,
  speed: 1,
  abilities: ['doubleWide'],
  threeHeads: true
}

const BITERS_FRONT_ABOVE_THE_TARGET = hex(4, 8)
const BELOW_THE_BITERS = hex(5, 8)
const LEFT_OF_THE_TARGET = hex(5, 7)
const RIGHT_OF_THE_TARGET = hex(5, 9)
const TEN_LESS_THE_THREE_A_HEAD_KILLS = 7

const tenPikemen = (stacks) =>
  Array.from({ length: stacks }, () => ({ creature: 'PIKEMAN', count: 10 }))

const bitersAgainstPikemen = (hexes, { defenders = 3, ownPikemen = 1 } = {}) =>
  placed(
    createBattle({
      attacker: { army: [{ creature: 'BITER', count: 3 }, ...tenPikemen(ownPikemen)] },
      defender: { army: tenPikemen(defenders) },
      definitions: { monsters: { ...monsters, BITER } }
    }),
    hexes
  )

function bite(battle, targetId) {
  const biters = battle.stacks.find(({ id }) => id === 'attacker-0')
  const plan = planStackAttack(battle, biters, {
    targetId,
    fromHex: BITERS_FRONT_ABOVE_THE_TARGET,
    random: LOWEST_ROLLS
  })
  return resolveAttack(battle, { stackId: 'attacker-0', targetId, ...plan })
}

const berserk = (battle, stackId) => ({
  ...battle,
  stacks: battle.stacks.map((stack) =>
    stack.id === stackId ? { ...stack, spells: [{ effects: { berserk: 1 } }] } : stack
  )
})

const countIn = (battle, id) => battle.stacks.find((stack) => stack.id === id).count

describe('battle three heads', () => {
  test('given the Biters touch the target with both halves then the stacks on the hexes beside the target in front of them lose creatures', () => {
    const battle = bitersAgainstPikemen({
      'attacker-0': BITERS_FRONT_ABOVE_THE_TARGET,
      'attacker-1': hex(10, 0),
      'defender-0': BELOW_THE_BITERS,
      'defender-1': LEFT_OF_THE_TARGET,
      'defender-2': RIGHT_OF_THE_TARGET
    })

    const bitten = bite(battle, 'defender-0')

    expect(countIn(bitten, 'defender-1')).toBe(TEN_LESS_THE_THREE_A_HEAD_KILLS)
    expect(countIn(bitten, 'defender-2')).toBe(TEN_LESS_THE_THREE_A_HEAD_KILLS)
  })

  test('given berserk Biters attack a stack of their own side then the heads bite only the other side stacks beside it', () => {
    const battle = berserk(
      bitersAgainstPikemen(
        {
          'attacker-0': BITERS_FRONT_ABOVE_THE_TARGET,
          'attacker-1': BELOW_THE_BITERS,
          'attacker-2': RIGHT_OF_THE_TARGET,
          'defender-0': LEFT_OF_THE_TARGET
        },
        { defenders: 1, ownPikemen: 2 }
      ),
      'attacker-0'
    )

    const bitten = bite(battle, 'attacker-1')

    expect(countIn(bitten, 'defender-0')).toBe(TEN_LESS_THE_THREE_A_HEAD_KILLS)
    expect(countIn(bitten, 'attacker-2')).toBe(10)
  })
})

describe('battle strikes saved before the heads', () => {
  test('given a strike saved with a breath then the stack beyond loses the damage saved', () => {
    const battle = bitersAgainstPikemen(
      {
        'attacker-0': BITERS_FRONT_ABOVE_THE_TARGET,
        'defender-0': BELOW_THE_BITERS,
        'defender-1': hex(10, 14)
      },
      { defenders: 2 }
    )

    const replayed = resolveAttack(battle, {
      stackId: 'attacker-0',
      targetId: 'defender-0',
      path: [],
      strikes: [
        {
          attackerId: 'attacker-0',
          defenderId: 'defender-0',
          damage: 30,
          breath: { defenderId: 'defender-1', damage: 30 }
        }
      ]
    })

    expect(countIn(replayed, 'defender-1')).toBe(TEN_LESS_THE_THREE_A_HEAD_KILLS)
    expect(replayed.messages.at(-1)).toBe('The Biters do 60 damage. 6 creatures perish.')
  })
})

test('replaying a battle saved with front-aligned armies preserves its opening positions', () => {
  const battle = createBattle({
    attacker: { army: [{ creature: 'CAVALIER', count: 1 }] },
    defender: { army: [{ creature: 'GRIFFIN', count: 1 }] },
    formationAnchor: 'front',
    definitions: { monsters }
  })

  expect(findStack(battle, 'attacker').hex.column).toBe(0)
  expect(findStack(battle, 'defender').hex.column).toBe(14)
})
