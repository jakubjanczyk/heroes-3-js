// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { createMemoryEventLog, readGameData, waitMs } from './app.utils.js'
import {
  attackBattleHexFrom,
  clickBattleButton,
  moveActiveStackTo,
  queryBattleResults,
  readActiveStack,
  readBattleEffects,
  readCombatMessages,
  reloadBattle,
  shootAt,
  startBattle
} from './battle.utils.js'
import { aCreatureDefinition, aHero, aMonster, aScenario } from './builders.js'

const definitions = {
  monsters: readGameData('monsters.json'),
  secondarySkills: readGameData('secondary-skills.json')
}

const stack = (creature, count = 10) => ({ creature, count })
const basic = (skill) => ({ skill, level: 'BASIC' })
const advanced = (skill) => ({ skill, level: 'ADVANCED' })
const expert = (skill) => ({ skill, level: 'EXPERT' })

const stackAt = (name, row, column) => ({ stack: name, row, column })

// Rolls for morale or luck, under the chance to take effect.
const ALWAYS = () => 0

// Hands out the rolls in turn, starting over at the end.
function rollsInTurn(...values) {
  let index = 0
  return () => {
    const value = values[index % values.length]
    index += 1
    return value
  }
}

// The monster is one stack on row 6, column 15. Skeletons are undead, so their morale is 0, and
// monsters have no luck. With two hero stacks the first starts on row 3 and the second on row 9,
// both in column 1; with one, on row 6.
const aFight = ({ army, skills = [], monsterType = 'SKELETON', monsterCount = 100 }) =>
  aScenario()
    .withSize(3)
    .withEntities(
      aHero().withArmy(army).withSecondarySkills(skills),
      aMonster().withType(monsterType).withCount(monsterCount).withStacks(1).at(1, 0)
    )
    .withDefinitions(definitions)

// All troops of one alignment: morale +1. The Pikemen are as fast as the Skeletons and go first.
const twoPikemen = ({ skills } = {}) =>
  aFight({ army: [stack('PIKEMAN'), stack('PIKEMAN')], skills })

const FIRST_PIKEMEN = { row: 3, column: 1 }
const SECOND_PIKEMEN = stackAt('Pikemen 10', 9, 1)

// One alignment and Angels in the army: morale +2. The Archangel (speed 18) reaches the
// Skeletons from where it starts.
const anArchangel = ({ skills, monsterCount } = {}) =>
  aFight({ army: [stack('ARCHANGEL', 1)], skills, monsterCount })

async function attackSkeletonsFromTheLeft(user) {
  await attackBattleHexFrom(user, 6, 15, 'left')
}

// Pikemen, Centaurs and Imps are of three towns: morale -1. A Peasant brings a fourth (-2), and a
// Skeleton a fifth with undead in the army (-3). The Centaurs (speed 6) act first, then the Imps
// (speed 5).
const threeTowns = [stack('PIKEMAN'), stack('CENTAUR'), stack('IMP')]
const fourTowns = [...threeTowns, stack('PEASANT')]
const fiveTowns = [...fourTowns, stack('SKELETON')]

const HIGH_MORALE = (name) => `High morale enables the ${name} to attack again.`
const LOW_MORALE = (name) => `Low morale causes the ${name} to freeze in panic.`
const GOOD_LUCK = (name) => `Good luck shines on the ${name}.`

describe('battle morale and luck behavior', () => {
  describe('good morale', () => {
    test('given a stack with good morale when it attacks then it acts again', async () => {
      const { user } = await startBattle(anArchangel(), { appConfig: { moraleRandom: ALWAYS } })

      await attackSkeletonsFromTheLeft(user)

      expect(readActiveStack()).toEqual(stackAt('Archangel 1', 6, 14))
      expect(readCombatMessages().at(-1)).toBe(HIGH_MORALE('Archangel'))
    })

    test('given a stack with good morale when it moves then it acts again', async () => {
      const { user } = await startBattle(twoPikemen(), { appConfig: { moraleRandom: ALWAYS } })

      await moveActiveStackTo(user, FIRST_PIKEMEN.row, 2)

      expect(readActiveStack()).toEqual(stackAt('Pikemen 10', FIRST_PIKEMEN.row, 2))
      expect(readCombatMessages()).toEqual([HIGH_MORALE('Pikemen')])
    })

    test('given a stack with good morale when it shoots then it acts again', async () => {
      const { user } = await startBattle(aFight({ army: [stack('ARCHER'), stack('PIKEMAN')] }), {
        appConfig: { moraleRandom: ALWAYS }
      })

      await shootAt(user, 6, 15)

      expect(readActiveStack()).toEqual(stackAt('Archers 10', 3, 1))
      expect(readCombatMessages().at(-1)).toBe(HIGH_MORALE('Archers'))
    })

    // The chance is 1, 2 or 3 in 24.
    test.each([
      { morale: 1, skills: [], roll: 1 / 24 - 0.001 },
      { morale: 2, skills: [basic('LEADERSHIP')], roll: 2 / 24 - 0.001 },
      { morale: 3, skills: [advanced('LEADERSHIP')], roll: 3 / 24 - 0.001 }
    ])('given morale +$morale when the roll is under $morale in 24 then the stack acts again', async ({
      skills,
      roll
    }) => {
      const { user } = await startBattle(twoPikemen({ skills }), {
        appConfig: { moraleRandom: () => roll }
      })

      await moveActiveStackTo(user, FIRST_PIKEMEN.row, 2)

      expect(readActiveStack()).toEqual(stackAt('Pikemen 10', FIRST_PIKEMEN.row, 2))
    })

    test.each([
      { morale: 1, skills: [], roll: 1 / 24 },
      { morale: 2, skills: [basic('LEADERSHIP')], roll: 2 / 24 },
      { morale: 3, skills: [advanced('LEADERSHIP')], roll: 3 / 24 }
    ])('given morale +$morale when the roll is $morale in 24 then the next stack acts', async ({
      skills,
      roll
    }) => {
      const { user } = await startBattle(twoPikemen({ skills }), {
        appConfig: { moraleRandom: () => roll }
      })

      await moveActiveStackTo(user, FIRST_PIKEMEN.row, 2)

      expect(readActiveStack()).toEqual(SECOND_PIKEMEN)
    })

    test('given a stack with good morale when it defends then the next stack acts', async () => {
      const { user } = await startBattle(twoPikemen(), { appConfig: { moraleRandom: ALWAYS } })

      await clickBattleButton(user, 'Defend')

      expect(readActiveStack()).toEqual(SECOND_PIKEMEN)
      expect(readCombatMessages()).toEqual([])
    })

    test('given a stack acted again on good morale when it acts then the next stack acts', async () => {
      const { user } = await startBattle(twoPikemen(), { appConfig: { moraleRandom: ALWAYS } })
      await moveActiveStackTo(user, FIRST_PIKEMEN.row, 2)

      await moveActiveStackTo(user, FIRST_PIKEMEN.row, 3)

      expect(readActiveStack()).toEqual(SECOND_PIKEMEN)
    })

    // 700 Skeletons lose 19 to the Archangel's 115 damage; the 681 left strike back for 255
    // (681 x 1, -62.5% for 5 Attack against 30 Defense), more than its 250 health.
    test('given a stack with good morale when the retaliation kills it then the next stack acts', async () => {
      const { user } = await startBattle(
        aFight({ army: [stack('ARCHANGEL', 1), stack('PIKEMAN')], monsterCount: 700 }),
        { appConfig: { moraleRandom: ALWAYS } }
      )

      await attackBattleHexFrom(user, 6, 15, 'top-left')

      expect(readActiveStack()).toEqual(SECOND_PIKEMEN)
      expect(readCombatMessages()).not.toContain(HIGH_MORALE('Archangel'))
    })

    // The Archangel's 115 damage kills all 10 Skeletons (60 health).
    test('given a stack with good morale when its attack wins the battle then the battle ends', async () => {
      const { user } = await startBattle(anArchangel({ monsterCount: 10 }), {
        appConfig: { moraleRandom: ALWAYS }
      })

      await attackSkeletonsFromTheLeft(user)

      expect(queryBattleResults()).toBeTruthy()
      expect(readCombatMessages()).not.toContain(HIGH_MORALE('Archangel'))
    })

    // Expert Leadership +3, two towns 0, undead in the army -1: the Pikemen have morale +2.
    test('given an undead stack in an army with good morale when it acts then the next stack acts', async () => {
      const { user } = await startBattle(
        aFight({
          army: [stack('SKELETON'), stack('PIKEMAN')],
          skills: [expert('LEADERSHIP')]
        }),
        { appConfig: { moraleRandom: ALWAYS } }
      )

      await moveActiveStackTo(user, FIRST_PIKEMEN.row, 2)

      expect(readActiveStack()).toEqual(SECOND_PIKEMEN)
    })

    // The second Pikemen's roll misses; the first Pikemen's, at the end of the round, does not.
    test('given a stack with good morale waited when it acts at the end of the round then it acts again', async () => {
      const { user } = await startBattle(twoPikemen(), {
        appConfig: { moraleRandom: rollsInTurn(0.99, 0) }
      })
      await clickBattleButton(user, 'Wait')
      await moveActiveStackTo(user, 9, 2)

      await moveActiveStackTo(user, FIRST_PIKEMEN.row, 2)

      expect(readActiveStack()).toEqual(stackAt('Pikemen 10', FIRST_PIKEMEN.row, 2))
      expect(readCombatMessages()).toEqual([HIGH_MORALE('Pikemen')])
    })

    // The hero's Skeletons have no morale; the monster's Pikemen, all of one alignment, +1.
    test('given a monster stack with good morale when it acts then it acts again', async () => {
      const { user } = await startBattle(
        aFight({ army: [stack('SKELETON')], monsterType: 'PIKEMAN', monsterCount: 10 }),
        { appConfig: { moraleRandom: ALWAYS } }
      )

      await clickBattleButton(user, 'Defend')

      expect(readCombatMessages()).toContain(HIGH_MORALE('Pikemen'))
    })
  })

  describe('bad morale', () => {
    test('given a stack with bad morale when its turn comes and it freezes then the next stack acts', async () => {
      await startBattle(aFight({ army: threeTowns }), {
        appConfig: { moraleRandom: rollsInTurn(0, 0.99) }
      })

      expect(readActiveStack().stack).toBe('Imps 10')
      expect(readCombatMessages()).toEqual([LOW_MORALE('Centaurs')])
    })

    // The chance is 2, 4 or 6 in 24.
    test.each([
      { morale: -1, army: threeTowns, roll: 2 / 24 - 0.001 },
      { morale: -2, army: fourTowns, roll: 4 / 24 - 0.001 },
      { morale: -3, army: fiveTowns, roll: 6 / 24 - 0.001 }
    ])('given morale $morale when the roll is under the chance then the stack freezes', async ({
      army,
      roll
    }) => {
      await startBattle(aFight({ army }), {
        appConfig: { moraleRandom: rollsInTurn(roll, 0.99) }
      })

      expect(readActiveStack().stack).toBe('Imps 10')
    })

    test.each([
      { morale: -1, army: threeTowns, roll: 2 / 24 },
      { morale: -2, army: fourTowns, roll: 4 / 24 },
      { morale: -3, army: fiveTowns, roll: 6 / 24 }
    ])('given morale $morale when the roll is the chance then the stack acts', async ({
      army,
      roll
    }) => {
      await startBattle(aFight({ army }), { appConfig: { moraleRandom: () => roll } })

      expect(readActiveStack().stack).toBe('Centaurs 10')
    })

    // The Centaurs act and wait; the Imps and the Pikemen freeze, the Skeletons walk. Every roll
    // after the first is under the chance.
    test('given a stack with bad morale waited when its turn comes back then it acts', async () => {
      const { user } = await startBattle(aFight({ army: threeTowns }), {
        appConfig: { moraleRandom: rollsInTurn(0.99, 0, 0, 0) }
      })

      await clickBattleButton(user, 'Wait')

      expect(readActiveStack().stack).toBe('Centaurs 10')
      expect(readCombatMessages()).toEqual([LOW_MORALE('Imps'), LOW_MORALE('Pikemen')])
    })

    // The Centaurs and the Imps freeze; the Skeletons, as slow as the monster's, act next.
    test('given an undead stack in an army with bad morale when its turn comes then it acts', async () => {
      await startBattle(aFight({ army: [stack('SKELETON'), stack('CENTAUR'), stack('IMP')] }), {
        appConfig: { moraleRandom: ALWAYS }
      })

      expect(readActiveStack().stack).toBe('Skeletons 10')
    })
  })

  describe('luck', () => {
    // 50 damage, +130% for 30 Attack against 4 Defense and +100% for luck: 165. Without luck, 115.
    test('given a stack with good luck when it strikes lucky then it does double its base damage', async () => {
      const { user } = await startBattle(anArchangel({ skills: [basic('LUCK')] }), {
        appConfig: { luckRandom: ALWAYS }
      })

      await attackSkeletonsFromTheLeft(user)

      expect(readCombatMessages().slice(0, 2)).toEqual([
        GOOD_LUCK('Archangel'),
        'The Archangel does 165 damage. 27 Skeletons perish.'
      ])
    })

    // 20 damage, +10% for 6 Attack against 4 Defense and +100% for luck, halved for the distance:
    // 21. Without luck, 11.
    test('given a shooter with good luck when it shoots lucky then it does double its base damage', async () => {
      const { user } = await startBattle(
        aFight({ army: [stack('ARCHER')], skills: [basic('LUCK')] }),
        { appConfig: { luckRandom: ALWAYS } }
      )

      await shootAt(user, 6, 15)

      expect(readCombatMessages().slice(0, 2)).toEqual([
        GOOD_LUCK('Archers'),
        'The Archers do 21 damage. 3 Skeletons perish.'
      ])
    })

    // The Angel flies 12 hexes toward the Pikemen, then attacks them for 85 (+70% for 20 Attack
    // against 6 Defense with the Pikemen defending) and kills 8. The 42 left strike back for 42,
    // +100% for luck and -40% for 4 Attack against 20 Defense: 50. Without luck, 25.
    test('given a stack with good luck when it strikes back lucky then it does double its base damage', async () => {
      const { user } = await startBattle(
        aFight({
          army: [stack('PIKEMAN', 50)],
          skills: [basic('LUCK')],
          monsterType: 'ANGEL',
          monsterCount: 1
        }),
        { appConfig: { luckRandom: ALWAYS } }
      )

      await clickBattleButton(user, 'Defend')

      expect(readCombatMessages().slice(-2)).toEqual([
        GOOD_LUCK('Pikemen'),
        'The Pikemen do 50 damage.'
      ])
    })

    // The chance is 1, 2 or 3 in 24.
    test.each([
      { luck: 1, skills: [basic('LUCK')], roll: 1 / 24 - 0.001 },
      { luck: 2, skills: [advanced('LUCK')], roll: 2 / 24 - 0.001 },
      { luck: 3, skills: [expert('LUCK')], roll: 3 / 24 - 0.001 }
    ])('given luck +$luck when the roll is under $luck in 24 then the strike is lucky', async ({
      skills,
      roll
    }) => {
      const { user } = await startBattle(anArchangel({ skills }), {
        appConfig: { luckRandom: () => roll }
      })

      await attackSkeletonsFromTheLeft(user)

      expect(readCombatMessages()[0]).toBe(GOOD_LUCK('Archangel'))
    })

    test.each([
      { luck: 1, skills: [basic('LUCK')], roll: 1 / 24 },
      { luck: 2, skills: [advanced('LUCK')], roll: 2 / 24 },
      { luck: 3, skills: [expert('LUCK')], roll: 3 / 24 }
    ])('given luck +$luck when the roll is $luck in 24 then the strike is not lucky', async ({
      skills,
      roll
    }) => {
      const { user } = await startBattle(anArchangel({ skills }), {
        appConfig: { luckRandom: () => roll }
      })

      await attackSkeletonsFromTheLeft(user)

      expect(readCombatMessages()[0]).toBe('The Archangel does 115 damage. 19 Skeletons perish.')
    })

    test('given a stack with neutral luck then its strikes are never lucky', async () => {
      const { user } = await startBattle(anArchangel(), { appConfig: { luckRandom: ALWAYS } })

      await attackSkeletonsFromTheLeft(user)

      expect(readCombatMessages()[0]).toBe('The Archangel does 115 damage. 19 Skeletons perish.')
    })
  })

  describe("the enemy's Devils", () => {
    // Fiends lower the luck of the army they fight by 1, as Devils do; each has 10 health.
    const aFiend = (name = 'Fiend') =>
      aCreatureDefinition()
        .withName(name)
        .withNamePlural(`${name}s`)
        .withHealth(10)
        .withEnemyLuck(-1)
    const FIENDS = {
      FIEND: aFiend().build(),
      IMP_LORD: aFiend('Imp Lord').build(),
      FLYING_FIEND: aFiend('Flying Fiend').withSpeed(20).withAbilities(['flying']).build()
    }
    const withFiends = { ...definitions, monsters: { ...definitions.monsters, ...FIENDS } }

    // The Archangel kills the one Fiend or Imp Lord it attacks and none strike back.
    const anArchangelAgainst = ({ skills, enemyArmy }) =>
      aScenario()
        .withSize(3)
        .withEntities(
          aHero()
            .withArmy([stack('ARCHANGEL', 1)])
            .withSecondarySkills(skills),
          aHero().withId('hero-2').ownedBy('blue').withArmy(enemyArmy).at(1, 0)
        )
        .withDefinitions(withFiends)

    // Just under 1 in 24: lucky at luck +1 and above.
    const UNDER_ONE_IN_24 = () => 0.04

    const archangelLuckLines = () =>
      readCombatMessages().filter((line) => line === GOOD_LUCK('Archangel'))

    const attackFrom = (user, row) => attackBattleHexFrom(user, row, 15, 'left')

    test('given a hero with +1 luck against Devils when the roll is just under 1 in 24 then the strike is not lucky', async () => {
      const scenario = anArchangelAgainst({
        skills: [basic('LUCK')],
        enemyArmy: [stack('FIEND', 1), stack('ARCHER', 50)]
      })
      const { user } = await startBattle(scenario, { appConfig: { luckRandom: UNDER_ONE_IN_24 } })

      await attackFrom(user, 3)

      expect(archangelLuckLines()).toEqual([])
    })

    test('given a hero with +2 luck against Devils when the roll is just under 1 in 24 then the strike is lucky', async () => {
      const scenario = anArchangelAgainst({
        skills: [advanced('LUCK')],
        enemyArmy: [stack('FIEND', 1), stack('ARCHER', 50)]
      })
      const { user } = await startBattle(scenario, { appConfig: { luckRandom: UNDER_ONE_IN_24 } })

      await attackFrom(user, 3)

      expect(archangelLuckLines()).toEqual([GOOD_LUCK('Archangel')])
    })

    test('given a hero with +2 luck against two kinds of Devils when the roll is just under 1 in 24 then the strike is still lucky', async () => {
      const scenario = anArchangelAgainst({
        skills: [advanced('LUCK')],
        enemyArmy: [stack('FIEND', 1), stack('IMP_LORD', 1)]
      })
      const { user } = await startBattle(scenario, { appConfig: { luckRandom: UNDER_ONE_IN_24 } })

      await attackFrom(user, 3)

      expect(archangelLuckLines()).toEqual([GOOD_LUCK('Archangel')])
    })

    // The Archangel kills the Fiend, the Archers shoot, and next round it attacks the Archers.
    test('given the Devils have died when the hero with +1 luck attacks again then the strike is still not lucky', async () => {
      const scenario = anArchangelAgainst({
        skills: [basic('LUCK')],
        enemyArmy: [stack('FIEND', 1), stack('ARCHER', 50)]
      })
      const { user } = await startBattle(scenario, { appConfig: { luckRandom: UNDER_ONE_IN_24 } })
      await attackFrom(user, 3)
      await waitMs(1000)

      await attackFrom(user, 9)

      expect(archangelLuckLines()).toEqual([])
    })

    test("given the hero's own Devils when they strike with +1 luck and a roll just under 1 in 24 then the strike is lucky", async () => {
      const scenario = aScenario()
        .withSize(3)
        .withEntities(
          aHero()
            .withArmy([stack('FLYING_FIEND', 1)])
            .withSecondarySkills([basic('LUCK')]),
          aMonster().withType('SKELETON').withCount(100).withStacks(1).at(1, 0)
        )
        .withDefinitions(withFiends)
      const { user } = await startBattle(scenario, { appConfig: { luckRandom: UNDER_ONE_IN_24 } })

      await attackSkeletonsFromTheLeft(user)

      expect(readCombatMessages()[0]).toBe(GOOD_LUCK('Flying Fiend'))
    })

    test('given a hero with +1 luck against Devils when the page reloads then the strike is still not lucky', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = anArchangelAgainst({
        skills: [basic('LUCK')],
        enemyArmy: [stack('FIEND', 1), stack('ARCHER', 50)]
      })
      await startBattle(scenario, { eventLog })
      const { user } = await reloadBattle(scenario, {
        eventLog,
        appConfig: { luckRandom: UNDER_ONE_IN_24 }
      })

      await attackFrom(user, 3)

      expect(archangelLuckLines()).toEqual([])
    })
  })

  describe('creatures whose morale is at least +1', () => {
    const BULLS = {
      BULL: aCreatureDefinition()
        .withName('Bull')
        .withNamePlural('Bulls')
        .withFaction('DUNGEON')
        .withSpeed(20)
        .withHealth(100)
        .withMoraleAtLeast(1)
        .build(),
      DREAD: aCreatureDefinition()
        .withName('Dread')
        .withNamePlural('Dreads')
        .withEnemyMorale(-1)
        .build()
    }
    const withBulls = { ...definitions, monsters: { ...definitions.monsters, ...BULLS } }

    const aBullFight = ({ army, skills = [], enemyArmy = [stack('SKELETON', 100)] }) =>
      aScenario()
        .withSize(3)
        .withEntities(
          aHero().withArmy(army).withSecondarySkills(skills),
          aHero().withId('hero-2').ownedBy('blue').withArmy(enemyArmy).at(1, 0)
        )
        .withDefinitions(withBulls)

    // The Bulls and Pikemen are of two towns and the Skeletons undead: morale -1.
    const bullsOfTwoTownsWithUndead = [stack('BULL'), stack('PIKEMAN'), stack('SKELETON')]
    const UNDER_ONE_IN_24 = () => 1 / 24 - 0.001
    const UNDER_TWO_IN_24 = () => 2 / 24 - 0.001

    async function moveTheBulls(user) {
      const { row } = readActiveStack()
      await moveActiveStackTo(user, row, 2)
    }

    test('given a stack with morale at least +1 in an army with -1 morale when the roll is just under 1 in 24 then it acts again', async () => {
      const { user } = await startBattle(aBullFight({ army: bullsOfTwoTownsWithUndead }), {
        appConfig: { moraleRandom: UNDER_ONE_IN_24 }
      })

      await moveTheBulls(user)

      expect(readCombatMessages()).toEqual([HIGH_MORALE('Bulls')])
    })

    test('given a stack with morale at least +1 against Bone Dragons when the roll is just under 1 in 12 then it does not freeze', async () => {
      await startBattle(
        aBullFight({ army: bullsOfTwoTownsWithUndead, enemyArmy: [stack('DREAD', 1)] }),
        { appConfig: { moraleRandom: UNDER_TWO_IN_24 } }
      )

      expect(readCombatMessages()).not.toContain(LOW_MORALE('Bulls'))
      expect(readActiveStack().stack).toBe('Bulls 10')
    })

    // One alignment and Basic Leadership: +2.
    test('given a stack with morale at least +1 in an army with +2 morale when the roll is just under 2 in 24 then it acts again', async () => {
      const { user } = await startBattle(
        aBullFight({ army: [stack('BULL'), stack('BULL')], skills: [basic('LEADERSHIP')] }),
        { appConfig: { moraleRandom: UNDER_TWO_IN_24 } }
      )

      await moveTheBulls(user)

      expect(readCombatMessages()).toEqual([HIGH_MORALE('Bulls')])
    })
  })

  describe("the enemy's Bone Dragons", () => {
    // Dreads lower the morale of the army they fight by 1, as Bone and Ghost Dragons do.
    const aDread = (name = 'Dread') =>
      aCreatureDefinition()
        .withName(name)
        .withNamePlural(`${name}s`)
        .withHealth(10)
        .withSpeed(1)
        .withEnemyMorale(-1)
    const DREADS = {
      DREAD: aDread().build(),
      GHOST_DREAD: aDread('Ghost Dread').build(),
      FLYING_DREAD: aDread('Flying Dread')
        .withSpeed(20)
        .withHealth(1000)
        .withAbilities(['flying'])
        .build()
    }
    const withDreads = { ...definitions, monsters: { ...definitions.monsters, ...DREADS } }

    // Pikemen and Centaurs are of two towns: morale 0. The Centaurs act first.
    const twoTowns = [stack('CENTAUR'), stack('PIKEMAN')]

    const aFightAgainst = ({ army, skills = [], enemyArmy = [stack('DREAD', 1)] }) =>
      aScenario()
        .withSize(3)
        .withEntities(
          aHero().withArmy(army).withSecondarySkills(skills),
          aHero().withId('hero-2').ownedBy('blue').withArmy(enemyArmy).at(1, 0)
        )
        .withDefinitions(withDreads)

    const UNDER_ONE_IN_24 = () => 1 / 24 - 0.001
    const UNDER_ONE_IN_12 = () => 2 / 24 - 0.001
    const ONE_IN_12 = () => 2 / 24

    test('given a stack with +1 morale against Bone Dragons when the roll is just under 1 in 24 then it does not act again', async () => {
      const { user } = await startBattle(
        aFightAgainst({ army: [stack('PIKEMAN'), stack('PIKEMAN')] }),
        { appConfig: { moraleRandom: UNDER_ONE_IN_24 } }
      )

      await moveActiveStackTo(user, FIRST_PIKEMEN.row, 2)

      expect(readActiveStack()).toEqual(SECOND_PIKEMEN)
    })

    test('given a stack with neutral morale against Bone Dragons when the roll is just under 1 in 12 then it freezes', async () => {
      await startBattle(aFightAgainst({ army: twoTowns }), {
        appConfig: { moraleRandom: UNDER_ONE_IN_12 }
      })

      expect(readCombatMessages()).toContain(LOW_MORALE('Centaurs'))
    })

    test('given a stack with neutral morale against two kinds of Bone Dragons when the roll is 1 in 12 then it does not freeze', async () => {
      await startBattle(
        aFightAgainst({
          army: twoTowns,
          enemyArmy: [stack('DREAD', 1), stack('GHOST_DREAD', 1)]
        }),
        { appConfig: { moraleRandom: ONE_IN_12 } }
      )

      expect(readActiveStack().stack).toBe('Centaurs 10')
    })

    // The Archangel kills the Dread; Angels lift the three towns' -1 to 0, and the Dread's -1
    // stays for the Centaurs that act next.
    test('given the Bone Dragons have died when the stack with neutral morale acts with a roll just under 1 in 12 then it still freezes', async () => {
      const scenario = aFightAgainst({
        army: [stack('ARCHANGEL', 1), ...threeTowns],
        enemyArmy: [stack('DREAD', 1), stack('ARCHER', 50)]
      })
      const { user } = await startBattle(scenario, {
        appConfig: { moraleRandom: UNDER_ONE_IN_12 }
      })

      await attackBattleHexFrom(user, 3, 15, 'left')

      expect(readCombatMessages()).toContain(LOW_MORALE('Centaurs'))
    })

    test('given an undead stack against Bone Dragons when its turn comes then it acts', async () => {
      await startBattle(aFightAgainst({ army: [stack('SKELETON')] }), {
        appConfig: { moraleRandom: ALWAYS }
      })

      expect(readActiveStack().stack).toBe('Skeletons 10')
    })

    test("given the hero's own Bone Dragons when they act with +1 morale and a roll just under 1 in 24 then they act again", async () => {
      const scenario = aFight({
        army: [stack('FLYING_DREAD', 1)],
        skills: [basic('LEADERSHIP')]
      }).withDefinitions(withDreads)
      const { user } = await startBattle(scenario, {
        appConfig: { moraleRandom: UNDER_ONE_IN_24 }
      })

      await attackSkeletonsFromTheLeft(user)

      expect(readCombatMessages().at(-1)).toBe(HIGH_MORALE('Flying Dread'))
    })

    test('given a stack with neutral morale against Bone Dragons when the page reloads then it still freezes on a roll just under 1 in 12', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aFightAgainst({ army: twoTowns })
      const first = await startBattle(scenario, {
        eventLog,
        appConfig: { moraleRandom: () => 0.99 }
      })
      await clickBattleButton(first.user, 'Defend')
      const { user } = await reloadBattle(scenario, {
        eventLog,
        appConfig: { moraleRandom: UNDER_ONE_IN_12 }
      })

      await clickBattleButton(user, 'Defend')

      expect(readCombatMessages()).toContain(LOW_MORALE('Centaurs'))
    })
  })

  describe('indicators', () => {
    test('given a stack gets good morale then the good morale picture shows over it', async () => {
      const { user } = await startBattle(twoPikemen(), { appConfig: { moraleRandom: ALWAYS } })

      await moveActiveStackTo(user, FIRST_PIKEMEN.row, 2)

      expect(readBattleEffects()).toEqual([
        { effect: 'Good morale', row: FIRST_PIKEMEN.row, column: 2 }
      ])
    })

    // With three stacks the Centaurs, second in the army, start on row 6, column 1.
    test('given a stack freezes then the bad morale picture shows over it', async () => {
      await startBattle(aFight({ army: threeTowns }), {
        appConfig: { moraleRandom: rollsInTurn(0, 0.99) }
      })

      expect(readBattleEffects()).toEqual([{ effect: 'Bad morale', row: 6, column: 1 }])
    })

    test('given a stack strikes lucky then the good luck picture shows over it', async () => {
      const { user } = await startBattle(anArchangel({ skills: [basic('LUCK')] }), {
        appConfig: { luckRandom: ALWAYS }
      })

      await attackSkeletonsFromTheLeft(user)

      // The Skeletons then attack the Archangel, which strikes back lucky too.
      expect(readBattleEffects()).toContainEqual({ effect: 'Good luck', row: 6, column: 14 })
    })

    test('given a picture shows when a second passes then it is gone', async () => {
      const { user } = await startBattle(twoPikemen(), { appConfig: { moraleRandom: ALWAYS } })
      await moveActiveStackTo(user, FIRST_PIKEMEN.row, 2)

      await waitMs(1000)

      expect(readBattleEffects()).toEqual([])
    })

    test('given a stack got good morale when the page reloads then no picture shows', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = twoPikemen()
      const first = await startBattle(scenario, { eventLog, appConfig: { moraleRandom: ALWAYS } })
      await moveActiveStackTo(first.user, FIRST_PIKEMEN.row, 2)

      await reloadBattle(scenario, { eventLog })

      expect(readBattleEffects()).toEqual([])
    })
  })

  describe('reload', () => {
    test('given a stack is acting again on good morale when the page reloads then it is still the active stack', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = twoPikemen()
      const first = await startBattle(scenario, { eventLog, appConfig: { moraleRandom: ALWAYS } })
      await moveActiveStackTo(first.user, FIRST_PIKEMEN.row, 2)

      await reloadBattle(scenario, { eventLog })

      expect(readActiveStack()).toEqual(stackAt('Pikemen 10', FIRST_PIKEMEN.row, 2))
      expect(readCombatMessages()).toEqual([HIGH_MORALE('Pikemen')])
    })

    test('given a stack froze when the page reloads then its turn stays skipped', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aFight({ army: threeTowns })
      await startBattle(scenario, { eventLog, appConfig: { moraleRandom: rollsInTurn(0, 0.99) } })

      await reloadBattle(scenario, { eventLog })

      expect(readActiveStack().stack).toBe('Imps 10')
      expect(readCombatMessages()).toEqual([LOW_MORALE('Centaurs')])
    })
  })
})
