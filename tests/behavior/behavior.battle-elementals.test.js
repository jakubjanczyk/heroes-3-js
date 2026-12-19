// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { createMemoryEventLog, readGameData, waitMs } from './app.utils.js'
import {
  attackBattleHexFrom,
  castSpellAt,
  pickSpell,
  readBattleStacks,
  readCombatMessages,
  reloadBattle,
  startBattle
} from './battle.utils.js'
import { aCaster, aFight as aSpellFight, stack } from './battle-lasting-spells.fixtures.js'
import { aCreatureDefinition, aHero, aMonster, aScenario, aSpellDefinition } from './builders.js'

const aCreature = (name) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withAttack(10)
    .withDefense(10)
    .withDamage({ min: 10, max: 10 })
    .withHealth(10)
    .withSpeed(3)

const aFlyer = (name) => aCreature(name).withHealth(200).withSpeed(20).withAbilities(['flying'])

const CREATURES = {
  SQUALL: aFlyer('Squall')
    .withOpposes(['BOULDER'])
    .withSpellVulnerability(['LIGHTNING_BOLT'])
    .build(),
  BOULDER: aCreature('Boulder').withOpposes(['SQUALL']).build(),
  PUDDLE: aFlyer('Puddle').withSpellVulnerability(['ARMAGEDDON']).build(),
  BYSTANDER: aCreature('Bystander').build(),
  SHIELDED: aCreature('Shielded').withFireShieldPercent(20).build(),
  GOLEMLING: aCreature('Golemling').withAbilities(['nonLiving', 'immuneToMindSpells']).build(),
  WARDED: aCreature('Warded').withSpellLevelImmunity(5).build(),
  MINDBREAKER: aFlyer('Mindbreaker')
    .withDamage({ min: 20, max: 20 })
    .withAbilities(['flying', 'doubleWide', 'noRetaliation'])
    .withAttacksAllAdjacent(true)
    .withHalfDamageAgainst('mindImmune')
    .build(),
  SPELLBREAKER: aFlyer('Spellbreaker')
    .withDamage({ min: 20, max: 20 })
    .withAbilities(['flying', 'noRetaliation'])
    .withHalfDamageAgainst('spellImmune')
    .build(),
  BIG_SQUALL: aCreature('Big Squall')
    .withHealth(1000)
    .withSpellVulnerability(['LIGHTNING_BOLT'])
    .build(),
  BIG_BYSTANDER: aCreature('Big Bystander').withHealth(1000).build(),
  WARDED_SQUALL: aCreature('Warded Squall')
    .withHealth(1000)
    .withSpellVulnerability(['LIGHTNING_BOLT'])
    .withSpellDamageReduction(85)
    .build(),
  SMALL_SQUALL: aCreature('Small Squall')
    .withHealth(100)
    .withSpellVulnerability(['LIGHTNING_BOLT'])
    .build(),
  BIG_PUDDLE: aCreature('Big Puddle')
    .withHealth(200)
    .withSpellVulnerability(['ARMAGEDDON'])
    .build(),
  TOUGH_BYSTANDER: aCreature('Tough Bystander').withHealth(200).withSpeed(1).build()
}

const definitions = {
  monsters: { ...readGameData('monsters.json'), ...CREATURES },
  secondarySkills: readGameData('secondary-skills.json')
}

const aMeleeFight = ({ attacker, monster }) =>
  aScenario()
    .withSize(3)
    .withEntities(
      aHero().withArmy([stack(attacker, 1)]),
      aMonster().withType(monster).withCount(10).withStacks(1).at(1, 0)
    )
    .withDefinitions(definitions)

const THE_MONSTER = { row: 6, column: 15 }

async function attackTheMonster(user) {
  await attackBattleHexFrom(user, THE_MONSTER.row, THE_MONSTER.column, 'left')
  await waitMs(1000)
}

const LIGHTNING_BOLT = aSpellDefinition()
  .withName('Lightning Bolt')
  .withLevel(2)
  .withSchools(['AIR'])
  .withCosts([10, 8, 8, 8])
  .withDamage({ base: [15, 15, 20, 50], perPower: 25 })
  .describedAs('Lightning Bolt description.')
  .build()

const BOLT_AT_POWER_2 = 65
const DOUBLED_BOLT = 130
const DOUBLED_BOLT_LEFT_BY_AN_85_PERCENT_REDUCTION = 19

const aBoltFight = ({ monster, count = 1 }) =>
  aSpellFight({
    hero: aCaster({ spells: ['LIGHTNING_BOLT'] }),
    monster,
    count,
    creatures: CREATURES,
    spells: { LIGHTNING_BOLT }
  })

async function boltTheMonster(user) {
  await castSpellAt(user, 'Lightning Bolt', THE_MONSTER)
  await waitMs(1000)
}

const OWN_HEX = { row: 6, column: 1 }

const FOUR_DIE_WITH_THE_HEROS_ATTACK = 4
const HALF_OF_FOUR_DIE_WITH_THE_HEROS_ATTACK = 2

const stackOn = ({ row, column }) =>
  readBattleStacks().find((found) => found.row === row && found.column === column)?.stack

describe('battle elementals behavior', () => {
  describe('vulnerable to spells', () => {
    test('given the hero casts Lightning Bolt on a stack vulnerable to it then the stack takes double damage', async () => {
      const { user } = await startBattle(aBoltFight({ monster: 'BIG_SQUALL' }))

      await boltTheMonster(user)

      expect(readCombatMessages().at(-1)).toBe(`The Lightning Bolt does ${DOUBLED_BOLT} damage.`)
    })

    test('given the hero casts Lightning Bolt on a stack not vulnerable to it then the stack takes the usual damage', async () => {
      const { user } = await startBattle(aBoltFight({ monster: 'BIG_BYSTANDER' }))

      await boltTheMonster(user)

      expect(readCombatMessages().at(-1)).toBe(`The Lightning Bolt does ${BOLT_AT_POWER_2} damage.`)
    })

    test('given a vulnerable stack with its own spell damage reduction then the damage is doubled before the reduction', async () => {
      const { user } = await startBattle(aBoltFight({ monster: 'WARDED_SQUALL' }))

      await boltTheMonster(user)

      expect(readCombatMessages().at(-1)).toBe(
        `The Lightning Bolt does ${DOUBLED_BOLT_LEFT_BY_AN_85_PERCENT_REDUCTION} damage.`
      )
    })

    test('given the hero casts Armageddon then the vulnerable stack takes double damage and the others the usual', async () => {
      const { user } = await startBattle(
        aSpellFight({
          hero: aCaster({
            knowledge: 3,
            spells: ['ARMAGEDDON'],
            army: [stack('TOUGH_BYSTANDER', 2)]
          }),
          monster: 'BIG_PUDDLE',
          count: 2,
          creatures: CREATURES
        })
      )

      await pickSpell(user, 'Armageddon')
      await waitMs(1000)

      expect(stackOn(THE_MONSTER)).toBe('Big Puddle 1')
      expect(stackOn(OWN_HEX)).toBe('Tough Bystanders 2')
    })

    test('given a vulnerable stack attacks a Fire Shield stack then the returned damage is not doubled', async () => {
      const { user } = await startBattle(aMeleeFight({ attacker: 'PUDDLE', monster: 'SHIELDED' }))

      await attackTheMonster(user)

      expect(readCombatMessages()).toContain('The Fire Shield does 2 damage.')
    })

    test('given a stack took doubled spell damage when the page reloads then the counts are the same', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aBoltFight({ monster: 'SMALL_SQUALL', count: 2 })
      const { user } = await startBattle(scenario, { eventLog })
      await boltTheMonster(user)

      await reloadBattle(scenario, { eventLog })

      expect(stackOn(THE_MONSTER)).toBe('Small Squall 1')
    })
  })

  describe('opposite elementals', () => {
    test('given a stack attacks a stack it opposes then it does double base damage', async () => {
      const { user } = await startBattle(aMeleeFight({ attacker: 'SQUALL', monster: 'BOULDER' }))

      await attackTheMonster(user)

      expect(readCombatMessages()[0]).toBe('The Squall does 20 damage. 2 Boulders perish.')
    })

    test('given a stack attacks a stack it does not oppose then the damage is as usual', async () => {
      const { user } = await startBattle(aMeleeFight({ attacker: 'SQUALL', monster: 'BYSTANDER' }))

      await attackTheMonster(user)

      expect(readCombatMessages()[0]).toBe('The Squall does 10 damage. One Bystander perishes.')
    })

    test('given the opposed stack strikes back then its retaliation does double base damage', async () => {
      const { user } = await startBattle(aMeleeFight({ attacker: 'SQUALL', monster: 'BOULDER' }))

      await attackTheMonster(user)

      expect(readCombatMessages()[1]).toBe('The Boulders do 160 damage.')
    })
  })

  describe('half damage', () => {
    test('given the Mindbreaker attacks a stack immune to mind spells then it does half damage', async () => {
      const { user } = await startBattle(
        aMeleeFight({ attacker: 'MINDBREAKER', monster: 'GOLEMLING' })
      )

      await attackTheMonster(user)

      expect(readCombatMessages()[0]).toBe(
        'The Mindbreaker does 10 damage. One Golemling perishes.'
      )
    })

    test('given the Mindbreaker attacks a living stack then it does full damage', async () => {
      const { user } = await startBattle(
        aMeleeFight({ attacker: 'MINDBREAKER', monster: 'BYSTANDER' })
      )

      await attackTheMonster(user)

      expect(readCombatMessages()[0]).toBe('The Mindbreaker does 20 damage. 2 Bystanders perish.')
    })

    test('given the Spellbreaker attacks a stack immune to all spells then it does half damage', async () => {
      const { user } = await startBattle(
        aMeleeFight({ attacker: 'SPELLBREAKER', monster: 'WARDED' })
      )

      await attackTheMonster(user)

      expect(readCombatMessages()[0]).toBe('The Spellbreaker does 10 damage. One Warded perishes.')
    })

    test('given the Spellbreaker attacks a stack immune to mind spells only then it does full damage', async () => {
      const { user } = await startBattle(
        aMeleeFight({ attacker: 'SPELLBREAKER', monster: 'GOLEMLING' })
      )

      await attackTheMonster(user)

      expect(readCombatMessages()[0]).toBe('The Spellbreaker does 20 damage. 2 Golemlings perish.')
    })

    test('given the Mindbreaker hits a mind-immune and a living stack at once then only the mind-immune one takes half', async () => {
      const enemy = aHero()
        .withId('hero-2')
        .withName('Valeska')
        .ownedBy('blue')
        .withArmy([
          stack('BYSTANDER', 10),
          stack('GOLEMLING', 10),
          stack('BYSTANDER', 10),
          stack('BYSTANDER', 10),
          stack('BYSTANDER', 10),
          stack('BYSTANDER', 10),
          stack('BYSTANDER', 10)
        ])
      const { user } = await startBattle(
        aScenario()
          .withSize(3)
          .withEntities(aHero().withArmy([stack('MINDBREAKER', 1)]), enemy.at(1, 0))
          .withDefinitions(definitions)
      )

      await attackBattleHexFrom(user, 3, 15, 'bottom-left')
      await waitMs(1000)

      expect(stackOn({ row: 3, column: 15 })).toBe(
        `Golemlings ${10 - HALF_OF_FOUR_DIE_WITH_THE_HEROS_ATTACK}`
      )
      expect(stackOn({ row: 5, column: 15 })).toBe(
        `Bystanders ${10 - FOUR_DIE_WITH_THE_HEROS_ATTACK}`
      )
    })
  })
})
