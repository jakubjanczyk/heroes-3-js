// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  attackMonsterAt,
  expectMonsterPresent,
  getHeroEntity,
  hoverTile
} from './adventure-map.utils.js'
import { expectStatusBarText } from './adventure-panels.utils.js'
import { createMemoryEventLog, readGameData, waitMs } from './app.utils.js'
import {
  attackBattleHexFrom,
  clickBattleButton,
  clickBattleHex,
  moveActiveStackTo,
  queryBattleScreen,
  readActiveStack,
  readBattleStacks,
  readCombatMessages,
  recordStackHexes,
  reloadBattle,
  startBattle,
  waitForBattleToEnd
} from './battle.utils.js'
import { aCreatureDefinition, aHero, aMonster, aScenario } from './builders.js'

const monsters = readGameData('monsters.json')

const STATUE = aCreatureDefinition()
  .withName('Statue')
  .withNamePlural('Statues')
  .withAttack(0)
  .withDefense(10)
  .withHealth(1000)
  .withSpeed(0)
  .withDamage({ min: 1, max: 1 })
  .withAiValue(1)
  .build()

const stack = (creature, count) => ({ creature, count })

const stackAt = (name, row, column) => ({ stack: name, row, column })

// Every damage roll lands on the lowest damage.
// The monster stays one stack unless a test says otherwise. It stands on map tile (1, 0).
const aFight = ({ army, monsterType = 'SWORDSMAN', monsterCount = 10, monsterStacks = 1 }) =>
  aScenario()
    .withSize(3, 2)
    .withEntities(
      aHero().withArmy(army),
      aMonster().withType(monsterType).withCount(monsterCount).withStacks(monsterStacks).at(1, 1)
    )
    .withDefinitions({ monsters: { ...monsters, STATUE } })

// Swordsmen (speed 5) start on row 6, column 15; the Angel (speed 12) goes first and stops 5
// hexes from them.
const anAngelAgainstSwordsmen = () => aFight({ army: [stack('ANGEL', 1)] })

async function flyAngelWithinSwordsmenReach(user) {
  await moveActiveStackTo(user, 6, 9)
}

// One Angel hits 51 Swordsmen for 70 (2 die), and the 49 left strike back for 220: it dies.
const anAngelLosingToSwordsmen = () => aFight({ army: [stack('ANGEL', 1)], monsterCount: 51 })

async function loseTheAngelToSwordsmen(user) {
  await moveActiveStackTo(user, 6, 5)
  // The Swordsmen walked to row 6, column 10.
  await attackBattleHexFrom(user, 6, 10, 'left')
  await waitForBattleToEnd()
}

// 30 Swordsmen (speed 5) can reach both: the Angel loses far more than the Silver Pegasus would,
// even with the Angel striking back.
const anAngelAndAPegasusAgainstSwordsmen = () =>
  aFight({ army: [stack('ANGEL', 1), stack('SILVER_PEGASUS', 1)], monsterCount: 30 })

const ANGEL_IN_REACH = { row: 1, column: 12 }

async function movePegasusNextToTheSwordsmen(user) {
  await moveActiveStackTo(user, 7, 12)
}

describe('battle combat AI behavior', () => {
  describe("the monster's turn", () => {
    test('given a hero stack within the monster reach when its turn comes then it moves next to the stack and attacks it', async () => {
      const { user } = await startBattle(anAngelAgainstSwordsmen())

      await flyAngelWithinSwordsmenReach(user)

      expect(readBattleStacks()).toContainEqual(stackAt('Swordsmen 8', 6, 10))
    })

    test('given the monster attacks then the hero stack takes damage and strikes back', async () => {
      const { user } = await startBattle(anAngelAgainstSwordsmen())

      await flyAngelWithinSwordsmenReach(user)

      // 10 Swordsmen deal 60, -25% for 10 Attack against 20 Defense; the Angel deals 50, +40%.
      expect(readCombatMessages()).toEqual([
        'The Swordsmen do 45 damage.',
        'The Angel does 70 damage. 2 Swordsmen perish.'
      ])
    })

    test('given no hero stack is within reach then the monster moves as far as it can toward the nearest one', async () => {
      const { user } = await startBattle(
        aFight({ army: [stack('ANGEL', 1)], monsterType: 'PIKEMAN' })
      )

      await moveActiveStackTo(user, 6, 2)

      expect(readBattleStacks()).toContainEqual(stackAt('Pikemen 10', 6, 11))
    })

    test('given two hero stacks then the monster goes for the one it reaches in fewer steps', async () => {
      const { user } = await startBattle(
        aFight({ army: [stack('SKELETON', 10), stack('ANGEL', 1)] })
      )

      await moveActiveStackTo(user, 9, 10)
      await clickBattleButton(user, 'Defend')

      expect(readBattleStacks()).toEqual(
        expect.arrayContaining([stackAt('Swordsmen 8', 9, 11), stackAt('Skeletons 10', 3, 1)])
      )
    })

    test('given two hero stacks equally near then the monster goes for the one in the earlier army slot', async () => {
      const { user } = await startBattle(
        aFight({ army: [stack('ANGEL', 1), stack('ANGEL', 1)], monsterType: 'PIKEMAN' })
      )
      await moveActiveStackTo(user, 4, 12)

      await moveActiveStackTo(user, 8, 12)

      // The Angel strikes back and kills 8 of the 10.
      expect(readBattleStacks()).toContainEqual(stackAt('Pikemen 2', 4, 13))
    })

    test('given a flying monster then it flies straight toward the hero stack instead of walking hex by hex', async () => {
      // The Angel is faster: it waits as the battle opens, then flies in one go.
      const { user } = await startBattle(
        aFight({ army: [stack('SKELETON', 100)], monsterType: 'ANGEL', monsterCount: 1 })
      )
      const stopRecording = recordStackHexes('Angel')

      await moveActiveStackTo(user, 2, 1)

      expect(stopRecording()).toEqual([
        { row: 6, column: 15 },
        { row: 1, column: 6 }
      ])
    })

    test('given the monster is fastest with no hero stack in reach when the battle opens then it waits for the hero stacks to come', async () => {
      await startBattle(aFight({ army: [stack('SKELETON', 10)] }))

      expect(readBattleStacks()).toContainEqual(stackAt('Swordsmen 10', 6, 15))
      expect(readActiveStack()).toEqual(stackAt('Skeletons 10', 6, 1))
    })

    test('given the monster has several stacks then each one takes its turn', async () => {
      const { user } = await startBattle(
        aFight({
          army: [stack('ANGEL', 1)],
          monsterType: 'PIKEMAN',
          monsterCount: 20,
          monsterStacks: 2
        })
      )

      await moveActiveStackTo(user, 6, 2)

      // Both stacks wait, then step toward the Angel only as far as it can't reach them.
      expect(readBattleStacks()).toEqual(
        expect.arrayContaining([stackAt('Pikemen 10', 3, 14), stackAt('Pikemen 10', 9, 14)])
      )
    })

    // The Swordsman (speed 5) walks to column 6, 9 hexes from the Archers: 10 Archers do 20, -15%
    // for 6 Attack against 12 Defense.
    test('given the monster is a shooter with shots and no hero stack next to it then it shoots the hero stack instead of moving', async () => {
      const { user } = await startBattle(
        aFight({ army: [stack('SWORDSMAN', 1)], monsterType: 'ARCHER' })
      )

      await moveActiveStackTo(user, 6, 6)

      expect(readBattleStacks()).toContainEqual(stackAt('Archers 10', 6, 15))
      expect(readCombatMessages()[0]).toBe('The Archers do 17 damage.')
    })

    // The Zealots (speed 7) go before the Swordsman (speed 5), so they shoot as the battle opens.
    test('given a monster shooter faster than every hero stack when the battle opens then it shoots once and the hero stack takes its turn', async () => {
      await startBattle(aFight({ army: [stack('SWORDSMAN', 20)], monsterType: 'ZEALOT' }))
      await waitMs(1000)

      expect(readCombatMessages()).toHaveLength(1)
      expect(readActiveStack().stack).toMatch(/^Swordsmen /)
    })

    // The Angel flies 12 hexes: the Archers shoot it on its way, then it lands next to them.
    // 10 Archers do 20, -35% for 6 Attack against 20 Defense: 13, halved in melee: 6.
    test('given an enemy stands next to a monster shooter then it attacks it in melee', async () => {
      const { user } = await startBattle(
        aFight({ army: [stack('ANGEL', 1)], monsterType: 'ARCHER' })
      )
      await moveActiveStackTo(user, 6, 8)

      await moveActiveStackTo(user, 6, 14)

      expect(readCombatMessages()[1]).toBe('The Archers do 6 damage.')
    })

    test('given the monster is moving then clicking the battlefield does nothing', async () => {
      const { user } = await startBattle(
        aFight({ army: [stack('ANGEL', 1)], monsterType: 'PIKEMAN' }),
        { appConfig: { battleStepDelayMs: 30 } }
      )
      await clickBattleHex(user, 6, 2)
      await waitMs(60)

      await clickBattleHex(user, 6, 5)
      await waitMs(200)

      expect(readActiveStack()).toEqual(stackAt('Angel 1', 6, 2))
      expect(readBattleStacks()).toContainEqual(stackAt('Pikemen 10', 6, 11))
    })
  })

  describe('choosing a target', () => {
    test('given two hero stacks in reach then the monster attacks the one whose losses are worth more, not the nearer one', async () => {
      const { user } = await startBattle(anAngelAndAPegasusAgainstSwordsmen())
      await moveActiveStackTo(user, ANGEL_IN_REACH.row, ANGEL_IN_REACH.column)

      await movePegasusNextToTheSwordsmen(user)

      expect(readBattleStacks()).toContainEqual(stackAt('Swordsmen 28', 2, 13))
    })

    test('given the stack worth more is out of reach this turn then the monster attacks the one it can reach', async () => {
      const { user } = await startBattle(anAngelAndAPegasusAgainstSwordsmen())
      await moveActiveStackTo(user, 3, 3)

      await movePegasusNextToTheSwordsmen(user)

      expect(readBattleStacks()).toContainEqual(stackAt('Swordsmen 30', 7, 13))
    })

    test('given attacking one hero stack would cost the monster more to its retaliation then it attacks the other one', async () => {
      const { user } = await startBattle(
        aFight({
          army: [stack('ANGEL', 1), stack('OBSIDIAN_GARGOYLE', 1)],
          monsterType: 'HALBERDIER',
          monsterCount: 5
        })
      )
      await moveActiveStackTo(user, 6, 12)

      await moveActiveStackTo(user, 8, 10)

      expect(readBattleStacks()).toContainEqual(stackAt('Halberdiers 5', 8, 11))
    })

    test('given one hero stack has already retaliated this round then the monster attacks it rather than one that would strike back', async () => {
      const { user } = await startBattle(
        aFight({
          army: [stack('ANGEL', 1), stack('ANGEL', 1)],
          monsterType: 'PIKEMAN',
          monsterCount: 120,
          monsterStacks: 2
        })
      )
      await moveActiveStackTo(user, 6, 12)

      await moveActiveStackTo(user, 9, 12)

      expect(readBattleStacks()).toEqual(
        expect.arrayContaining([stackAt('Pikemen 52', 6, 13), stackAt('Pikemen 60', 7, 12)])
      )
    })

    test('given two hero stacks worth the same in reach then the monster attacks the nearer one', async () => {
      const { user } = await startBattle(
        aFight({ army: [stack('ANGEL', 1), stack('ANGEL', 1)], monsterType: 'PIKEMAN' })
      )
      await moveActiveStackTo(user, 2, 13)

      await moveActiveStackTo(user, 6, 12)

      expect(readBattleStacks()).toContainEqual(stackAt('Pikemen 2', 6, 13))
    })

    test('given a monster shooter and two hero stacks then it shoots the one whose losses are worth more, not the nearest', async () => {
      const { user } = await startBattle(
        aFight({ army: [stack('ANGEL', 1), stack('IMP', 1)], monsterType: 'ARCHER' })
      )
      await moveActiveStackTo(user, 3, 2)

      await moveActiveStackTo(user, 9, 6)

      expect(readBattleStacks()).toContainEqual(stackAt('Imp 1', 9, 6))
      expect(readCombatMessages()[0]).toBe('The Archers do 6 damage.')
    })
  })

  describe('waiting and defending', () => {
    // The Angel flies within the Swordsmen's reach: attacking it costs them more to its
    // retaliation than they would take from it.
    const anAngelAndSkeletonsAgainstSwordsmen = () =>
      aFight({ army: [stack('ANGEL', 1), stack('SKELETON', 10)] })

    test('given the only attack in reach would cost the monster more than it deals then it waits and the next hero stack acts', async () => {
      const { user } = await startBattle(anAngelAndSkeletonsAgainstSwordsmen())

      await flyAngelWithinSwordsmenReach(user)

      expect(readBattleStacks()).toContainEqual(stackAt('Swordsmen 10', 6, 15))
      expect(readActiveStack()).toEqual(stackAt('Skeletons 10', 9, 1))
    })

    test('given the monster waited when its turn comes again then it attacks all the same', async () => {
      const { user } = await startBattle(anAngelAndSkeletonsAgainstSwordsmen())
      await flyAngelWithinSwordsmenReach(user)

      await clickBattleButton(user, 'Defend')

      expect(readBattleStacks()).toContainEqual(stackAt('Swordsmen 8', 6, 10))
    })

    // The Swordsmen (speed 5) stand on column 6: they can attack up to column 12 next turn.
    test('given the monster waited with no hero stack in reach then it walks only as far as the hero stacks cannot attack it next turn', async () => {
      const { user } = await startBattle(
        aFight({ army: [stack('SWORDSMAN', 10)], monsterType: 'PIKEMAN' })
      )

      await moveActiveStackTo(user, 6, 6)

      expect(readBattleStacks()).toContainEqual(stackAt('Pikemen 10', 6, 13))
    })

    // The Angel does 50: +50% for 20 Attack against the Statues' 10 Defense, +40% against 12.
    test('given the monster waited and can neither move nor attack then it defends', async () => {
      const { user } = await startBattle(
        aFight({ army: [stack('ANGEL', 1)], monsterType: 'STATUE', monsterCount: 1 })
      )
      await moveActiveStackTo(user, 6, 13)

      await attackBattleHexFrom(user, 6, 15, 'left')

      expect(readCombatMessages()[0]).toBe('The Angel does 70 damage.')
    })

    test('given the monster waited when the page reloads then it is still waiting and attacks once the hero stacks have acted', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = anAngelAndSkeletonsAgainstSwordsmen()
      const { user } = await startBattle(scenario, { eventLog })
      await flyAngelWithinSwordsmenReach(user)

      const reloaded = await reloadBattle(scenario, { eventLog })
      await clickBattleButton(reloaded.user, 'Defend')

      expect(readBattleStacks()).toContainEqual(stackAt('Swordsmen 8', 6, 10))
    })
  })

  describe('positioning', () => {
    const aCreature = (name, plural) =>
      aCreatureDefinition()
        .withName(name)
        .withNamePlural(plural)
        .withAttack(10)
        .withDefense(10)
        .withHealth(100)
        .withDamage({ min: 1, max: 1 })
        .withAiValue(100)

    const RUNNER = aCreature('Runner', 'Runners')
      .withSpeed(20)
      .withDamage({ min: 10, max: 10 })
      .build()
    const GUARD = aCreature('Guard', 'Guards').withSpeed(21).withAbilities(['flying']).build()
    const aBowman = (abilities) =>
      aCreature('Bowman', 'Bowmen')
        .withSpeed(1)
        .withHealth(100000)
        .withDamage({ min: 50, max: 50 })
        .withAiValue(1000)
        .withShots(12)
        .withAbilities(abilities)
        .build()
    const BOWMAN = aBowman(['ranged', 'unlimitedRetaliations'])
    const BOWMAN_WITHOUT_MELEE_PENALTY = aBowman([
      'ranged',
      'unlimitedRetaliations',
      'noMeleePenalty'
    ])

    const SLOWPOKE = aCreature('Slowpoke', 'Slowpokes')
      .withSpeed(3)
      .withDamage({ min: 10, max: 10 })
      .build()
    const aFlyer = (name, plural) => aCreature(name, plural).withSpeed(15).withAbilities(['flying'])
    const CHEAP = aFlyer('Pauper', 'Paupers').withAiValue(10).build()
    const RICH = aFlyer('Noble', 'Nobles').withAiValue(1000).build()
    const FAST = aFlyer('Swift', 'Swifts').build()
    const SLOW = aCreature('Snail', 'Snails').withSpeed(2).build()
    const LURE = aCreature('Lure', 'Lures')
      .withSpeed(1)
      .withDamage({ min: 1000, max: 1000 })
      .withAiValue(10)
      .withUpgradesTo('PRIZE')
      .build()
    const PRIZE = aCreature('Prize', 'Prizes')
      .withSpeed(1)
      .withDamage({ min: 1000, max: 1000 })
      .withAiValue(1000)
      .build()
    const SCOUT = aCreature('Scout', 'Scouts').withSpeed(10).withAbilities(['flying']).build()
    const SENTRY = aCreature('Sentry', 'Sentries').withSpeed(4).build()

    const definitions = {
      RUNNER,
      GUARD,
      BOWMAN,
      BOWMAN_WITHOUT_MELEE_PENALTY,
      SLOWPOKE,
      CHEAP,
      RICH,
      FAST,
      SLOW,
      LURE,
      PRIZE,
      SCOUT,
      SENTRY
    }

    const aPositioningFight = ({
      army,
      monsterType,
      monsterCount = 10,
      monsterStacks = 1,
      monsterTile = { x: 1, y: 1 }
    }) =>
      aScenario()
        .withSize(3, 2)
        .withEntities(
          aHero().withArmy(army),
          aMonster()
            .withType(monsterType)
            .withCount(monsterCount)
            .withStacks(monsterStacks)
            .at(monsterTile.x, monsterTile.y)
        )
        .withDefinitions({ monsters: { ...monsters, ...definitions } })

    test('given two hero stacks in reach worth the same then the monster attacks the one beside the hero shooter', async () => {
      const { user } = await startBattle(
        aPositioningFight({
          army: [stack('GUARD', 10), stack('GUARD', 10), stack('BOWMAN', 1)],
          monsterType: 'RUNNER'
        })
      )
      await moveActiveStackTo(user, 9, 2)

      await moveActiveStackTo(user, 6, 8)

      expect(readBattleStacks()).toEqual(
        expect.arrayContaining([stackAt('Guards 9', 9, 2), stackAt('Guards 10', 6, 8)])
      )
    })

    test('given the only attack in reach would cost the monster more than it deals but blocks the hero shooter then it attacks instead of waiting', async () => {
      await startBattle(aPositioningFight({ army: [stack('BOWMAN', 1)], monsterType: 'RUNNER' }))

      expect(readCombatMessages()[0]).toBe('The Runners do 100 damage.')
    })

    test('given the hero shooter is already next to another monster stack then attacking beside it is worth no more', async () => {
      await startBattle(
        aPositioningFight({
          army: [stack('BOWMAN', 1)],
          monsterType: 'RUNNER',
          monsterCount: 20,
          monsterStacks: 2
        })
      )

      expect(readCombatMessages()).toEqual([
        'The Runners do 100 damage.',
        'The Bowman does 25 damage.'
      ])
      expect(readActiveStack()).toEqual(stackAt('Bowman 1', 6, 1))
    })

    test('given the hero shooter has no melee penalty then attacking beside it is worth no more', async () => {
      await startBattle(
        aPositioningFight({
          army: [stack('BOWMAN_WITHOUT_MELEE_PENALTY', 1)],
          monsterType: 'RUNNER'
        })
      )

      expect(readBattleStacks()).toContainEqual(stackAt('Runners 10', 6, 15))
      expect(readActiveStack()).toEqual(stackAt('Bowman 1', 6, 1))
    })

    test('given no hero stack in reach then the monster walks toward the one worth more, not the nearest', async () => {
      const { user } = await startBattle(
        aPositioningFight({
          army: [stack('CHEAP', 10), stack('RICH', 10)],
          monsterType: 'SLOWPOKE'
        })
      )
      await moveActiveStackTo(user, 1, 14)

      await moveActiveStackTo(user, 11, 11)

      expect(readBattleStacks()).toContainEqual(stackAt('Slowpokes 10', 9, 13))
    })

    test('given another monster stack is nearer a hero stack then the monster walks toward the other hero stack', async () => {
      const { user } = await startBattle(
        aPositioningFight({
          army: [stack('FAST', 10), stack('FAST', 10)],
          monsterType: 'SLOWPOKE',
          monsterCount: 20,
          monsterStacks: 2
        })
      )
      await moveActiveStackTo(user, 4, 10)

      await moveActiveStackTo(user, 9, 7)

      expect(readBattleStacks()).toContainEqual(stackAt('Slowpokes 10', 9, 12))
    })

    test('given a hero stack faster than the monster then the monster walks toward a slower one worth the same', async () => {
      const { user } = await startBattle(
        aPositioningFight({
          army: [stack('FAST', 10), stack('SLOW', 10)],
          monsterType: 'SLOWPOKE'
        })
      )
      await moveActiveStackTo(user, 1, 14)

      await moveActiveStackTo(user, 9, 2)

      expect(readBattleStacks()).toContainEqual(stackAt('Slowpokes 10', 6, 12))
    })

    test('given auto combat with no monster stack in reach then the hero stack walks toward the one worth more', async () => {
      const { user } = await startBattle(
        aPositioningFight({
          army: [stack('SCOUT', 10), stack('SENTRY', 10), stack('SENTRY', 10), stack('SENTRY', 10)],
          monsterType: 'LURE',
          monsterCount: 70,
          monsterStacks: 7,
          monsterTile: { x: 1, y: 0 }
        }),
        { appConfig: { battleStepDelayMs: 30 } }
      )
      const stopRecording = recordStackHexes('Scouts')

      await clickBattleButton(user, 'Auto combat')
      await waitMs(1000)

      expect(stopRecording()[1]).toEqual({ row: 2, column: 11 })
    })
  })

  describe('defeat', () => {
    // The Swordsmen open the battle by walking to row 6, column 10; one Skeleton walks 4 hexes
    // toward them and they kill it.
    async function loseTheSkeletonToSwordsmen() {
      const app = await startBattle(aFight({ army: [stack('SKELETON', 1)] }))
      await moveActiveStackTo(app.user, 6, 5)
      await waitForBattleToEnd()
      return app
    }

    test('given the monster kills the last hero stack then the battle ends and the adventure map is back', async () => {
      await loseTheSkeletonToSwordsmen()

      expect(queryBattleScreen()).toBeNull()
      expectMonsterPresent('monster-1')
    })

    test('given the hero lost the battle then the hero is gone from the map', async () => {
      await loseTheSkeletonToSwordsmen()

      expect(getHeroEntity()).toBeNull()
    })

    test('given the hero lost the battle when the player clicks the monster then no battle starts', async () => {
      await loseTheSkeletonToSwordsmen()

      await attackMonsterAt(1, 0)

      expect(queryBattleScreen()).toBeNull()
    })

    test('given the hero lost the battle then the monster stays with the creatures it has left', async () => {
      const { user } = await startBattle(anAngelLosingToSwordsmen())
      await loseTheAngelToSwordsmen(user)

      await hoverTile(user, 1, 1)

      // 51 Swordsmen were a Horde; the 49 left are Lots.
      expectStatusBarText('Lots of Swordsmen')
    })
  })

  describe('reload', () => {
    test('given the monster has attacked when the page reloads then the stacks are as it left them', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = anAngelAgainstSwordsmen()
      const { user } = await startBattle(scenario, { eventLog })
      await flyAngelWithinSwordsmenReach(user)

      await reloadBattle(scenario, { eventLog: eventLog })

      expect(readBattleStacks()).toEqual([stackAt('Angel 1', 6, 9), stackAt('Swordsmen 8', 6, 10)])
    })

    test('given the monster is moving when the page reloads then it stands where it was going and the next stack is active', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aFight({ army: [stack('ANGEL', 1)], monsterType: 'PIKEMAN' })
      const { user } = await startBattle(scenario, {
        eventLog,
        appConfig: { battleStepDelayMs: 30 }
      })
      await clickBattleHex(user, 6, 2)
      await waitMs(60)

      await reloadBattle(scenario, { eventLog: eventLog })

      expect(readBattleStacks()).toContainEqual(stackAt('Pikemen 10', 6, 11))
      expect(readActiveStack()).toEqual(stackAt('Angel 1', 6, 2))
    })

    test('given the hero lost a battle when the page reloads then the hero is still gone and the monster keeps its losses', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = anAngelLosingToSwordsmen()
      const { user } = await startBattle(scenario, { eventLog })
      await loseTheAngelToSwordsmen(user)

      const reloaded = await reloadBattle(scenario, { eventLog: eventLog })
      await hoverTile(reloaded.user, 1, 1)

      expect(getHeroEntity()).toBeNull()
      expectStatusBarText('Lots of Swordsmen')
    })
  })
})
