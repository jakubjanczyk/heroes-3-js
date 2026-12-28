// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { readMovementPointsOf } from './adventure-panels.utils.js'
import { createMemoryEventLog, readGameData, setupMovementBehaviorApp } from './app.utils.js'
import {
  getBattleStatusBarText,
  holdRightButtonOnBattleHex,
  hoverBattleHex,
  isBattleHexReachable,
  reloadBattle,
  startBattle
} from './battle.utils.js'
import {
  aCreatureDefinition,
  aHero,
  aMonster,
  aScenario,
  aWarMachineDefinition
} from './builders.js'
import { readCreatureWindowStats } from './creature-window.utils.js'
import {
  clickHeroInHeroList,
  holdRightButtonOnHeroScreenArmySlot,
  holdRightButtonOnHeroScreenBox,
  readHeroScreenBoxPicture,
  readHeroScreenPopup,
  readHeroScreenPopupPicture
} from './hero-screen.utils.js'

const SPECIALIST = 'Guardmaster'
const BALLISTA_SPECIALIST = 'Boltmaster'
const FIXED_BONUS_SPECIALIST = 'Drillmaster'
const FIXED_DAMAGE_SPECIALIST = 'Falconer'

const GUARD_SPEED = 4
const GUARD_ATTACK = 8
const ROYAL_GUARD_ATTACK = 20
const LEVEL_3_GUARD = 3

const GUARD = aCreatureDefinition()
  .withName('Guard')
  .withNamePlural('Guards')
  .withTier(LEVEL_3_GUARD)
  .withAttack(GUARD_ATTACK)
  .withDefense(GUARD_ATTACK)
  .withSpeed(GUARD_SPEED)
  .withUpgradesTo('ROYAL_GUARD')
  .build()
const ROYAL_GUARD = aCreatureDefinition()
  .withName('Royal Guard')
  .withNamePlural('Royal Guards')
  .withTier(LEVEL_3_GUARD)
  .withAttack(ROYAL_GUARD_ATTACK)
  .withDefense(ROYAL_GUARD_ATTACK)
  .withSpeed(GUARD_SPEED)
  .build()
const FOOTMAN = aCreatureDefinition()
  .withName('Footman')
  .withNamePlural('Footmen')
  .withSpeed(GUARD_SPEED)
  .build()
const SLOW_FOOTMAN = aCreatureDefinition()
  .withName('Slow Footman')
  .withNamePlural('Slow Footmen')
  .withSpeed(GUARD_SPEED - 1)
  .build()
const FALCON = aCreatureDefinition()
  .withName('Falcon')
  .withNamePlural('Falcons')
  .withAttack(5)
  .withDamage({ min: 1, max: 3 })
  .withSpeed(20)
  .build()
const BALLISTA_ATTACK = 10
const TEST_BALLISTA = aCreatureDefinition()
  .withName('Ballista')
  .withNamePlural('Ballistas')
  .withTier(5)
  .withAttack(BALLISTA_ATTACK)
  .withDefense(BALLISTA_ATTACK)
  .withSpeed(0)
  .withAbilities(['warMachine', 'doubleWide', 'ranged', 'unlimitedShots'])
  .build()

const definitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  resources: readGameData('resources.json'),
  monsters: {
    ...readGameData('monsters.json'),
    GUARD,
    ROYAL_GUARD,
    FOOTMAN,
    SLOW_FOOTMAN,
    FALCON,
    TEST_BALLISTA
  },
  artifacts: {
    BALLISTA: aWarMachineDefinition()
      .withName('Ballista')
      .withSlot('BALLISTA')
      .withCreature('TEST_BALLISTA')
      .build()
  },
  heroes: {
    GUARDMASTER: {
      name: SPECIALIST,
      heroClass: 'KNIGHT',
      specialty: { name: 'Guards', description: 'Guards get better.', creature: 'GUARD' }
    },
    BOLTMASTER: {
      name: BALLISTA_SPECIALIST,
      heroClass: 'KNIGHT',
      specialty: {
        name: 'Ballista',
        description: 'The Ballista gets better.',
        creature: 'TEST_BALLISTA'
      }
    },
    DRILLMASTER: {
      name: FIXED_BONUS_SPECIALIST,
      heroClass: 'KNIGHT',
      specialty: {
        name: 'Guards',
        description: 'Guards receive +2 Att, +1 Def, and +5 Dmg.',
        creature: 'GUARD',
        creatureBonus: { attack: 2, defense: 1, damage: 5 }
      }
    },
    FALCONER: {
      name: FIXED_DAMAGE_SPECIALIST,
      heroClass: 'KNIGHT',
      specialty: {
        name: 'Falcons',
        description: 'Falcons receive +5 Dmg.',
        creature: 'FALCON',
        creatureBonus: { damage: 5 }
      }
    }
  }
}

const EXPERIENCE_OF_LEVEL = { 1: 0, 2: 1000, 3: 2000, 4: 3200, 5: 4600, 6: 6200 }
const NO_SKILLS = { attack: 0, defense: 0, power: 1, knowledge: 1 }

const OWN_HEX = { row: 6, column: 1 }
const ENEMY_HEX = { row: 6, column: 15 }
const OWN_BALLISTA = { row: 4, column: 1 }

const stack = (creature, count = 10) => ({ creature, count })

const aSpecialist = ({
  level = 1,
  army = [stack('GUARD')],
  name = SPECIALIST,
  skills = NO_SKILLS
} = {}) =>
  aHero()
    .withName(name)
    .withPrimarySkills(skills)
    .withSecondarySkills([])
    .withExperience(EXPERIENCE_OF_LEVEL[level])
    .withArmy(army)

const aFixedBonusSpecialist = (changes) => aSpecialist({ name: FIXED_BONUS_SPECIALIST, ...changes })

const aFight = (hero) =>
  aScenario()
    .withSize(3)
    .withEntities(hero, aMonster().withType('FOOTMAN').withCount(10).withStacks(1).at(1, 0))
    .withDefinitions(definitions)

const canReachInRow = (distance) => isBattleHexReachable(OWN_HEX.row, OWN_HEX.column + distance)

const statOf = (label) => readCreatureWindowStats().find((stat) => stat.startsWith(label))

async function openBattleWindowOf(hero, hex = OWN_HEX) {
  const { user } = await startBattle(aFight(hero))
  await holdRightButtonOnBattleHex(user, hex.row, hex.column)
}

describe('creature specialties behavior', () => {
  describe('in battle', () => {
    test('given a level-1 specialist then their creatures reach one hex further than their speed', async () => {
      await startBattle(aFight(aSpecialist()))

      expect(canReachInRow(GUARD_SPEED + 1)).toBe(true)
    })

    test('given a specialist then the upgrade of their creature also reaches one hex further', async () => {
      await startBattle(aFight(aSpecialist({ army: [stack('ROYAL_GUARD')] })))

      expect(canReachInRow(GUARD_SPEED + 1)).toBe(true)
    })

    test('given a specialist then their other creatures keep their own speed', async () => {
      await startBattle(aFight(aSpecialist({ army: [stack('FOOTMAN')] })))

      expect(canReachInRow(GUARD_SPEED + 1)).toBe(false)
    })

    test("given a specialist below the creature's level then its Attack and Defense are unchanged", async () => {
      await openBattleWindowOf(aSpecialist({ level: LEVEL_3_GUARD - 1 }))

      expect(statOf('Attack')).toBe('Attack 8')
      expect(statOf('Defense')).toBe('Defense 8')
    })

    test("given a specialist at the creature's level then its Attack and Defense rise by 5% rounded up", async () => {
      await openBattleWindowOf(aSpecialist({ level: LEVEL_3_GUARD }))

      expect(statOf('Attack')).toBe('Attack 8 (9)')
      expect(statOf('Defense')).toBe('Defense 8 (9)')
    })

    test("given a specialist at twice the creature's level then the bonus is 10%", async () => {
      await openBattleWindowOf(aSpecialist({ level: 6, army: [stack('ROYAL_GUARD')] }))

      expect(statOf('Attack')).toBe('Attack 20 (22)')
    })

    test("given a specialist then the upgrade's bonus is a percent of its own Attack", async () => {
      await openBattleWindowOf(aSpecialist({ level: LEVEL_3_GUARD, army: [stack('ROYAL_GUARD')] }))

      expect(statOf('Attack')).toBe('Attack 20 (21)')
    })

    test("the hero's own Attack adds on top of the specialty", async () => {
      await openBattleWindowOf(
        aSpecialist({ level: LEVEL_3_GUARD, skills: { ...NO_SKILLS, attack: 2 } })
      )

      expect(statOf('Attack')).toBe('Attack 8 (11)')
    })

    test("the specialty raises the creature window's speed", async () => {
      await openBattleWindowOf(aSpecialist())

      expect(statOf('Speed')).toBe('Speed 4 (5)')
    })

    test('given a Ballista specialist at level 5 then the Ballista gets 5% Attack and Defense rounded up', async () => {
      await openBattleWindowOf(
        aSpecialist({ name: BALLISTA_SPECIALIST, level: 5 }).withArtifacts(['BALLISTA']),
        OWN_BALLISTA
      )

      expect(statOf('Attack')).toBe('Attack 10 (11)')
      expect(statOf('Defense')).toBe('Defense 10 (11)')
    })

    test('given a Ballista specialist below level 5 then the Ballista is unchanged', async () => {
      await openBattleWindowOf(
        aSpecialist({ name: BALLISTA_SPECIALIST, level: 4 }).withArtifacts(['BALLISTA']),
        OWN_BALLISTA
      )

      expect(statOf('Attack')).toBe('Attack 10')
    })

    test("given a fixed-bonus specialist at level 1 then their creature's window shows the raised Attack, Defense and Damage", async () => {
      await openBattleWindowOf(aFixedBonusSpecialist({ level: 1 }))

      expect(statOf('Attack')).toBe('Attack 8 (10)')
      expect(statOf('Defense')).toBe('Defense 8 (9)')
      expect(statOf('Damage')).toBe('Damage 6 - 8')
    })

    test('given a fixed-bonus specialist then the upgrade of their creature gets the same bonus', async () => {
      await openBattleWindowOf(aFixedBonusSpecialist({ army: [stack('ROYAL_GUARD')] }))

      expect(statOf('Attack')).toBe('Attack 20 (22)')
      expect(statOf('Defense')).toBe('Defense 20 (21)')
      expect(statOf('Damage')).toBe('Damage 6 - 8')
    })

    test('given a fixed-bonus specialist at a high level then the bonus is the same as at level 1', async () => {
      await openBattleWindowOf(aFixedBonusSpecialist({ level: 6 }))

      expect(statOf('Attack')).toBe('Attack 8 (10)')
      expect(statOf('Defense')).toBe('Defense 8 (9)')
      expect(statOf('Damage')).toBe('Damage 6 - 8')
    })

    test('given a fixed-bonus specialist then their creatures reach no further than their own speed', async () => {
      await startBattle(aFight(aFixedBonusSpecialist()))

      expect(canReachInRow(GUARD_SPEED)).toBe(true)
      expect(canReachInRow(GUARD_SPEED + 1)).toBe(false)
    })

    test("given a fixed-bonus specialist then their other creatures' Damage is unchanged", async () => {
      await openBattleWindowOf(aFixedBonusSpecialist({ army: [stack('FOOTMAN')] }))

      expect(statOf('Damage')).toBe('Damage 1 - 3')
    })

    test('given a fixed-bonus specialist when the player points at an enemy then the damage shown uses the raised damage', async () => {
      const falconer = aSpecialist({ name: FIXED_DAMAGE_SPECIALIST, army: [stack('FALCON', 10)] })
      const { user } = await startBattle(aFight(falconer))

      await hoverBattleHex(user, ENEMY_HEX.row, ENEMY_HEX.column)

      expect(getBattleStatusBarText()).toBe('Attack Footmen (damage 60-80)')
    })

    test("the specialty's bonuses are still there after a reload", async () => {
      const scenario = aFight(aSpecialist({ level: LEVEL_3_GUARD }))
      const eventLog = createMemoryEventLog()
      await startBattle(scenario, { eventLog })

      const { user } = await reloadBattle(scenario, { eventLog })
      await holdRightButtonOnBattleHex(user, OWN_HEX.row, OWN_HEX.column)

      expect(statOf('Attack')).toBe('Attack 8 (9)')
      expect(statOf('Speed')).toBe('Speed 4 (5)')
    })
  })

  describe('on the adventure map', () => {
    const setupApp = (hero) =>
      setupMovementBehaviorApp({
        loadGameOptions: aScenario()
          .withSize(4)
          .withEntities(hero)
          .withDefinitions(definitions)
          .build(),
        appConfig: { interactionModalTransitionMs: 0 }
      })

    const SPEED_4_POINTS = 1560
    const SPEED_5_POINTS = 1630
    const SPEED_3_POINTS = 1500

    test('given another creature as fast as the specialty creature then its speed sets the movement points', async () => {
      await setupApp(aSpecialist({ army: [stack('GUARD'), stack('FOOTMAN')] }))

      expect(readMovementPointsOf(SPECIALIST).max).toBe(String(SPEED_4_POINTS))
    })

    test('given the slowest stack is the specialty creature then the hero moves as with one more speed', async () => {
      await setupApp(aSpecialist())

      expect(readMovementPointsOf(SPECIALIST).max).toBe(String(SPEED_5_POINTS))
    })

    test('given the slowest stack is another creature then the movement points are unchanged', async () => {
      await setupApp(aSpecialist({ army: [stack('GUARD'), stack('SLOW_FOOTMAN')] }))

      expect(readMovementPointsOf(SPECIALIST).max).toBe(String(SPEED_3_POINTS))
    })

    test("the hero screen's creature window shows the stats with the specialty", async () => {
      const { user } = await setupApp(aSpecialist({ level: LEVEL_3_GUARD }))
      await clickHeroInHeroList(user, SPECIALIST)

      await holdRightButtonOnHeroScreenArmySlot(user, 1)

      expect(statOf('Attack')).toBe('Attack 8 (9)')
      expect(statOf('Defense')).toBe('Defense 8 (9)')
      expect(statOf('Speed')).toBe('Speed 4 (5)')
    })

    test("given a fixed-bonus specialist then the hero screen's creature window shows the raised Damage", async () => {
      const { user } = await setupApp(aFixedBonusSpecialist())
      await clickHeroInHeroList(user, FIXED_BONUS_SPECIALIST)

      await holdRightButtonOnHeroScreenArmySlot(user, 1)

      expect(statOf('Damage')).toBe('Damage 6 - 8')
    })
  })

  describe('the specialty box', () => {
    const openHeroScreenOf = async (hero) => {
      const app = await setupMovementBehaviorApp({
        loadGameOptions: aScenario()
          .withSize(4)
          .withEntities(hero)
          .withDefinitions(definitions)
          .build(),
        appConfig: { interactionModalTransitionMs: 0 }
      })
      await clickHeroInHeroList(app.user, hero.build().name)
      return app
    }

    test("given a creature specialist then the Specialty box shows the creature's picture", async () => {
      await openHeroScreenOf(aSpecialist())

      expect(readHeroScreenBoxPicture('Specialty')).toBe('Guard')
    })

    test("given a Ballista specialist then the Specialty box shows the Ballista's picture", async () => {
      await openHeroScreenOf(aSpecialist({ name: BALLISTA_SPECIALIST }))

      expect(readHeroScreenBoxPicture('Specialty')).toBe('Ballista')
    })

    test('holding the right button on the Specialty box shows the specialty with its title and picture', async () => {
      const { user } = await openHeroScreenOf(aSpecialist())

      await holdRightButtonOnHeroScreenBox(user, 'Specialty')

      expect(readHeroScreenPopup().title).toBe('Guards')
      expect(readHeroScreenPopup().lines).toEqual(['Guards get better.'])
      expect(readHeroScreenPopupPicture()).toBe('Guard')
    })
  })
})
