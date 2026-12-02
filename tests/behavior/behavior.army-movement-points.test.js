// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  answerMessage,
  endTurns,
  getTownInTownList,
  readMovementPointsOf
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  readGameData,
  readKnightsForHire,
  setupMovementBehaviorApp
} from './app.utils.js'
import { aCreatureDefinition, aHero, aScenario, aTown } from './builders.js'
import { clickCreatureWindowButton } from './creature-window.utils.js'
import {
  clickHeroInHeroList,
  clickHeroScreenArmySlot,
  closeHeroScreen
} from './hero-screen.utils.js'
import { hireHero, openTavern } from './town-screen.utils.js'

const HERO = 'Sir Christian'
const HIRED_HERO = 'Orrin'

const creatureOfSpeed = (speed) =>
  aCreatureDefinition().withName(`Speed ${speed}`).withSpeed(speed).build()

const CREATURES = {
  SPEED_3: creatureOfSpeed(3),
  SPEED_6: creatureOfSpeed(6),
  SPEED_9: creatureOfSpeed(9),
  SPEED_14: creatureOfSpeed(14)
}

const stack = (creature, count = 5) => ({ creature, count })

const aHeroWithArmy = (army) => aHero().withName(HERO).withArmy(army)

const aRow = (hero) =>
  aScenario().withSize(4).withEntities(hero).withDefinitions({ monsters: CREATURES })

const setupApp = (scenario, { eventLog } = {}) =>
  setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { random: () => 0, interactionModalTransitionMs: 0 },
    eventLog
  })

function expectMovementPointsOf(heroName, value, max) {
  const bar = readMovementPointsOf(heroName)
  expect(bar.value).toBe(String(value))
  expect(bar.max).toBe(String(max))
}

describe('movement points from the army behavior', () => {
  test('given an army whose slowest creature has speed 6 when the game starts then the hero has 1700', async () => {
    await setupApp(aRow(aHeroWithArmy([stack('SPEED_6')])))

    expectMovementPointsOf(HERO, 1700, 1700)
  })

  test('given a speed 9 stack and a speed 3 stack when the game starts then the slower one gives 1500', async () => {
    await setupApp(aRow(aHeroWithArmy([stack('SPEED_9'), stack('SPEED_3')])))

    expectMovementPointsOf(HERO, 1500, 1500)
  })

  test('given an army whose slowest creature is faster than 11 when the game starts then the hero has 2000', async () => {
    await setupApp(aRow(aHeroWithArmy([stack('SPEED_14')])))

    expectMovementPointsOf(HERO, 2000, 2000)
  })

  test('given an army whose slowest creature has speed 6 when the day ends then the new day starts with 1700', async () => {
    const { user } = await setupApp(aRow(aHeroWithArmy([stack('SPEED_6')])))

    await endTurns(user, 1)

    expectMovementPointsOf(HERO, 1700, 1700)
  })

  describe('dismissing the slowest stack during the day', () => {
    const dismissSecondStack = async (user) => {
      await clickHeroInHeroList(user, HERO)
      await clickHeroScreenArmySlot(user, 2)
      await clickHeroScreenArmySlot(user, 2)
      await clickCreatureWindowButton(user, 'Dismiss')
      await answerMessage(user, 'Yes')
      await closeHeroScreen(user)
    }

    test('leaves today’s points as they are', async () => {
      const { user } = await setupApp(aRow(aHeroWithArmy([stack('SPEED_6'), stack('SPEED_3')])))

      await dismissSecondStack(user)

      expectMovementPointsOf(HERO, 1500, 1500)
    })

    test('gives the next day the faster army’s points', async () => {
      const { user } = await setupApp(aRow(aHeroWithArmy([stack('SPEED_6'), stack('SPEED_3')])))
      await dismissSecondStack(user)

      await endTurns(user, 1)

      expectMovementPointsOf(HERO, 1700, 1700)
    })
  })

  test('given Basic Logistics and an army of speed 6 when the game starts then the hero has 1870', async () => {
    await setupApp(
      aRow(
        aHeroWithArmy([stack('SPEED_6')]).withSecondarySkills([
          { skill: 'LOGISTICS', level: 'BASIC' }
        ])
      )
    )

    expectMovementPointsOf(HERO, 1870, 1870)
  })

  test('given a hero for hire who brings a speed 6 army when the player hires them then they start with 1700', async () => {
    const knights = readKnightsForHire()
    const heroes = {
      ...knights,
      ORRIN: { ...knights.ORRIN, startingArmy: [{ creature: 'SPEED_6', min: 1, max: 1 }] }
    }
    const { user } = await setupApp(
      aScenario()
        .withSize(8, 4)
        .withEntities(
          aHeroWithArmy([stack('SPEED_3')]).at(0, 3),
          aTown().named('Whitemoon').ownedByPlayer().withBuildings(['TAVERN']).at(4, 2)
        )
        .withDefinitions({
          hero: readGameData('hero.json'),
          heroClasses: readGameData('hero-classes.json'),
          heroes,
          monsters: { ...readGameData('monsters.json'), ...CREATURES },
          resources: readGameData('resources.json'),
          towns: readGameData('towns.json'),
          buildings: readGameData('buildings.json'),
          tavern: readGameData('tavern.json')
        })
        .withStartingResources({ GOLD_PILE: 10000 })
    )
    await user.dblClick(getTownInTownList('Whitemoon'))
    await openTavern(user)

    await hireHero(user, HIRED_HERO)

    expectMovementPointsOf(HIRED_HERO, 1700, 1700)
  })

  test('given an army of speed 6 when the day ends and the page reloads then the hero still has 1700', async () => {
    const eventLog = createMemoryEventLog()
    const scenario = aRow(aHeroWithArmy([stack('SPEED_6')]))
    const { user } = await setupApp(scenario, { eventLog })
    await endTurns(user, 1)

    await setupApp(scenario, { eventLog })

    expectMovementPointsOf(HERO, 1700, 1700)
  })
})
