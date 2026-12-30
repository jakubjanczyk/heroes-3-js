import { describe, expect, test } from 'vitest'

import { createBattle } from './battle.js'
import { applySpellCast } from './battle-spell-effects.js'

const CREATURE_HEALTH = 50

const CREATURE = {
  name: 'Creature',
  health: CREATURE_HEALTH,
  attack: 1,
  defense: 1,
  minDamage: 1,
  maxDamage: 1,
  speed: 5
}

const BOLT = { name: 'Bolt', kind: 'combat', damage: { base: [10, 10, 10, 10], perPower: 0 } }
const CURE = {
  name: 'Cure',
  kind: 'combat',
  heals: { target: 'own', allAtExpert: true, base: [10, 10, 10, 10], perPower: 0 }
}

const twoStacksAgainstOne = () =>
  createBattle({
    attacker: {
      army: [
        { creature: 'CREATURE', count: 1 },
        { creature: 'CREATURE', count: 1 }
      ]
    },
    defender: { army: [{ creature: 'CREATURE', count: 1 }] },
    definitions: { monsters: { CREATURE } }
  })

const idsOf = (battle, side) =>
  battle.stacks.filter((stack) => stack.side === side).map(({ id }) => id)

const healthLeft = (battle, stackId) => battle.stacks.find(({ id }) => id === stackId).topHealth

const withDamage = (battle, targetId, damage) =>
  applySpellCast(battle, { spellId: 'BOLT', targetId, damage }, { spell: BOLT, heroName: 'Hero' })

describe('spell casts saved in an older form', () => {
  test('given a bolt saved with only its damage when it is replayed then its target loses that much health', () => {
    const battle = twoStacksAgainstOne()
    const [targetId] = idsOf(battle, 'defender')

    const after = withDamage(battle, targetId, 30)

    expect(healthLeft(after, targetId)).toBe(CREATURE_HEALTH - 30)
  })

  test('given a Cure saved with one amount for all its stacks when it is replayed then each of them gets that much health back', () => {
    const battle = twoStacksAgainstOne()
    const [first, second] = idsOf(battle, 'attacker')
    const hurt = withDamage(withDamage(battle, first, 30), second, 40)

    const after = applySpellCast(
      hurt,
      { spellId: 'CURE', targetIds: [first, second], healing: 15 },
      { spell: CURE, heroName: 'Hero' }
    )

    expect(healthLeft(after, first)).toBe(CREATURE_HEALTH - 30 + 15)
    expect(healthLeft(after, second)).toBe(CREATURE_HEALTH - 40 + 15)
  })
})
