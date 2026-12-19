// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { readGameData, waitMs } from './app.utils.js'
import {
  attackBattleHexFrom,
  castSpellAt,
  clickBattleButton,
  getBattleStatusBarText,
  moveActiveStackTo,
  pointAtBattleHexSide,
  readCombatMessages,
  shootAt,
  startBattle
} from './battle.utils.js'
import { aCreatureDefinition, aHero, aMonster, aScenario } from './builders.js'

const EVEN_ATTACK_AND_DEFENSE = 10
const DAMAGE_PER_CREATURE = 10
const STACK_SIZE = 10
const FULL_STACK_DAMAGE = STACK_SIZE * DAMAGE_PER_CREATURE
const ATTACK_ABOVE_THE_CAP = 80

const aCreature = (name) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withFaction('CASTLE')
    .withAttack(EVEN_ATTACK_AND_DEFENSE)
    .withDefense(EVEN_ATTACK_AND_DEFENSE)
    .withDamage({ min: DAMAGE_PER_CREATURE, max: DAMAGE_PER_CREATURE })
    .withHealth(1000)

const CREATURES = {
  FIGHTER: aCreature('Fighter').withSpeed(20).withAbilities(['flying']).build(),
  BRUISER: aCreature('Bruiser')
    .withAttack(ATTACK_ABOVE_THE_CAP)
    .withSpeed(20)
    .withAbilities(['flying'])
    .build(),
  BOWMAN: aCreature('Bowman')
    .withNamePlural('Bowmen')
    .withSpeed(20)
    .withShots(10)
    .withAbilities(['ranged'])
    .build(),
  RAIDER: aCreature('Raider').withSpeed(30).withAbilities(['flying']).build(),
  SNIPER: aCreature('Sniper').withSpeed(30).withShots(10).withAbilities(['ranged']).build(),
  BRUTE: aCreature('Brute').withSpeed(3).build(),
  EMBER: aCreature('Ember').withSpeed(3).withFireShieldPercent(20).build(),
  DUMMY: aCreature('Dummy').withNamePlural('Dummies').withHealth(10).withSpeed(3).build()
}

const SPECIALIST = 'Specialist'
const LEVEL_10_EXPERIENCE = 14700

const aSkillSpecialist = (skill) => ({
  name: SPECIALIST,
  heroClass: 'KNIGHT',
  specialty: { name: skill, description: 'Receives a 5% per level bonus.', secondarySkill: skill }
})

const definitions = {
  heroes: {
    OFFENSE_SPECIALIST: aSkillSpecialist('OFFENSE'),
    ARCHERY_SPECIALIST: { ...aSkillSpecialist('ARCHERY'), name: 'Archer' },
    ARMORER_SPECIALIST: { ...aSkillSpecialist('ARMORER'), name: 'Armorer' }
  },
  monsters: { ...readGameData('monsters.json'), ...CREATURES },
  secondarySkills: readGameData('secondary-skills.json'),
  spells: readGameData('spells.json')
}

const aHeroLeading = (creature, skills = []) =>
  aHero()
    .withPrimarySkills({ attack: 0, defense: 0, power: 1, knowledge: 10 })
    .withSecondarySkills(skills)
    .withSpellBook(true)
    .withSpells(['SHIELD'])
    .withArmy([{ creature, count: STACK_SIZE }])

const aFight = ({ army, skills = [], monster, count = 100, hero = aHeroLeading(army, skills) }) =>
  aScenario()
    .withSize(3)
    .withEntities(hero, aMonster().withType(monster).withCount(count).withStacks(1).at(1, 0))
    .withDefinitions(definitions)

const skill = (name, level) => [{ skill: name, level }]

const THE_MONSTER = { row: 6, column: 15 }
const OWN_STACK = { row: 6, column: 1 }

const attackTheMonster = (user) =>
  attackBattleHexFrom(user, THE_MONSTER.row, THE_MONSTER.column, 'left')

const shootTheMonster = (user) => shootAt(user, THE_MONSTER.row, THE_MONSTER.column)

async function letTheMonsterGoFirst(user) {
  await clickBattleButton(user, 'Wait')
  await waitMs(1000)
}

const CLOSE_TO_THE_MONSTER = { row: 6, column: 10 }

async function bringTheMonsterToAttack(user) {
  await moveActiveStackTo(user, CLOSE_TO_THE_MONSTER.row, CLOSE_TO_THE_MONSTER.column)
  await waitMs(1000)
}

const HALVED_SHOT = (damage) => Math.floor(damage / 2)

describe('battle Archery, Offense and Armorer behavior', () => {
  test.each([
    { level: 'BASIC', damage: 110, perish: 11 },
    { level: 'ADVANCED', damage: 120, perish: 12 },
    { level: 'EXPERT', damage: 130, perish: 13 }
  ])('given the hero has $level Offense when their stack attacks then it does $damage', async ({
    level,
    damage,
    perish
  }) => {
    const { user } = await startBattle(
      aFight({ army: 'FIGHTER', skills: skill('OFFENSE', level), monster: 'DUMMY' })
    )

    await attackTheMonster(user)

    expect(readCombatMessages()[0]).toBe(
      `The Fighters do ${damage} damage. ${perish} Dummies perish.`
    )
  })

  test("given the hero has Basic Offense when a monster attacks the hero's stack then the strike back does 10% more", async () => {
    const { user } = await startBattle(
      aFight({ army: 'FIGHTER', skills: skill('OFFENSE', 'BASIC'), monster: 'RAIDER', count: 10 })
    )
    await bringTheMonsterToAttack(user)

    expect(readCombatMessages()[1]).toBe('The Fighters do 110 damage.')
  })

  test("given the hero has Expert Offense when their shooter shoots then the shot's damage is as usual", async () => {
    const { user } = await startBattle(
      aFight({ army: 'BOWMAN', skills: skill('OFFENSE', 'EXPERT'), monster: 'DUMMY' })
    )

    await shootTheMonster(user)

    expect(readCombatMessages()[0]).toBe(
      `The Bowmen do ${HALVED_SHOT(FULL_STACK_DAMAGE)} damage. 5 Dummies perish.`
    )
  })

  test.each([
    { level: 'BASIC', damage: HALVED_SHOT(110), perish: 5 },
    { level: 'ADVANCED', damage: HALVED_SHOT(125), perish: 6 },
    { level: 'EXPERT', damage: HALVED_SHOT(150), perish: 7 }
  ])('given the hero has $level Archery when their shooter shoots then the shot does $damage', async ({
    level,
    damage,
    perish
  }) => {
    const { user } = await startBattle(
      aFight({ army: 'BOWMAN', skills: skill('ARCHERY', level), monster: 'DUMMY' })
    )

    await shootTheMonster(user)

    expect(readCombatMessages()[0]).toBe(
      `The Bowmen do ${damage} damage. ${perish} Dummies perish.`
    )
  })

  test.each([
    { skills: skill('ARCHERY', 'EXPERT'), name: 'Expert Archery', damage: HALVED_SHOT(100) },
    { skills: skill('OFFENSE', 'EXPERT'), name: 'Expert Offense', damage: HALVED_SHOT(130) }
  ])('given the hero has $name when their shooter strikes back in melee then it does $damage', async ({
    skills,
    damage
  }) => {
    const { user } = await startBattle(
      aFight({ army: 'BOWMAN', skills, monster: 'RAIDER', count: 10 })
    )
    await bringTheMonsterToAttack(user)

    expect(readCombatMessages()[1]).toBe(`The Bowmen do ${damage} damage.`)
  })

  test.each([
    { level: 'BASIC', damage: 95 },
    { level: 'ADVANCED', damage: 90 },
    { level: 'EXPERT', damage: 85 }
  ])("given the hero has $level Armorer when a monster attacks the hero's stack then it does $damage", async ({
    level,
    damage
  }) => {
    const { user } = await startBattle(
      aFight({ army: 'FIGHTER', skills: skill('ARMORER', level), monster: 'RAIDER', count: 10 })
    )
    await bringTheMonsterToAttack(user)

    expect(readCombatMessages()[0]).toBe(`The Raiders do ${damage} damage.`)
  })

  test("given the hero has Expert Armorer when a monster shoots the hero's stack then the shot does 15% less", async () => {
    const { user } = await startBattle(
      aFight({ army: 'FIGHTER', skills: skill('ARMORER', 'EXPERT'), monster: 'SNIPER', count: 10 })
    )
    await letTheMonsterGoFirst(user)

    expect(readCombatMessages()[0]).toBe(
      `The Snipers do ${Math.floor(HALVED_SHOT(FULL_STACK_DAMAGE) * 0.85)} damage.`
    )
  })

  test("given the hero has Expert Armorer when a monster's Fire Shield burns the hero's stack then the burn is not lowered", async () => {
    const { user } = await startBattle(
      aFight({ army: 'FIGHTER', skills: skill('ARMORER', 'EXPERT'), monster: 'EMBER', count: 10 })
    )

    await attackTheMonster(user)

    expect(readCombatMessages()).toContain('The Fire Shield does 20 damage.')
  })

  test('given the hero has Expert Offense when the Attack bonus is already at its cap then Offense still adds 30%', async () => {
    const { user } = await startBattle(
      aFight({ army: 'BRUISER', skills: skill('OFFENSE', 'EXPERT'), monster: 'DUMMY' })
    )

    await attackTheMonster(user)

    expect(readCombatMessages()[0]).toBe('The Bruisers do 430 damage. 43 Dummies perish.')
  })

  test('given the hero has Expert Armorer and cast Shield on their stack when it is struck back then both take their share, one after the other', async () => {
    const { user } = await startBattle(
      aFight({ army: 'FIGHTER', skills: skill('ARMORER', 'EXPERT'), monster: 'BRUTE', count: 10 })
    )
    await castSpellAt(user, 'Shield', OWN_STACK)

    await attackTheMonster(user)

    expect(readCombatMessages()).toContain('The Brutes do 72 damage.')
  })

  test("when the player points at a monster then the status bar's damage counts the hero's Offense", async () => {
    const { user } = await startBattle(
      aFight({ army: 'FIGHTER', skills: skill('OFFENSE', 'EXPERT'), monster: 'DUMMY' })
    )

    await pointAtBattleHexSide(user, THE_MONSTER.row, THE_MONSTER.column, 'left')

    expect(getBattleStatusBarText()).toBe('Attack Dummies (damage 130)')
  })

  test("when the player points at an enemy hero's stack then the status bar's damage counts that hero's Armorer", async () => {
    const { user } = await startBattle(
      aScenario()
        .withSize(3)
        .withEntities(
          aHeroLeading('FIGHTER'),
          aHero()
            .withId('hero-2')
            .withName('Valeska')
            .ownedBy('blue')
            .withSecondarySkills(skill('ARMORER', 'EXPERT'))
            .withArmy([{ creature: 'DUMMY', count: 100 }])
            .at(1, 0)
        )
        .withDefinitions(definitions)
    )

    await pointAtBattleHexSide(user, THE_MONSTER.row, THE_MONSTER.column, 'left')

    expect(getBattleStatusBarText()).toBe('Attack Dummies (damage 85)')
  })

  describe('a hero who specialises in the skill', () => {
    const aLevel10Specialist = (name, army, skills) =>
      aHeroLeading(army, skills).withName(name).withExperience(LEVEL_10_EXPERIENCE)

    test('given an Offense specialist at level 10 with Basic Offense when their stack attacks then it does 15% more', async () => {
      const hero = aLevel10Specialist(SPECIALIST, 'FIGHTER', skill('OFFENSE', 'BASIC'))
      const { user } = await startBattle(aFight({ hero, monster: 'DUMMY' }))

      await attackTheMonster(user)

      expect(readCombatMessages()[0]).toBe('The Fighters do 115 damage. 11 Dummies perish.')
    })

    test('given an Offense specialist without Offense when their stack attacks then the damage is as usual', async () => {
      const hero = aLevel10Specialist(SPECIALIST, 'FIGHTER', [])
      const { user } = await startBattle(aFight({ hero, monster: 'DUMMY' }))

      await attackTheMonster(user)

      expect(readCombatMessages()[0]).toBe(
        `The Fighters do ${FULL_STACK_DAMAGE} damage. 10 Dummies perish.`
      )
    })

    test('given an Archery specialist at level 10 with Expert Archery when their shooter shoots then it does 75% more', async () => {
      const hero = aLevel10Specialist('Archer', 'BOWMAN', skill('ARCHERY', 'EXPERT'))
      const { user } = await startBattle(aFight({ hero, monster: 'DUMMY' }))

      await shootTheMonster(user)

      expect(readCombatMessages()[0]).toBe(
        `The Bowmen do ${HALVED_SHOT(175)} damage. 8 Dummies perish.`
      )
    })

    test("given an Armorer specialist at level 10 with Basic Armorer when a monster attacks the hero's stack then it does 7.5% less", async () => {
      const hero = aLevel10Specialist('Armorer', 'FIGHTER', skill('ARMORER', 'BASIC'))
      const { user } = await startBattle(aFight({ hero, monster: 'RAIDER', count: 10 }))
      await bringTheMonsterToAttack(user)

      expect(readCombatMessages()[0]).toBe('The Raiders do 92 damage.')
    })
  })
})
