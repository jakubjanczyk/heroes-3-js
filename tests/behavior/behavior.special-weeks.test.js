// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  confirmMove,
  confirmTileClickByDispatch,
  expectHeroAt,
  getHeroEntity,
  hoverTile,
  isTileExplored,
  readMonsterTiles,
  readOwnerFlags
} from './adventure-map.utils.js'
import {
  clickEndTurn,
  closeInteractionModal,
  endTurns,
  expectInteractionModalClosed,
  expectStatusBarText,
  getTownInTownList,
  readMessage
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  setupMovementBehaviorApp
} from './app.utils.js'
import { queryBattleScreen, winBattle } from './battle.utils.js'
import {
  ARMY_THAT_WINS,
  aCreatureDefinition,
  aDwelling,
  aHero,
  aResource,
  aScenario,
  aTown,
  aTownDefinition
} from './builders.js'
import { dragRecruitSlider, readAvailable, recruit } from './recruit-window.utils.js'
import {
  A_GROUP,
  groupOnFreeTile,
  monthOfOnlyMonthCreature,
  rollsInTurn
} from './special-months.utils.js'
import { GRASS, WATER } from './terrain-codes.js'
import { leaveTown, openRecruitWindow } from './town-screen.utils.js'

const monsters = readGameData('monsters.json')

const gameDefinitions = {
  monsters,
  resources: readGameData('resources.json'),
  towns: readGameData('towns.json'),
  buildings: readGameData('buildings.json'),
  dwellings: readGameData('dwellings.json')
}

const ANIMALS = [
  'Squirrel',
  'Rabbit',
  'Gopher',
  'Badger',
  'Rat',
  'Eagle',
  'Weasel',
  'Raven',
  'Mongoose',
  'Dog',
  'Aardvark',
  'Lizard',
  'Tortoise',
  'Hedgehog',
  'Condor'
]
const TOWN_CREATURES = Object.keys(monsters).filter((id) => monsters[id].faction !== 'NEUTRAL')
const NOT_SPECIAL = 0.99
const SPECIAL = 0

const pickOf = (index, count) => (index + 0.5) / count

const weekOfAnimal = (animal) =>
  rollsInTurn(NOT_SPECIAL, pickOf(ANIMALS.indexOf(animal), ANIMALS.length))
const weekOfCreature = (creature) =>
  rollsInTurn(SPECIAL, pickOf(TOWN_CREATURES.indexOf(creature), TOWN_CREATURES.length))

const PIKEMEN_GROWTH = 14
const ARCHERS_GROWTH = 9
const SPECIAL_WEEK_BONUS = 5
const CITADEL_PIKEMEN_GROWTH = 21

const aWhitemoon = (buildings) =>
  aTown().named('Whitemoon').ownedByPlayer().withBuildings(buildings).at(4, 3)

const aTownScenario = (buildings = ['FORT', 'GUARDHOUSE']) =>
  aScenario()
    .withSize(8, 7)
    .withEntities(aHero().at(4, 5), aWhitemoon(buildings))
    .withDefinitions(gameDefinitions)
    .withStartingResources({ GOLD_PILE: 10000 })

async function setupApp({ scenario = aTownScenario(), weekRandom, eventLog } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { interactionModalTransitionMs: 0, ...(weekRandom ? { weekRandom } : {}) },
    eventLog
  })
}

async function startSecondWeek(user) {
  await endTurns(user, 6)
  await clickEndTurn(user)
}

async function availableInWhitemoon(user, creaturePlural) {
  await user.dblClick(getTownInTownList('Whitemoon'))
  await openRecruitWindow(user, creaturePlural)
  return readAvailable()
}

describe('special weeks', () => {
  describe('the window at the start of a week', () => {
    test('names an ordinary week after an animal', async () => {
      const { user } = await setupApp({ weekRandom: weekOfAnimal('Rabbit') })

      await startSecondWeek(user)

      expect(readMessage()).toBe(
        'Astrologers proclaim week of the Rabbit. All dwellings increase population.'
      )
    })

    test("names a creature's week and its +5 growth", async () => {
      const { user } = await setupApp({ weekRandom: weekOfCreature('PIKEMAN') })

      await startSecondWeek(user)

      expect(readMessage()).toBe(
        'Astrologers proclaim week of the Pikeman. Pikeman growth +5. All dwellings increase population.'
      )
    })

    test('no week window opens on an ordinary day', async () => {
      const { user } = await setupApp({ weekRandom: weekOfCreature('PIKEMAN') })
      await endTurns(user, 5)

      await clickEndTurn(user)

      expectInteractionModalClosed()
    })

    test('the first day of a new month names the month, not a week', async () => {
      const { user } = await setupApp({ weekRandom: weekOfCreature('PIKEMAN') })
      await endTurns(user, 27)

      await clickEndTurn(user)

      expect(readMessage()).toMatch(/^Astrologers proclaim month of the /)
    })
  })

  describe('growth in towns', () => {
    test('a Pikeman week gives the Guardhouse 5 more Pikemen', async () => {
      const { user } = await setupApp({ weekRandom: weekOfCreature('PIKEMAN') })
      await startSecondWeek(user)
      await closeInteractionModal(user)

      expect(await availableInWhitemoon(user, 'Pikemen')).toBe(
        2 * PIKEMEN_GROWTH + SPECIAL_WEEK_BONUS
      )
    })

    test('the +5 is not raised by the Citadel', async () => {
      const { user } = await setupApp({
        scenario: aTownScenario(['FORT', 'CITADEL', 'GUARDHOUSE']),
        weekRandom: weekOfCreature('PIKEMAN')
      })
      await startSecondWeek(user)
      await closeInteractionModal(user)

      expect(await availableInWhitemoon(user, 'Pikemen')).toBe(
        2 * CITADEL_PIKEMEN_GROWTH + SPECIAL_WEEK_BONUS
      )
    })

    test('a Pikeman week adds nothing once the Guardhouse is upgraded', async () => {
      const { user } = await setupApp({
        scenario: aTownScenario(['FORT', 'GUARDHOUSE', 'UPG_GUARDHOUSE']),
        weekRandom: weekOfCreature('PIKEMAN')
      })
      await startSecondWeek(user)
      await closeInteractionModal(user)

      expect(await availableInWhitemoon(user, 'Halberdiers')).toBe(2 * PIKEMEN_GROWTH)
    })

    test("a Pikeman week leaves the Archers' Tower with its own growth", async () => {
      const { user } = await setupApp({
        scenario: aTownScenario(['FORT', 'GUARDHOUSE', 'ARCHERS_TOWER']),
        weekRandom: weekOfCreature('PIKEMAN')
      })
      await startSecondWeek(user)
      await closeInteractionModal(user)

      expect(await availableInWhitemoon(user, 'Archers')).toBe(2 * ARCHERS_GROWTH)
    })

    test('an animal week gives only the usual growth', async () => {
      const { user } = await setupApp({ weekRandom: weekOfAnimal('Rabbit') })
      await startSecondWeek(user)
      await closeInteractionModal(user)

      expect(await availableInWhitemoon(user, 'Pikemen')).toBe(2 * PIKEMEN_GROWTH)
    })
  })

  test('an Archer week leaves a map dwelling with its usual week of Archers', async () => {
    const { user } = await setupApp({
      scenario: aScenario()
        .withSize(5, 3)
        .withEntities(aHero().at(2, 2), aDwelling().withType('ARCHERS_TOWER').at(2, 1))
        .withDefinitions(gameDefinitions)
        .withStartingResources({ GOLD_PILE: 10000 }),
      weekRandom: weekOfCreature('ARCHER')
    })

    await startSecondWeek(user)
    await closeInteractionModal(user)
    confirmTileClickByDispatch(2, 1)
    await flushMicrotasks()

    expect(readAvailable()).toBe(ARCHERS_GROWTH)
  })

  describe('after a reload', () => {
    test('the town keeps the creatures of the special week', async () => {
      const session = { eventLog: createMemoryEventLog() }
      const { user } = await setupApp({ ...session, weekRandom: weekOfCreature('PIKEMAN') })
      await startSecondWeek(user)
      await closeInteractionModal(user)

      const reloaded = await setupApp({ ...session, weekRandom: weekOfAnimal('Rabbit') })

      expect(await availableInWhitemoon(reloaded.user, 'Pikemen')).toBe(
        2 * PIKEMEN_GROWTH + SPECIAL_WEEK_BONUS
      )
    })

    test('the next week is rolled again', async () => {
      const session = { eventLog: createMemoryEventLog() }
      const { user } = await setupApp({ ...session, weekRandom: weekOfCreature('PIKEMAN') })
      await startSecondWeek(user)
      await closeInteractionModal(user)

      const reloaded = await setupApp({ ...session, weekRandom: weekOfAnimal('Rabbit') })
      await startSecondWeek(reloaded.user)

      expect(readMessage()).toBe(
        'Astrologers proclaim week of the Rabbit. All dwellings increase population.'
      )
    })
  })
})

const INSECTS = [
  'Grasshopper',
  'Ant',
  'Ladybug',
  'Spider',
  'Butterfly',
  'Bumblebee',
  'Locust',
  'Earthworm',
  'Hornet',
  'Beetle'
]
const MONTH_CREATURES = Object.keys(monsters).filter((id) => monsters[id].monthOfCreature)
const CREATURE_MONTH = 0
const PLAGUE_MONTH = 0.45
const INSECT_MONTH = 0.99
const ANIMAL_WEEK = [NOT_SPECIAL, pickOf(0, ANIMALS.length)]
const ANIMAL_WEEKS_OF_FIRST_MONTH = [...ANIMAL_WEEK, ...ANIMAL_WEEK, ...ANIMAL_WEEK]

const secondMonthOf = (...monthRolls) => rollsInTurn(...ANIMAL_WEEKS_OF_FIRST_MONTH, ...monthRolls)
const monthOfCreature = (creature) =>
  secondMonthOf(CREATURE_MONTH, pickOf(MONTH_CREATURES.indexOf(creature), MONTH_CREATURES.length))
const monthOfPlague = () => secondMonthOf(PLAGUE_MONTH, pickOf(0, MONTH_CREATURES.length))
const monthOfInsect = (insect) =>
  secondMonthOf(INSECT_MONTH, pickOf(INSECTS.indexOf(insect), INSECTS.length))

const GRIFFIN_GROWTH = 7
const GOBLIN_GROWTH = 15
const WEEKS_IN_A_MONTH = 4
const GRIFFINS_LEFT_AFTER_A_MONTH = WEEKS_IN_A_MONTH * GRIFFIN_GROWTH
const PIKEMEN_LEFT_AFTER_A_MONTH = WEEKS_IN_A_MONTH * PIKEMEN_GROWTH
const CASTLE_DWELLINGS = ['FORT', 'GUARDHOUSE', 'GRIFFIN_TOWER']

async function startSecondMonth(user) {
  for (let week = 0; week < 3; week += 1) {
    await startSecondWeek(user)
    await closeInteractionModal(user)
  }
  await startSecondWeek(user)
}

async function startSecondMonthAndClose(user) {
  await startSecondMonth(user)
  await closeInteractionModal(user)
}

describe('special months', () => {
  describe('the window at the start of a month', () => {
    test("a creature's month names the creature and says its population doubles", async () => {
      const { user } = await setupApp({ weekRandom: monthOfCreature('GRIFFIN') })

      await startSecondMonth(user)

      expect(readMessage()).toBe(
        'Astrologers proclaim month of the Griffin. Griffin population doubles! All dwellings increase population.'
      )
    })

    test('the Plague says all populations are halved', async () => {
      const { user } = await setupApp({ weekRandom: monthOfPlague() })

      await startSecondMonth(user)

      expect(readMessage()).toBe(
        'Astrologers proclaim month of the PLAGUE! All populations are halved.'
      )
    })

    test("an insect's month names the insect", async () => {
      const { user } = await setupApp({ weekRandom: monthOfInsect('Locust') })

      await startSecondMonth(user)

      expect(readMessage()).toBe(
        'Astrologers proclaim month of the Locust. All dwellings increase population.'
      )
    })

    test('a new week that is not the first of a month shows the week window', async () => {
      const { user } = await setupApp({ weekRandom: monthOfCreature('GRIFFIN') })

      await startSecondWeek(user)

      expect(readMessage()).toBe(
        'Astrologers proclaim week of the Squirrel. All dwellings increase population.'
      )
    })
  })

  describe('growth in towns', () => {
    test("a creature's month doubles what was left plus the week's growth", async () => {
      const { user } = await setupApp({
        scenario: aTownScenario(CASTLE_DWELLINGS),
        weekRandom: monthOfCreature('GRIFFIN')
      })
      await startSecondMonthAndClose(user)

      expect(await availableInWhitemoon(user, 'Griffins')).toBe(
        (GRIFFINS_LEFT_AFTER_A_MONTH + GRIFFIN_GROWTH) * 2
      )
    })

    test("a creature's month doubles an upgraded dwelling of that creature", async () => {
      const { user } = await setupApp({
        scenario: aTownScenario([...CASTLE_DWELLINGS, 'UPG_GRIFFIN_TOWER']),
        weekRandom: monthOfCreature('GRIFFIN')
      })
      await startSecondMonthAndClose(user)

      expect(await availableInWhitemoon(user, 'Royal Griffins')).toBe(
        (GRIFFINS_LEFT_AFTER_A_MONTH + GRIFFIN_GROWTH) * 2
      )
    })

    test("a creature's month leaves other dwellings growing as usual", async () => {
      const { user } = await setupApp({
        scenario: aTownScenario(CASTLE_DWELLINGS),
        weekRandom: monthOfCreature('GRIFFIN')
      })
      await startSecondMonthAndClose(user)

      expect(await availableInWhitemoon(user, 'Pikemen')).toBe(
        PIKEMEN_LEFT_AFTER_A_MONTH + PIKEMEN_GROWTH
      )
    })

    test("a Hobgoblin month doubles the Goblins of a dwelling that isn't upgraded", async () => {
      const { user } = await setupApp({
        scenario: aScenario()
          .withSize(8, 7)
          .withEntities(
            aHero().at(4, 5),
            aTown()
              .withType('STRONGHOLD')
              .named('Whitemoon')
              .ownedByPlayer()
              .withBuildings(['FORT', 'GOBLIN_BARRACKS'])
              .at(4, 3)
          )
          .withDefinitions(gameDefinitions),
        weekRandom: monthOfCreature('HOBGOBLIN')
      })
      await startSecondMonthAndClose(user)

      expect(await availableInWhitemoon(user, 'Goblins')).toBe(
        (WEEKS_IN_A_MONTH + 1) * GOBLIN_GROWTH * 2
      )
    })

    test('the Plague halves what was left and adds no growth', async () => {
      const { user } = await setupApp({
        scenario: aTownScenario(CASTLE_DWELLINGS),
        weekRandom: monthOfPlague()
      })
      await startSecondMonthAndClose(user)

      expect(await availableInWhitemoon(user, 'Pikemen')).toBe(PIKEMEN_LEFT_AFTER_A_MONTH / 2)
    })

    test('the Plague rounds the halved creatures down', async () => {
      const { user } = await setupApp({
        scenario: aTownScenario([...CASTLE_DWELLINGS, 'ARCHERS_TOWER']),
        weekRandom: monthOfPlague()
      })
      await user.dblClick(getTownInTownList('Whitemoon'))
      await openRecruitWindow(user, 'Archers')
      dragRecruitSlider(1)
      await recruit(user)
      await leaveTown(user)
      await startSecondMonthAndClose(user)

      expect(await availableInWhitemoon(user, 'Archers')).toBe(
        Math.floor((WEEKS_IN_A_MONTH * ARCHERS_GROWTH - 1) / 2)
      )
    })

    test("an insect's month grows every dwelling as usual", async () => {
      const { user } = await setupApp({
        scenario: aTownScenario(CASTLE_DWELLINGS),
        weekRandom: monthOfInsect('Locust')
      })
      await startSecondMonthAndClose(user)

      expect(await availableInWhitemoon(user, 'Griffins')).toBe(
        GRIFFINS_LEFT_AFTER_A_MONTH + GRIFFIN_GROWTH
      )
    })
  })

  describe('after a reload', () => {
    test("the creature's month window is not shown again and the doubled creatures stay", async () => {
      const session = { eventLog: createMemoryEventLog() }
      const { user } = await setupApp({
        ...session,
        scenario: aTownScenario(CASTLE_DWELLINGS),
        weekRandom: monthOfCreature('GRIFFIN')
      })
      await startSecondMonthAndClose(user)

      const reloaded = await setupApp({
        ...session,
        scenario: aTownScenario(CASTLE_DWELLINGS),
        weekRandom: monthOfInsect('Locust')
      })

      expectInteractionModalClosed()
      expect(await availableInWhitemoon(reloaded.user, 'Griffins')).toBe(
        (GRIFFINS_LEFT_AFTER_A_MONTH + GRIFFIN_GROWTH) * 2
      )
    })

    test('the halved creatures of the Plague stay', async () => {
      const session = { eventLog: createMemoryEventLog() }
      const { user } = await setupApp({
        ...session,
        scenario: aTownScenario(CASTLE_DWELLINGS),
        weekRandom: monthOfPlague()
      })
      await startSecondMonthAndClose(user)

      const reloaded = await setupApp({
        ...session,
        scenario: aTownScenario(CASTLE_DWELLINGS),
        weekRandom: monthOfInsect('Locust')
      })

      expect(await availableInWhitemoon(reloaded.user, 'Pikemen')).toBe(
        PIKEMEN_LEFT_AFTER_A_MONTH / 2
      )
    })
  })
})

const SMALLEST_GROUP = 20
const LARGEST_GROUP = 50
const LOWEST_ROLL = 0
const HIGHEST_ROLL = 0.999
const ONE_UNDER_LARGEST_ROLL = pickOf(
  LARGEST_GROUP - SMALLEST_GROUP - 1,
  LARGEST_GROUP - SMALLEST_GROUP + 1
)

const FEARED_BUT_FRAIL = { aiValue: 100000, health: 1 }

const DRAKE = aCreatureDefinition()
  .withName('Drake')
  .withNamePlural('Drakes')
  .withSpeed(1)
  .withHealth(FEARED_BUT_FRAIL.health)
  .withAiValue(FEARED_BUT_FRAIL.aiValue)
  .withMonthOfCreature({ min: SMALLEST_GROUP, max: LARGEST_GROUP })
  .build()

const aDrakeScenario = (...entities) =>
  aScenario()
    .withEntities(aHero().withArmy(ARMY_THAT_WINS), ...entities)
    .withDefinitions({
      hero: readGameData('hero.json'),
      resources: gameDefinitions.resources,
      monsters: { ANGEL: monsters.ANGEL, DRAKE }
    })

const setupDrakes = ({ scenario = aDrakeScenario(), eventLog, ...appConfig } = {}) =>
  setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: {
      weekRandom: monthOfOnlyMonthCreature(),
      fadeOutMsByKind: { MONSTER: 0 },
      ...appConfig
    },
    eventLog
  })

async function beatGroupAt(user, x, y) {
  confirmTileClickByDispatch(x, y)
  await flushMicrotasks()
  await winBattle(user)
}

const MONTH_BATTLE_AND_RELOAD_TIMEOUT_MS = 15_000

describe("new groups on the map in a creature's month", () => {
  test("a group of the month's creature appears on a free tile", async () => {
    const { user } = await setupDrakes({ monthGroupsRandom: groupOnFreeTile(3) })

    await startSecondMonthAndClose(user)
    await hoverTile(user, 3, 0)

    expect(readMonsterTiles()).toEqual([{ x: 3, y: 0 }])
    expectStatusBarText('Lots of Drakes')
  })

  test('every free tile rolls for its own group', async () => {
    const { user } = await setupDrakes({
      monthGroupsRandom: rollsInTurn(NOT_SPECIAL, A_GROUP, LOWEST_ROLL)
    })

    await startSecondMonthAndClose(user)

    expect(readMonsterTiles()).toEqual([
      { x: 2, y: 0 },
      { x: 4, y: 0 }
    ])
  })

  test('no group appears on water, on an object or on a hero', async () => {
    const { user } = await setupDrakes({
      scenario: aDrakeScenario(aResource().at(2, 0)).withTiles([
        GRASS,
        WATER,
        GRASS,
        GRASS,
        GRASS,
        WATER
      ]),
      monthGroupsRandom: () => A_GROUP
    })

    await startSecondMonthAndClose(user)

    expect(readMonsterTiles()).toEqual([
      { x: 3, y: 0 },
      { x: 4, y: 0 }
    ])
  })

  test('an ordinary month brings no groups', async () => {
    const { user } = await setupDrakes({
      weekRandom: monthOfInsect('Locust'),
      monthGroupsRandom: () => A_GROUP
    })

    await startSecondMonthAndClose(user)

    expect(readMonsterTiles()).toEqual([])
  })

  test('the Plague brings no groups', async () => {
    const { user } = await setupDrakes({
      weekRandom: monthOfPlague(),
      monthGroupsRandom: () => A_GROUP
    })

    await startSecondMonthAndClose(user)

    expect(readMonsterTiles()).toEqual([])
  })

  test.each([
    ['smallest', LOWEST_ROLL, 'Lots of Drakes'],
    ['largest', HIGHEST_ROLL, 'Horde of Drakes']
  ])("the group's size word fits the creature's %s group", async (_size, sizeRoll, text) => {
    const { user } = await setupDrakes({ monthGroupsRandom: groupOnFreeTile(3, sizeRoll) })

    await startSecondMonthAndClose(user)
    await hoverTile(user, 3, 0)

    expectStatusBarText(text)
  })

  test('the group stays hidden under fog of war until a hero explores its tile', async () => {
    const { user } = await setupDrakes({
      scenario: aDrakeScenario().withSize(16).withFogOfWar(true),
      monthGroupsRandom: groupOnFreeTile(9)
    })
    await startSecondMonthAndClose(user)

    await hoverTile(user, 9, 0)
    expect(isTileExplored(9, 0)).toBe(false)
    expectStatusBarText('')

    await confirmMove(user, 5, 0)
    await hoverTile(user, 9, 0)
    expect(isTileExplored(9, 0)).toBe(true)
    expectStatusBarText('Lots of Drakes')
  })

  test('the group first grows a week after it appeared', async () => {
    const { user } = await setupDrakes({
      monthGroupsRandom: groupOnFreeTile(3, ONE_UNDER_LARGEST_ROLL)
    })
    await startSecondMonthAndClose(user)

    await hoverTile(user, 3, 0)
    expectStatusBarText('Lots of Drakes')

    await endTurns(user, 7)
    await hoverTile(user, 2, 0)
    await hoverTile(user, 3, 0)
    expectStatusBarText('Horde of Drakes')
  })

  test('heroes keep their owner flags when groups appear', async () => {
    const { user } = await setupDrakes({ monthGroupsRandom: groupOnFreeTile(3) })

    await startSecondMonthAndClose(user)

    expect(readOwnerFlags(getHeroEntity())).toEqual(['Red player flag'])
  })

  test('a hero who steps next to the group has to fight it', async () => {
    const { user } = await setupDrakes({ monthGroupsRandom: groupOnFreeTile(3) })
    await startSecondMonthAndClose(user)

    confirmTileClickByDispatch(2, 0)
    await flushMicrotasks()

    expect(queryBattleScreen()).not.toBeNull()
    expectHeroAt(2, 0)
  })

  test('a beaten group is gone from the map', async () => {
    const { user } = await setupDrakes({ monthGroupsRandom: groupOnFreeTile(3) })
    await startSecondMonthAndClose(user)

    await beatGroupAt(user, 3, 0)

    expect(readMonsterTiles()).toEqual([])
  })

  describe('after a reload', () => {
    test('the group is still where it appeared', async () => {
      const eventLog = createMemoryEventLog()
      const { user } = await setupDrakes({
        eventLog,
        monthGroupsRandom: groupOnFreeTile(3, HIGHEST_ROLL)
      })
      await startSecondMonthAndClose(user)

      const reloaded = await setupDrakes({ eventLog, monthGroupsRandom: groupOnFreeTile(1) })
      await hoverTile(reloaded.user, 3, 0)

      expect(readMonsterTiles()).toEqual([{ x: 3, y: 0 }])
      expectStatusBarText('Horde of Drakes')
    })

    test(
      'a beaten group is still gone',
      async () => {
        const eventLog = createMemoryEventLog()
        const { user } = await setupDrakes({ eventLog, monthGroupsRandom: groupOnFreeTile(3) })
        await startSecondMonthAndClose(user)
        await beatGroupAt(user, 3, 0)

        await setupDrakes({ eventLog })

        expect(readMonsterTiles()).toEqual([])
      },
      MONTH_BATTLE_AND_RELOAD_TIMEOUT_MS
    )
  })
})

const HIVE = 'HIVE'
const GNAT_GROWTH = 10
const EXTRA_GNATS = 7
const GNATS_IN_A_WEEK_WITH_EXTRA = GNAT_GROWTH + EXTRA_GNATS
const HALF_MORE_GROWTH = 50
const CITADEL_GNAT_GROWTH_WITH_HALF_MORE = 22
const GNAT_GROUP = 50
const EVERY_WEEK_OF_THE_GNAT = {
  creature: 'GNAT',
  growth: EXTRA_GNATS,
  groupSize: { min: GNAT_GROUP, max: GNAT_GROUP }
}
const WEEK_OF_THE_GNAT =
  'Astrologers proclaim week of the Gnat. Gnat growth +7. Hornet growth +7. All dwellings increase in population.'

const hiveDefinitions = {
  ...gameDefinitions,
  monsters: {
    ...monsters,
    GNAT: aCreatureDefinition()
      .withName('Gnat')
      .withNamePlural('Gnats')
      .withTier(1)
      .withGrowth(GNAT_GROWTH)
      .withCost({ GOLD_PILE: 10 })
      .withUpgradesTo('HORNET')
      .build(),
    HORNET: aCreatureDefinition()
      .withName('Hornet')
      .withNamePlural('Hornets')
      .withTier(1)
      .withGrowth(GNAT_GROWTH)
      .withCost({ GOLD_PILE: 10 })
      .build()
  },
  towns: {
    ...gameDefinitions.towns,
    [HIVE]: aTownDefinition()
      .withName('Hive')
      .withBuildings({
        NEST: { name: 'Nest', creature: 'GNAT' },
        UPG_NEST: { name: 'Upg. Nest', creature: 'HORNET', upgrades: 'NEST' },
        QUEEN: { name: 'Queen', everyWeekOf: EVERY_WEEK_OF_THE_GNAT },
        FERTILE_QUEEN: {
          name: 'Fertile Queen',
          everyWeekOf: EVERY_WEEK_OF_THE_GNAT,
          totalGrowthPercent: HALF_MORE_GROWTH
        }
      })
      .build()
  }
}

const aHive = (buildings) => aWhitemoon(buildings).withType(HIVE)
const anotherHive = (buildings) =>
  aTown().withId('town-2').withType(HIVE).named('Greenvale').withBuildings(buildings).at(12, 3)

const setupHives = ({
  towns = [aHive(['NEST', 'QUEEN'])],
  eventLog,
  weekRandom = weekOfAnimal('Rabbit'),
  ...appConfig
} = {}) =>
  setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(16, 7)
      .withEntities(aHero().at(4, 5), ...towns)
      .withDefinitions(hiveDefinitions)
      .withStartingResources({ GOLD_PILE: 10000 })
      .build(),
    appConfig: { interactionModalTransitionMs: 0, weekRandom, ...appConfig },
    eventLog
  })

async function startSecondWeekAndClose(user) {
  await startSecondWeek(user)
  await closeInteractionModal(user)
}

describe("a building that makes every week a creature's week", () => {
  test("the new week's window names the creature, with the growth of it and its upgrade", async () => {
    const { user } = await setupHives()

    await startSecondWeek(user)

    expect(readMessage()).toBe(WEEK_OF_THE_GNAT)
  })

  test("the week after that is the creature's week again", async () => {
    const { user } = await setupHives()
    await startSecondWeekAndClose(user)

    await startSecondWeek(user)

    expect(readMessage()).toBe(WEEK_OF_THE_GNAT)
  })

  test("the creature's dwelling gets the extra creatures, not raised by the Citadel or the building's half", async () => {
    const { user } = await setupHives({
      towns: [aHive(['FORT', 'CITADEL', 'NEST', 'FERTILE_QUEEN'])]
    })

    await startSecondWeekAndClose(user)

    expect(await availableInWhitemoon(user, 'Gnats')).toBe(
      2 * CITADEL_GNAT_GROWTH_WITH_HALF_MORE + EXTRA_GNATS
    )
  })

  test('an upgraded dwelling gets the extra creatures too', async () => {
    const { user } = await setupHives({ towns: [aHive(['NEST', 'UPG_NEST', 'QUEEN'])] })

    await startSecondWeekAndClose(user)

    expect(await availableInWhitemoon(user, 'Hornets')).toBe(
      GNAT_GROWTH + GNATS_IN_A_WEEK_WITH_EXTRA
    )
  })

  test("a player's dwelling gets the extra creatures from a building in an enemy's town", async () => {
    const { user } = await setupHives({
      towns: [aHive(['NEST']), anotherHive(['QUEEN']).ownedBy('blue')]
    })

    await startSecondWeekAndClose(user)

    expect(await availableInWhitemoon(user, 'Gnats')).toBe(GNAT_GROWTH + GNATS_IN_A_WEEK_WITH_EXTRA)
  })

  test('two such buildings add the extra creatures once', async () => {
    const { user } = await setupHives({
      towns: [aHive(['NEST', 'QUEEN']), anotherHive(['QUEEN']).ownedByPlayer()]
    })

    await startSecondWeekAndClose(user)

    expect(await availableInWhitemoon(user, 'Gnats')).toBe(GNAT_GROWTH + GNATS_IN_A_WEEK_WITH_EXTRA)
  })

  test("the first day of a month shows the creature's week, even when the roll is the Plague", async () => {
    const { user } = await setupHives({ weekRandom: () => PLAGUE_MONTH })

    await startSecondMonth(user)

    expect(readMessage()).toBe(WEEK_OF_THE_GNAT)
  })

  test("a month's first week adds the extra creatures without doubling or halving any", async () => {
    const { user } = await setupHives({ weekRandom: () => PLAGUE_MONTH })

    await startSecondMonthAndClose(user)

    expect(await availableInWhitemoon(user, 'Gnats')).toBe(
      GNAT_GROWTH + WEEKS_IN_A_MONTH * GNATS_IN_A_WEEK_WITH_EXTRA
    )
  })

  test("groups of the creature, of the building's size, appear on the map on the first day of a month", async () => {
    const { user } = await setupHives({ monthGroupsRandom: groupOnFreeTile(1) })

    await startSecondMonthAndClose(user)
    await hoverTile(user, 0, 0)

    expect(readMonsterTiles()).toEqual([{ x: 0, y: 0 }])
    expectStatusBarText('Horde of Gnats')
  })

  test("a week that doesn't start a month brings no groups", async () => {
    const { user } = await setupHives({ monthGroupsRandom: () => A_GROUP })

    await startSecondWeekAndClose(user)

    expect(readMonsterTiles()).toEqual([])
  })

  test('after a reload the town still has the extra creatures', async () => {
    const eventLog = createMemoryEventLog()
    const { user } = await setupHives({ eventLog })
    await startSecondWeekAndClose(user)

    const reloaded = await setupHives({ eventLog })

    expect(await availableInWhitemoon(reloaded.user, 'Gnats')).toBe(
      GNAT_GROWTH + GNATS_IN_A_WEEK_WITH_EXTRA
    )
  })
})
