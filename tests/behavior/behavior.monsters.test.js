// @vitest-environment jsdom
import { within } from '@testing-library/dom'
import { describe, expect, test } from 'vitest'
import {
  attackMonsterAt,
  clickTile,
  confirmTileClickByDispatch,
  dispatchTileClick,
  expectHeroAt,
  expectMinePresent,
  expectMonsterAt,
  expectMonsterDefeating,
  expectMonsterNotPresent,
  expectMonsterPresent,
  expectNoPreview,
  expectPreviewTargetAt,
  expectResourcePresent,
  hoverTile
} from './adventure-map.utils.js'
import {
  answerQuestion,
  closeInteractionModal,
  closeLevelUpPopup,
  endTurns,
  expectMovementPoints,
  expectResourceTotal,
  expectStatusBarText,
  getTreasureChestDialog,
  queryLevelUpPopup,
  queryQuestion,
  readInfoBoxArmy,
  readMessage,
  readTownList
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import {
  closeBattleResults,
  getBattleScreen,
  moveActiveStackTo,
  queryBattleScreen,
  readBattleStacks,
  retreat,
  startBattle,
  winBattle
} from './battle.utils.js'
import {
  ARMY_THAT_WINS,
  aCreatureDefinition,
  aHero,
  aMine,
  aMonster,
  aResource,
  aScenario,
  aTown,
  aTreasureChest
} from './builders.js'
import { SWAMP } from './terrain-codes.js'

const monsters = readGameData('monsters.json')

const aWinningHero = () => aHero().withArmy(ARMY_THAT_WINS)

async function moveHeroTo(x, y) {
  confirmTileClickByDispatch(x, y)
  await waitMs()
}

describe('monster interaction behavior', () => {
  test('given scenario contains a monster when app boots then monster is rendered', async () => {
    await setupMovementBehaviorApp({
      loadGameOptions: aScenario().withSize(3).withEntities(aHero(), aMonster()).build()
    })

    expectMonsterAt(1, 0, 'monster-1')
  })

  test('given monster blocks the direct path when player clicks tile behind it then no path preview is shown', async () => {
    await setupMovementBehaviorApp({
      loadGameOptions: aScenario().withSize(3).withEntities(aHero(), aMonster()).build()
    })

    dispatchTileClick(2, 0)

    expectNoPreview()
    expectHeroAt(0, 0)
  })

  test('given player confirms monster attack when movement finishes then the battle opens and the monster fades out once it is won', async () => {
    const { user } = await setupMovementBehaviorApp({
      loadGameOptions: aScenario()
        .withSize(4)
        .withEntities(aWinningHero(), aMonster())
        .withDefinitions({ monsters })
        .build(),
      appConfig: { fadeOutMsByKind: { MONSTER: 20 } }
    })

    confirmTileClickByDispatch(1, 0)
    await waitMs()

    expectHeroAt(0, 0)
    expectMovementPoints(1900, 2000)
    expectMonsterPresent('monster-1')
    expect(getBattleScreen()).toBeTruthy()

    await winBattle(user)

    expect(queryBattleScreen()).toBeNull()
    expectMonsterDefeating('monster-1')

    await waitMs(25)

    expectMonsterNotPresent('monster-1')

    await clickTile(user, 2, 0)

    expectPreviewTargetAt(2, 0)
  })

  test('given monster is not adjacent when player confirms attack then hero stops on tile before monster and pays only the steps up to it', async () => {
    const { user } = await setupMovementBehaviorApp({
      loadGameOptions: aScenario()
        .withSize(4)
        .withEntities(aWinningHero(), aMonster().at(2, 0))
        .withDefinitions({ monsters })
        .build(),
      appConfig: { fadeOutMsByKind: { MONSTER: 20 } }
    })

    confirmTileClickByDispatch(2, 0)
    await flushMicrotasks()

    expectHeroAt(1, 0)
    expectMovementPoints(1900, 2000)
    expectMonsterPresent('monster-1')

    await winBattle(user)
    await waitMs(50)

    expectMonsterNotPresent('monster-1')
  })

  test('given final step before monster resolves when movement is still animating then the battle waits until hero fully reaches the last tile', async () => {
    await setupMovementBehaviorApp({
      loadGameOptions: aScenario().withSize(4).withEntities(aHero(), aMonster().at(2, 0)).build(),
      movementStepDelayMs: 20,
      appConfig: {
        interactionModalTransitionMs: 0,
        fadeOutMsByKind: { MONSTER: 0 }
      }
    })

    confirmTileClickByDispatch(2, 0)
    await waitMs(25)

    expectHeroAt(1, 0)
    expect(queryBattleScreen()).toBeNull()
    expectMonsterPresent('monster-1')

    await waitMs(25)

    expect(getBattleScreen()).toBeTruthy()
  })

  test('given default-speed movement when hero is still visually arriving before a monster then the battle does not open yet', async () => {
    await setupMovementBehaviorApp({
      loadGameOptions: aScenario().withSize(4).withEntities(aHero(), aMonster().at(2, 0)).build(),
      movementStepDelayMs: 220,
      appConfig: {
        interactionModalTransitionMs: 0,
        fadeOutMsByKind: { MONSTER: 0 }
      }
    })

    confirmTileClickByDispatch(2, 0)
    await waitMs(250)

    expect(queryBattleScreen()).toBeNull()
    expectMonsterPresent('monster-1')

    await waitMs(220)

    expect(getBattleScreen()).toBeTruthy()
  })

  test('given remaining points fall short of the step onto a monster when player confirms then the battle starts once the hero enters the tile next to it', async () => {
    await setupMovementBehaviorApp({
      loadGameOptions: aScenario()
        .withSize(10)
        .withTiles(new Array(10).fill(SWAMP))
        .withEntities(aHero(), aMonster().at(9, 0))
        .build()
    })

    // 8 swamp steps cost 1400 of 1500; the step onto the monster would cost 175 more.
    await attackMonsterAt(9, 0)

    expectHeroAt(8, 0)
    expect(getBattleScreen()).toBeTruthy()
  })
})

describe('tiles a monster guards', () => {
  test('given a monster when the hero steps onto a tile next to it then the battle starts with the hero on that tile', async () => {
    await setupMovementBehaviorApp({
      loadGameOptions: aScenario().withSize(5).withEntities(aHero(), aMonster().at(3, 0)).build()
    })

    await moveHeroTo(2, 0)

    expectHeroAt(2, 0)
    expect(getBattleScreen()).toBeTruthy()
  })

  test('given the hero won a battle started next to a monster then it stays on that tile', async () => {
    const { user } = await setupMovementBehaviorApp({
      loadGameOptions: aScenario()
        .withSize(5)
        .withEntities(aWinningHero(), aMonster().at(3, 0))
        .withDefinitions({ monsters })
        .build()
    })
    await moveHeroTo(2, 0)

    await winBattle(user)

    expect(queryBattleScreen()).toBeNull()
    expectHeroAt(2, 0)
  })

  test("given the hero stands next to a monster when it steps onto a tile out of the monster's reach then no battle starts", async () => {
    await setupMovementBehaviorApp({
      loadGameOptions: aScenario()
        .withSize(4)
        .withEntities(aHero().at(1, 0), aMonster().at(2, 0))
        .build()
    })

    await moveHeroTo(0, 0)

    expectHeroAt(0, 0)
    expect(queryBattleScreen()).toBeNull()
  })

  test("given the shortest route passes next to a monster when the player picks a tile beyond it then the hero goes around the monster's tiles", async () => {
    await setupMovementBehaviorApp({
      loadGameOptions: aScenario()
        .withSize(5, 3)
        .withEntities(aHero().at(0, 1), aMonster().at(2, 2))
        .build()
    })

    // The monster guards x 1-3 on rows 1 and 2, so the hero takes row 0.
    await moveHeroTo(4, 1)

    expectHeroAt(4, 1)
    expect(queryBattleScreen()).toBeNull()
  })

  test('given the only way to a tile passes next to a monster when the player clicks it then no route is shown', async () => {
    await setupMovementBehaviorApp({
      loadGameOptions: aScenario().withSize(6, 2).withEntities(aHero(), aMonster().at(3, 1)).build()
    })

    // Both rows pass through the monster's tiles at x 2-4.
    dispatchTileClick(5, 0)

    expectNoPreview()
  })

  describe('a tile two monsters guard', () => {
    const aTileTwoMonstersGuard = (hero = aWinningHero()) =>
      aScenario()
        .withSize(4, 2)
        .withEntities(hero, aMonster().at(3, 0), aMonster().withId('monster-2').at(3, 1))
        .withDefinitions({
          monsters,
          hero: readGameData('hero.json'),
          heroClasses: readGameData('hero-classes.json')
        })

    test('given a tile two monsters guard when the hero won the first battle there then the second battle starts', async () => {
      const { user } = await setupMovementBehaviorApp({
        loadGameOptions: aTileTwoMonstersGuard().build()
      })
      await moveHeroTo(2, 0)

      await winBattle(user)

      expect(getBattleScreen()).toBeTruthy()
      expectMonsterDefeating('monster-1')
      expectMonsterPresent('monster-2')
    })

    test('given the hero goes up a level in the first of two battles when its results close then the level-up popup shows before the second battle', async () => {
      const { user } = await setupMovementBehaviorApp({
        loadGameOptions: aTileTwoMonstersGuard(aWinningHero().withExperience(950)).build()
      })
      await moveHeroTo(2, 0)

      await winBattle(user)

      expect(queryLevelUpPopup()).toBeTruthy()
      expect(queryBattleScreen()).toBeNull()
    })

    test('given the hero goes up two levels in the first of two battles when the player closes the first level-up popup then the second shows before the second battle', async () => {
      // 201 Skeletons of 6 health give 1206 experience, taking 1999 past 3200: levels 3 and 4.
      const { user } = await setupMovementBehaviorApp({
        loadGameOptions: aScenario()
          .withSize(4, 2)
          .withEntities(
            aHero()
              .withArmy([{ creature: 'ANGEL', count: 200 }])
              .withExperience(1999),
            aMonster().withCount(201).at(3, 0),
            aMonster().withId('monster-2').at(3, 1)
          )
          .withDefinitions({
            monsters,
            hero: readGameData('hero.json'),
            heroClasses: readGameData('hero-classes.json')
          })
          .build()
      })
      await moveHeroTo(2, 0)
      await winBattle(user)

      await closeLevelUpPopup(user)

      expect(queryLevelUpPopup()).toBeTruthy()
      expect(queryBattleScreen()).toBeNull()
    })

    test('given the level-up popup between two battles when the player closes it then the second battle starts', async () => {
      const { user } = await setupMovementBehaviorApp({
        loadGameOptions: aTileTwoMonstersGuard(aWinningHero().withExperience(950)).build()
      })
      await moveHeroTo(2, 0)
      await winBattle(user)

      await closeLevelUpPopup(user)

      expect(getBattleScreen()).toBeTruthy()
    })

    test('given the page reloads during the first of two battles when the hero wins it then the second battle starts', async () => {
      const eventLog = createMemoryEventLog()
      await setupMovementBehaviorApp({ loadGameOptions: aTileTwoMonstersGuard().build(), eventLog })
      await moveHeroTo(2, 0)
      const { user } = await setupMovementBehaviorApp({
        loadGameOptions: aTileTwoMonstersGuard().build(),
        eventLog
      })

      await winBattle(user)

      expect(getBattleScreen()).toBeTruthy()
      expectMonsterPresent('monster-2')
    })
  })

  describe("a monster next to a building's entrance", () => {
    test("given a monster guards a mine's entrance when the hero won the battle there then the mine is the player's", async () => {
      const { user } = await setupMovementBehaviorApp({
        loadGameOptions: aScenario()
          .withSize(8, 3)
          .withEntities(aWinningHero().at(2, 2), aMine().at(2, 1), aMonster().at(3, 2))
          .withDefinitions({ monsters, mines: readGameData('mines.json') })
          .build()
      })
      await moveHeroTo(2, 1)

      await winBattle(user)

      expect(
        within(expectMinePresent()).queryByRole('img', { name: 'Red player flag' })
      ).not.toBeNull()
    })

    test("given a monster guards a town's entrance when the hero won the battle there then the town is the player's", async () => {
      const { user } = await setupMovementBehaviorApp({
        loadGameOptions: aScenario()
          .withSize(8, 5)
          .withEntities(
            aWinningHero().at(2, 3),
            aTown().named('Whitemoon').at(3, 2),
            aMonster().at(4, 3)
          )
          .withDefinitions({ monsters })
          .build()
      })
      await moveHeroTo(3, 2)

      await winBattle(user)

      expect(readTownList()).toEqual(['Whitemoon'])
    })
  })

  describe('an object next to a monster', () => {
    const goldDefinitions = { resources: { GOLD_PILE: { name: 'Gold pile', amount: 100 } } }

    // The object at 2 is in the zone of the monster at 3; the hero reaches it from 1, outside it.
    const anObjectNextToAMonster = (object) =>
      aScenario()
        .withSize(5)
        .withEntities(aWinningHero(), object.at(2, 0), aMonster().at(3, 0))
        .withDefinitions({ monsters, ...goldDefinitions })

    test('given a resource next to a monster when the hero goes for it then the battle starts before the resource is taken', async () => {
      await setupMovementBehaviorApp({
        loadGameOptions: anObjectNextToAMonster(aResource()).build()
      })

      await moveHeroTo(2, 0)

      expectHeroAt(1, 0)
      expect(getBattleScreen()).toBeTruthy()
      expectResourcePresent('resource-1')
    })

    test('given the hero won the battle for a resource next to a monster then the resource is collected', async () => {
      const { user } = await setupMovementBehaviorApp({
        loadGameOptions: anObjectNextToAMonster(aResource()).build()
      })
      await moveHeroTo(2, 0)

      await winBattle(user)

      expectResourceTotal('Gold pile', 100)
    })

    test('given the hero won the battle for a chest next to a monster then the chest dialog opens', async () => {
      const { user } = await setupMovementBehaviorApp({
        loadGameOptions: anObjectNextToAMonster(aTreasureChest()).build()
      })
      await moveHeroTo(2, 0)

      await winBattle(user)

      expect(getTreasureChestDialog()).toBeTruthy()
    })
  })

  describe('weekly growth', () => {
    const DAYS_TO_NEXT_WEEK = 7
    const DAYS_IN_WEEK_ONE_AFTER_THE_FIRST = 6

    const aScenarioWithSkeletons = (monster) =>
      aScenario()
        .withSize(3)
        .withEntities(aHero(), monster.withType('SKELETON').at(2, 0))
        .withDefinitions({ monsters })

    async function setupSkeletons(count, { eventLog, grows } = {}) {
      const monster = aMonster().withCount(count)
      if (grows === false) {
        monster.withGrows(false)
      }
      return setupMovementBehaviorApp({
        loadGameOptions: aScenarioWithSkeletons(monster).build(),
        eventLog
      })
    }

    async function battleCountAfterWeeks(count, weeks) {
      await startBattle(aScenarioWithSkeletons(aMonster().withCount(count).withStacks(1)), {
        beforeAttack: ({ user }) => endTurns(user, weeks * DAYS_TO_NEXT_WEEK)
      })
      return readBattleStacks()
        .filter(({ column }) => column === 15)
        .map(({ stack }) => stack)
    }

    test('given 18 skeletons when the first week passes then they are still a pack', async () => {
      const { user } = await setupSkeletons(18)

      await endTurns(user, DAYS_IN_WEEK_ONE_AFTER_THE_FIRST)
      await hoverTile(user, 2, 0)

      expectStatusBarText('Pack of Skeletons')
    })

    test('given 18 skeletons when two weeks pass then they have grown into lots', async () => {
      const { user } = await setupSkeletons(18)

      await endTurns(user, 2 * DAYS_TO_NEXT_WEEK)
      await hoverTile(user, 2, 0)

      expectStatusBarText('Lots of Skeletons')
    })

    test('given 9 skeletons when one week passes then they are still several', async () => {
      const { user } = await setupSkeletons(9)

      await endTurns(user, DAYS_TO_NEXT_WEEK)
      await hoverTile(user, 2, 0)

      expectStatusBarText('Several Skeletons')
    })

    test('given 9 skeletons when two weeks pass then the kept fraction makes them a pack', async () => {
      const { user } = await setupSkeletons(9)

      await endTurns(user, 2 * DAYS_TO_NEXT_WEEK)
      await hoverTile(user, 2, 0)

      expectStatusBarText('Pack of Skeletons')
    })

    test('given 18 skeletons when a week passes then the battle shows 19 of them', async () => {
      expect(await battleCountAfterWeeks(18, 1)).toEqual(['Skeletons 19'])
    })

    test('given 3990 skeletons when a week passes then they stop at 4000', async () => {
      expect(await battleCountAfterWeeks(3990, 1)).toEqual(['Skeletons 4000'])
    })

    test('given 4000 skeletons when a week passes then they stay at 4000', async () => {
      expect(await battleCountAfterWeeks(4000, 1)).toEqual(['Skeletons 4000'])
    })

    test('given skeletons that do not grow when two weeks pass then they are still a pack', async () => {
      const { user } = await setupSkeletons(18, { grows: false })

      await endTurns(user, 2 * DAYS_TO_NEXT_WEEK)
      await hoverTile(user, 2, 0)

      expectStatusBarText('Pack of Skeletons')
    })

    test('given skeletons grew when the page reloads then they are still lots', async () => {
      const eventLog = createMemoryEventLog()
      const { user } = await setupSkeletons(18, { eventLog })
      await endTurns(user, 2 * DAYS_TO_NEXT_WEEK)

      const reloaded = await setupSkeletons(18, { eventLog })
      await hoverTile(reloaded.user, 2, 0)

      expectStatusBarText('Lots of Skeletons')
    })

    test('given a hero retreated leaving 18 of 20 swordsmen when a week passes then they grow from 18 and stay a pack', async () => {
      const { user } = await startBattle(
        aScenario()
          .withSize(3)
          .withEntities(
            aHero().withArmy([{ creature: 'ANGEL', count: 1 }]),
            aMonster().withType('SWORDSMAN').withCount(20).withStacks(1).at(1, 0)
          )
          .withDefinitions({ monsters, hero: readGameData('hero.json') })
      )
      await moveActiveStackTo(user, 6, 9)
      await retreat(user)
      await closeBattleResults(user)

      await endTurns(user, DAYS_TO_NEXT_WEEK)
      await hoverTile(user, 1, 0)

      expectStatusBarText('Pack of Swordsmen')
    })
  })
})

describe('fleeing', () => {
  const WARRIOR = aCreatureDefinition()
    .withName('Warrior')
    .withNamePlural('Warriors')
    .withAiValue(100)
    .withSpeed(10)
    .build()
  const GRUNT = aCreatureDefinition()
    .withName('Grunt')
    .withNamePlural('Grunts')
    .withAiValue(10)
    .withSpeed(1)
    .build()
  const definitions = {
    monsters: { WARRIOR, GRUNT },
    hero: readGameData('hero.json')
  }
  const HIGHEST_MOOD_ROLL = () => 0.99
  const NO_ATTACK_OR_DEFENSE = { attack: 0, defense: 0, power: 1, knowledge: 1 }
  const ATTACK_AND_DEFENSE_10 = { attack: 10, defense: 10, power: 1, knowledge: 1 }
  const FAR_STRONGER = 70
  const SOMEWHAT_STRONGER = 2
  const STRONG_ENOUGH_ONLY_WITH_ATTACK_AND_DEFENSE = 5
  const GRUNTS_SCATTER =
    'The Grunts, awed by the power of your forces, begin to scatter. Do you wish to pursue and engage them?'

  const aHeroWithWarriors = (count, primarySkills = NO_ATTACK_OR_DEFENSE) =>
    aHero()
      .withArmy([{ creature: 'WARRIOR', count }])
      .withPrimarySkills(primarySkills)

  const hostileGrunts = () =>
    aMonster()
      .withType('GRUNT')
      .withCount(10)
      .withStacks(1)
      .withNeverFlees(false)
      .withDisposition('HOSTILE')
      .at(1, 0)

  async function setupGrunts({
    hero = aHeroWithWarriors(FAR_STRONGER),
    monster = hostileGrunts(),
    moodRandom = HIGHEST_MOOD_ROLL,
    eventLog,
    others = []
  } = {}) {
    return setupMovementBehaviorApp({
      loadGameOptions: aScenario()
        .withSize(4)
        .withEntities(hero, monster, ...others)
        .withDefinitions(definitions)
        .build(),
      appConfig: { interactionRandom: moodRandom, fadeOutMsByKind: { MONSTER: 0 } },
      eventLog
    })
  }

  test('given a hero far stronger than a group when it attacks then the group asks whether to pursue them', async () => {
    await setupGrunts()

    await attackMonsterAt(1, 0)

    expect(queryQuestion(GRUNTS_SCATTER)).toBeTruthy()
    expect(queryBattleScreen()).toBeNull()
  })

  test('given the flee question when the player answers Yes then the battle opens', async () => {
    const { user } = await setupGrunts()
    await attackMonsterAt(1, 0)

    await answerQuestion(user, GRUNTS_SCATTER, 'Yes')
    await waitMs()

    expect(getBattleScreen()).toBeTruthy()
  })

  test('given the flee question when the player answers No then the group is gone and the hero stays without a battle', async () => {
    const { user } = await setupGrunts()
    await attackMonsterAt(1, 0)

    await answerQuestion(user, GRUNTS_SCATTER, 'No')
    await waitMs()

    expectMonsterNotPresent()
    expect(queryBattleScreen()).toBeNull()
    expectHeroAt(0, 0)
  })

  test('given the group fled when the page reloads then it is still gone', async () => {
    const eventLog = createMemoryEventLog()
    const { user } = await setupGrunts({ eventLog })
    await attackMonsterAt(1, 0)
    await answerQuestion(user, GRUNTS_SCATTER, 'No')
    await waitMs()

    await setupGrunts({ eventLog })

    expectMonsterNotPresent()
  })

  test('given a hero only somewhat stronger than a group when it attacks then the battle starts without a question', async () => {
    await setupGrunts({ hero: aHeroWithWarriors(SOMEWHAT_STRONGER) })

    await attackMonsterAt(1, 0)

    expect(queryQuestion(GRUNTS_SCATTER)).toBeNull()
    expect(getBattleScreen()).toBeTruthy()
  })

  test('given a group that never flees when a far stronger hero attacks then the battle starts', async () => {
    await setupGrunts({ monster: hostileGrunts().withNeverFlees(true) })

    await attackMonsterAt(1, 0)

    expect(queryQuestion(GRUNTS_SCATTER)).toBeNull()
    expect(getBattleScreen()).toBeTruthy()
  })

  test('given a group with no disposition and the highest mood when a far stronger hero attacks then it flees', async () => {
    await setupGrunts({ monster: hostileGrunts().withDisposition(undefined) })

    await attackMonsterAt(1, 0)

    expect(queryQuestion(GRUNTS_SCATTER)).toBeTruthy()
  })

  test("given an army just short of making a group flee when the hero's Attack and Defense add enough then it flees", async () => {
    await setupGrunts({
      hero: aHeroWithWarriors(STRONG_ENOUGH_ONLY_WITH_ATTACK_AND_DEFENSE, ATTACK_AND_DEFENSE_10)
    })

    await attackMonsterAt(1, 0)

    expect(queryQuestion(GRUNTS_SCATTER)).toBeTruthy()
  })

  test('given the same army without that Attack and Defense when it attacks then the battle starts', async () => {
    await setupGrunts({ hero: aHeroWithWarriors(STRONG_ENOUGH_ONLY_WITH_ATTACK_AND_DEFENSE) })

    await attackMonsterAt(1, 0)

    expect(queryQuestion(GRUNTS_SCATTER)).toBeNull()
    expect(getBattleScreen()).toBeTruthy()
  })

  test('given a far stronger hero when it steps onto a tile the group guards then the group asks whether to pursue them', async () => {
    await setupGrunts({ monster: hostileGrunts().at(3, 0) })

    await moveHeroTo(2, 0)

    expectHeroAt(2, 0)
    expect(queryQuestion(GRUNTS_SCATTER)).toBeTruthy()
  })

  test('given a group rolled a high mood against a first hero when a second hero as strong meets it with a low roll then it still fights', async () => {
    const rolls = [0.99, 0]
    const { user } = await setupGrunts({
      hero: aHeroWithWarriors(STRONG_ENOUGH_ONLY_WITH_ATTACK_AND_DEFENSE),
      others: [
        aHeroWithWarriors(STRONG_ENOUGH_ONLY_WITH_ATTACK_AND_DEFENSE).withId('hero-2').at(2, 0)
      ],
      moodRandom: () => rolls.shift() ?? 0
    })
    await attackMonsterAt(1, 0)
    await retreat(user)
    await closeBattleResults(user)
    await flushMicrotasks()

    await attackMonsterAt(1, 0)

    expect(queryQuestion(GRUNTS_SCATTER)).toBeNull()
    expect(getBattleScreen()).toBeTruthy()
  })
})

describe('joining', () => {
  const WARRIOR = aCreatureDefinition()
    .withName('Warrior')
    .withNamePlural('Warriors')
    .withAiValue(100)
    .withSpeed(10)
    .build()
  const GRUNT_PRICE = 25
  const GRUNT = aCreatureDefinition()
    .withName('Grunt')
    .withNamePlural('Grunts')
    .withAiValue(10)
    .withSpeed(10)
    .withCost({ GOLD_PILE: GRUNT_PRICE })
    .build()
  const definitions = {
    monsters: { WARRIOR, GRUNT },
    hero: readGameData('hero.json'),
    resources: readGameData('resources.json')
  }
  const FRIENDLY_MOOD_1 = () => 0
  const FRIENDLY_MOOD_3 = () => 0.3
  const NO_ATTACK_OR_DEFENSE = { attack: 0, defense: 0, power: 1, knowledge: 1 }
  const FAR_STRONGER = 70
  const AS_STRONG = 1
  const TWICE_AS_STRONG = 2
  const TEN_GRUNTS_PRICE = 250
  const MOVEMENT_POINTS_AT_SPEED_10 = 1960
  const STEP_TOWARDS_THE_GROUP = 100
  const FOLLOWERS = 'Followers'
  const GRUNTS_OFFER = `The Grunts is swayed by your diplomatic tongue, and offers to join your army for the sum of ${TEN_GRUNTS_PRICE} gold. Do you accept?`
  const GRUNTS_SCATTER =
    'The Grunts, awed by the power of your forces, begin to scatter. Do you wish to pursue and engage them?'
  const INSULTED = 'Insulted by your refusal of their offer, the monsters attack!'
  const NOT_ENOUGH_GOLD = "You don't have enough gold"

  const aHeroWith = (army) => aHero().withArmy(army).withPrimarySkills(NO_ATTACK_OR_DEFENSE)
  const warriors = (count) => ({ creature: 'WARRIOR', count })

  const friendlyGrunts = () =>
    aMonster()
      .withType('GRUNT')
      .withCount(10)
      .withStacks(1)
      .withNeverFlees(false)
      .withDisposition('FRIENDLY')
      .at(1, 0)

  async function setupGrunts({
    hero = aHeroWith([warriors(FAR_STRONGER)]),
    moodRandom = FRIENDLY_MOOD_1,
    gold = 0,
    gruntPrice = GRUNT_PRICE,
    eventLog
  } = {}) {
    return setupMovementBehaviorApp({
      loadGameOptions: aScenario()
        .withSize(4)
        .withEntities(hero, friendlyGrunts())
        .withDefinitions({
          ...definitions,
          monsters: { WARRIOR, GRUNT: { ...GRUNT, cost: { GOLD_PILE: gruntPrice } } }
        })
        .withStartingResources({ GOLD_PILE: gold })
        .build(),
      appConfig: { interactionRandom: moodRandom, fadeOutMsByKind: { MONSTER: 0 } },
      eventLog
    })
  }

  test('given a hero leading the same creature when a friendly group is met and the player accepts then it joins that stack and leaves the map', async () => {
    const { user } = await setupGrunts({
      hero: aHeroWith([warriors(FAR_STRONGER), { creature: 'GRUNT', count: 5 }])
    })
    await attackMonsterAt(1, 0)

    await answerQuestion(user, FOLLOWERS, 'Yes')
    await waitMs()

    expect(readInfoBoxArmy()[1]).toBe('Grunts 15')
    expectMonsterNotPresent()
    expect(queryBattleScreen()).toBeNull()
  })

  test('given the free offer when it is shown then it says the group wishes to join', async () => {
    await setupGrunts()

    await attackMonsterAt(1, 0)

    expect(
      within(queryQuestion(FOLLOWERS)).getByText(
        /^A group of Grunts with a desire for greater glory wish to join you\. +Do you accept\?$/
      )
    ).toBeTruthy()
  })

  test('given a hero without that creature when the group joins then it takes the first free slot', async () => {
    const { user } = await setupGrunts({
      hero: aHeroWith([warriors(FAR_STRONGER), null, warriors(1)])
    })
    await attackMonsterAt(1, 0)

    await answerQuestion(user, FOLLOWERS, 'Yes')
    await waitMs()

    expect(readInfoBoxArmy()[1]).toBe('Grunts 10')
  })

  test('given an army with no room when the player accepts then the group leaves and nothing joins', async () => {
    const fullArmy = Array.from({ length: 7 }, () => warriors(10))
    const { user } = await setupGrunts({ hero: aHeroWith(fullArmy) })
    await attackMonsterAt(1, 0)

    await answerQuestion(user, FOLLOWERS, 'Yes')
    await waitMs()

    expectMonsterNotPresent()
    expect(readInfoBoxArmy()).toEqual(Array(7).fill('Warriors 10'))
  })

  test('given a free offer refused by a far stronger hero then the group asks whether to pursue them', async () => {
    const { user } = await setupGrunts()
    await attackMonsterAt(1, 0)

    await answerQuestion(user, FOLLOWERS, 'No')
    await waitMs()

    expect(queryQuestion(GRUNTS_SCATTER)).toBeTruthy()
  })

  test('given a free offer refused by a hero only as strong as the group then they attack', async () => {
    const { user } = await setupGrunts({ hero: aHeroWith([warriors(AS_STRONG)]) })
    await attackMonsterAt(1, 0)

    await answerQuestion(user, FOLLOWERS, 'No')
    await waitMs()

    expect(readMessage()).toBe(INSULTED)
    await closeInteractionModal(user)
    await waitMs()
    expect(getBattleScreen()).toBeTruthy()
  })

  test('given a group offering to join for gold when the player accepts then the gold is paid and the group joins', async () => {
    const { user } = await setupGrunts({ moodRandom: FRIENDLY_MOOD_3, gold: 1000 })
    await attackMonsterAt(1, 0)

    await answerQuestion(user, GRUNTS_OFFER, 'Yes')
    await waitMs()

    expectResourceTotal('Gold', 1000 - TEN_GRUNTS_PRICE)
    expect(readInfoBoxArmy()[1]).toBe('Grunts 10')
    expectMonsterNotPresent()
  })

  test("given a group that joined for gold before its creature's price changed when the page reloads then the gold is what was left after paying the old price", async () => {
    const eventLog = createMemoryEventLog()
    const setup = { moodRandom: FRIENDLY_MOOD_3, gold: 1000, eventLog }
    const { user } = await setupGrunts(setup)
    await attackMonsterAt(1, 0)
    await answerQuestion(user, GRUNTS_OFFER, 'Yes')
    await waitMs()

    await setupGrunts({ ...setup, gruntPrice: 2 * GRUNT_PRICE })

    expectResourceTotal('Gold', 1000 - TEN_GRUNTS_PRICE)
    expect(readInfoBoxArmy()[1]).toBe('Grunts 10')
  })

  test('given a group offering to join for gold when the player has too little then it says so and the group asks whether to pursue them', async () => {
    const { user } = await setupGrunts({ moodRandom: FRIENDLY_MOOD_3, gold: 100 })
    await attackMonsterAt(1, 0)

    await answerQuestion(user, GRUNTS_OFFER, 'Yes')
    await waitMs()

    expect(readMessage()).toBe(NOT_ENOUGH_GOLD)
    await closeInteractionModal(user)
    await waitMs()
    expect(queryQuestion(GRUNTS_SCATTER)).toBeTruthy()
    expectResourceTotal('Gold', 100)
  })

  test('given a paid offer refused by a hero only twice as strong then they attack', async () => {
    const { user } = await setupGrunts({
      hero: aHeroWith([warriors(TWICE_AS_STRONG)]),
      moodRandom: FRIENDLY_MOOD_3
    })
    await attackMonsterAt(1, 0)

    await answerQuestion(user, GRUNTS_OFFER, 'No')
    await waitMs()

    expect(readMessage()).toBe(INSULTED)
  })

  test('given a group joined when the hero is looked at then it kept its movement points', async () => {
    const { user } = await setupGrunts()
    await attackMonsterAt(1, 0)

    await answerQuestion(user, FOLLOWERS, 'Yes')
    await waitMs()

    expectHeroAt(0, 0)
    expectMovementPoints(
      MOVEMENT_POINTS_AT_SPEED_10 - STEP_TOWARDS_THE_GROUP,
      MOVEMENT_POINTS_AT_SPEED_10
    )
  })

  describe('diplomacy', () => {
    const FRIENDLY_MOOD_4 = () => 0.45
    const FRIENDLY_MOOD_7 = () => 0.9
    const THREE_TIMES_AS_STRONG = 3
    const withDiplomacy = (hero, level) => hero.withSecondarySkills([{ skill: 'DIPLOMACY', level }])

    test('given a far stronger hero without Diplomacy when a group of mood 4 is met then it scatters', async () => {
      await setupGrunts({ moodRandom: FRIENDLY_MOOD_4 })

      await attackMonsterAt(1, 0)

      expect(queryQuestion(GRUNTS_SCATTER)).toBeTruthy()
    })

    test('given a far stronger hero with Basic Diplomacy when a group of mood 4 is met then it offers to join for gold', async () => {
      await setupGrunts({
        hero: withDiplomacy(aHeroWith([warriors(FAR_STRONGER)]), 'BASIC'),
        moodRandom: FRIENDLY_MOOD_4
      })

      await attackMonsterAt(1, 0)

      expect(queryQuestion(GRUNTS_OFFER)).toBeTruthy()
    })

    test('given a hero with Expert Diplomacy when a group that asks others for gold is met then it wishes to join for free', async () => {
      await setupGrunts({
        hero: withDiplomacy(aHeroWith([warriors(FAR_STRONGER)]), 'EXPERT'),
        moodRandom: FRIENDLY_MOOD_3
      })

      await attackMonsterAt(1, 0)

      expect(queryQuestion(FOLLOWERS)).toBeTruthy()
    })

    test('given a hero three times as strong without Diplomacy when a group of mood 7 is met then the battle starts', async () => {
      await setupGrunts({
        hero: aHeroWith([warriors(THREE_TIMES_AS_STRONG)]),
        moodRandom: FRIENDLY_MOOD_7
      })

      await attackMonsterAt(1, 0)
      await waitMs()

      expect(getBattleScreen()).toBeTruthy()
    })

    test('given a hero three times as strong with Advanced Diplomacy when a group of mood 7 is met then it scatters', async () => {
      await setupGrunts({
        hero: withDiplomacy(aHeroWith([warriors(THREE_TIMES_AS_STRONG)]), 'ADVANCED'),
        moodRandom: FRIENDLY_MOOD_7
      })

      await attackMonsterAt(1, 0)

      expect(queryQuestion(GRUNTS_SCATTER)).toBeTruthy()
    })

    test('given a group joined thanks to Diplomacy when the page reloads then the stack is still in the army', async () => {
      const eventLog = createMemoryEventLog()
      const hero = () => withDiplomacy(aHeroWith([warriors(FAR_STRONGER)]), 'EXPERT')
      const { user } = await setupGrunts({ hero: hero(), moodRandom: FRIENDLY_MOOD_3, eventLog })
      await attackMonsterAt(1, 0)
      await answerQuestion(user, FOLLOWERS, 'Yes')
      await waitMs()

      await setupGrunts({ hero: hero(), moodRandom: FRIENDLY_MOOD_3, eventLog })

      expect(readInfoBoxArmy()[1]).toBe('Grunts 10')
      expectMonsterNotPresent()
    })
  })

  test('given a group joined when the page reloads then the stack is still in the army and the group gone', async () => {
    const eventLog = createMemoryEventLog()
    const { user } = await setupGrunts({ eventLog })
    await attackMonsterAt(1, 0)
    await answerQuestion(user, FOLLOWERS, 'Yes')
    await waitMs()

    await setupGrunts({ eventLog })

    expect(readInfoBoxArmy()[1]).toBe('Grunts 10')
    expectMonsterNotPresent()
  })
})
