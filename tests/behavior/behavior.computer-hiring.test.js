// @vitest-environment jsdom
import { screen } from '@testing-library/dom'
import { describe, expect, test } from 'vitest'

import {
  countHeroesOnMap,
  expectHeroAt,
  expectResourceNotPresent,
  holdRightButtonOn
} from './adventure-map.utils.js'
import { clickEndTurn } from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  readKnightsForHire,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import { aHero, aResource, aScenario, aTown } from './builders.js'
import { aHeroWithoutSkills, WEAKLING, weaklings } from './computer-heroes.utils.js'
import { definitionsWithDearBuildings, endTurnAndWaitForComputer } from './computer-towns.utils.js'

const LOWEST_ROLLS = () => 0
const COMPUTER_TURN_MS = 2000
const STEP_MS = 100
const TWO_STEPS_MS = 250

const TOWN = { x: 15, y: 3 }
const RED_HERO = { x: 1, y: 1 }

const PRICE_BLUE_HAS_ON_ITS_SECOND_TURN = { GOLD_PILE: 8000 }

const definitions = { ...definitionsWithDearBuildings(), heroes: readKnightsForHire() }

const aBlueTown = () => aTown().ownedBy('blue').withBuildings(['TAVERN']).at(TOWN.x, TOWN.y)

const aPile = (number, { x, y }) => aResource().withId(`pile-${number}`).at(x, y)

const blueHeroes = (count) =>
  Array.from({ length: count }, (_, index) =>
    aHero()
      .withId(`blue-hero-${index + 1}`)
      .withName(`Blue ${index + 1}`)
      .ownedBy('blue')
      .at(10 + index, 6)
  )

const piles = (count) =>
  Array.from({ length: count }, (_, index) => aPile(index + 1, { x: 10 + index, y: 5 }))

const aHiringScenario = (...entities) =>
  aScenario()
    .withSize(30, 7)
    .withRockAround(RED_HERO.x, RED_HERO.y)
    .withEntities(aHero().at(RED_HERO.x, RED_HERO.y), aBlueTown(), ...entities)
    .withDefinitions(definitions)

const setupApp = (scenario, options = {}) =>
  setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { random: LOWEST_ROLLS },
    ...options
  })

const GATE = { x: 20, y: 2 }
const OTHER_GATE = { x: 45, y: 2 }
const RED_HERO_NEAR_THE_TOWN = { x: 7, y: 2 }
const NEAR_THE_TOWN = { x: 23, y: 3 }
const TOO_FAR_TO_GET_BACK = { x: 37, y: 2 }
const CLOSE_ENOUGH_TO_GET_BACK = { x: 26, y: 2 }

const STRONG_ARMY = weaklings(20)
const THREATENING_ARMY = weaklings(10)
const WEAK_ARMY = weaklings(5)
const GARRISON_TOO_WEAK_ALONE = weaklings(8)

const PRICE_JUST_OUT_OF_REACH = { GOLD_PILE: 8000 }

const definitionsWithHeroesForHire = (army, { buildingCosts } = {}) => {
  const dearDefinitions = definitionsWithDearBuildings({ buildingCosts })
  const startingArmy = army.map(({ creature, count }) => ({ creature, min: count, max: count }))
  return {
    ...dearDefinitions,
    monsters: { ...dearDefinitions.monsters, WEAKLING },
    heroes: Object.fromEntries(
      Object.entries(readKnightsForHire()).map(([id, knight]) => [id, { ...knight, startingArmy }])
    )
  }
}

const aBlueTownAt = ({ x, y }, id = 'town-1') =>
  aTown().withId(id).ownedBy('blue').withBuildings(['TAVERN']).at(x, y)

const aThreateningRedHero = () =>
  aHeroWithoutSkills(THREATENING_ARMY).at(RED_HERO_NEAR_THE_TOWN.x, RED_HERO_NEAR_THE_TOWN.y)

const aBlueHeroAt = ({ x, y }, id = 'hero-2') =>
  aHeroWithoutSkills(STRONG_ARMY).withId(id).ownedBy('blue').at(x, y)

const aTownsScenario = ({ heroesForHire, buildingCosts }, ...entities) =>
  aScenario()
    .withSize(60, 4)
    .withEntities(...entities)
    .withDefinitions(definitionsWithHeroesForHire(heroesForHire, { buildingCosts }))

describe('computer players hiring behavior', () => {
  test('given blue has no hero when its turn comes then it hires one who takes the pile beside the town the same day', async () => {
    const { user } = await setupApp(aHiringScenario(aPile(1, { x: 18, y: 4 })))

    await endTurnAndWaitForComputer(user)

    expectResourceNotPresent('pile-1')
  })

  test('given blue has no hero and too little gold when its turns pass then it puts off a building and hires once it has the price', async () => {
    const { user } = await setupApp(
      aHiringScenario().withDefinitions({
        ...definitionsWithDearBuildings({ buildingCosts: { TOWN_HALL: { GOLD_PILE: 1000 } } }),
        heroes: readKnightsForHire(),
        tavern: { ...definitions.tavern, cost: PRICE_BLUE_HAS_ON_ITS_SECOND_TURN }
      })
    )

    await endTurnAndWaitForComputer(user)
    const heroesAfterFirstTurn = countHeroesOnMap()
    await endTurnAndWaitForComputer(user)

    expect(heroesAfterFirstTurn).toBe(1)
    expect(countHeroesOnMap()).toBe(2)
  })

  test('given two heroes for hire when blue hires then it takes the one with the stronger army', async () => {
    const { ORRIN, VALESKA, ...others } = definitions.heroes
    const { user } = await setupApp(
      aHiringScenario().withDefinitions({
        ...definitions,
        heroes: {
          ORRIN: { ...ORRIN, startingArmy: [{ creature: 'PIKEMAN', min: 20, max: 20 }] },
          VALESKA: { ...VALESKA, startingArmy: [{ creature: 'ANGEL', min: 1, max: 1 }] },
          ...others
        }
      })
    )

    await endTurnAndWaitForComputer(user)
    await holdRightButtonOn(user, TOWN.x, TOWN.y)

    expect(screen.getByRole('tooltip').textContent).toContain('Valeska')
  })

  test("given more than five things to gather for its one hero when blue's turn comes then it hires a second", async () => {
    const { user } = await setupApp(aHiringScenario(...blueHeroes(1), ...piles(6)))

    await endTurnAndWaitForComputer(user)

    expect(countHeroesOnMap()).toBe(3)
  })

  test.each([
    ['five things to gather for its one hero', { heroes: 1, things: 5 }],
    ['three heroes and plenty to gather', { heroes: 3, things: 16 }]
  ])("given %s when blue's turn comes then it hires nobody", async (_limit, { heroes, things }) => {
    const { user } = await setupApp(aHiringScenario(...blueHeroes(heroes), ...piles(things)))

    await endTurnAndWaitForComputer(user)

    expect(countHeroesOnMap()).toBe(1 + heroes)
  })

  test("given the page reloads during blue's turn after it hired then blue has only the one new hero", async () => {
    const scenario = aHiringScenario(aPile(1, { x: 25, y: 4 }))
    const options = { eventLog: createMemoryEventLog(), movementStepDelayMs: STEP_MS }
    const beforeReload = await setupApp(scenario, options)
    await clickEndTurn(beforeReload.user)
    await waitMs(TWO_STEPS_MS)

    await setupApp(scenario, options)
    await waitMs(COMPUTER_TURN_MS)

    expect(countHeroesOnMap()).toBe(2)
  })

  describe('defending a town', () => {
    test("given a red hero who could take blue's town and a blue hero too far away to defend it when blue's turn comes then it hires a hero who stays in the town", async () => {
      const { user } = await setupApp(
        aTownsScenario(
          { heroesForHire: STRONG_ARMY },
          aThreateningRedHero(),
          aBlueTownAt(GATE),
          aBlueHeroAt(TOO_FAR_TO_GET_BACK),
          aPile(1, NEAR_THE_TOWN),
          aPile(2, { x: 39, y: 2 })
        )
      )

      await endTurnAndWaitForComputer(user)

      expectHeroAt(GATE.x, GATE.y, 'hired-hero-3')
    })

    test.each([
      ['the garrison', { garrison: GARRISON_TOO_WEAK_ALONE, buildings: ['TAVERN'] }],
      ['the creatures it can recruit there', { garrison: [], buildings: ['TAVERN', 'GUARDHOUSE'] }]
    ])("given a hero for hire who holds the town only with %s when blue's turn comes then it hires them", async (_help, {
      garrison,
      buildings
    }) => {
      const { user } = await setupApp(
        aTownsScenario(
          { heroesForHire: WEAK_ARMY },
          aThreateningRedHero(),
          aBlueTownAt(GATE).withGarrison(garrison).withBuildings(buildings),
          aBlueHeroAt(TOO_FAR_TO_GET_BACK)
        )
      )

      await endTurnAndWaitForComputer(user)

      expectHeroAt(GATE.x, GATE.y, 'hired-hero-3')
    })

    test.each([
      [
        'no hero for hire would hold it',
        { heroesForHire: WEAK_ARMY, blueHeroes: [aBlueHeroAt(TOO_FAR_TO_GET_BACK)] }
      ],
      [
        'its own hero gets back in time',
        { heroesForHire: STRONG_ARMY, blueHeroes: [aBlueHeroAt(CLOSE_ENOUGH_TO_GET_BACK)] }
      ],
      [
        'it has three heroes',
        {
          heroesForHire: STRONG_ARMY,
          blueHeroes: [
            aBlueHeroAt(TOO_FAR_TO_GET_BACK),
            aBlueHeroAt({ x: 39, y: 2 }, 'hero-3'),
            aBlueHeroAt({ x: 41, y: 2 }, 'hero-4')
          ]
        }
      ]
    ])("given %s when blue's turn comes then it hires nobody to defend its town", async (_reason, {
      heroesForHire,
      blueHeroes: ownHeroes
    }) => {
      const { user } = await setupApp(
        aTownsScenario({ heroesForHire }, aThreateningRedHero(), aBlueTownAt(GATE), ...ownHeroes)
      )

      await endTurnAndWaitForComputer(user)

      expect(countHeroesOnMap()).toBe(1 + ownHeroes.length)
    })

    test('given blue is saving its gold for a building when a red hero threatens its town then it spends it on a defender', async () => {
      const { user } = await setupApp(
        aTownsScenario(
          { heroesForHire: STRONG_ARMY, buildingCosts: { TOWN_HALL: PRICE_JUST_OUT_OF_REACH } },
          aThreateningRedHero(),
          aBlueTownAt(GATE),
          aBlueHeroAt(TOO_FAR_TO_GET_BACK)
        )
      )

      await endTurnAndWaitForComputer(user)

      expectHeroAt(GATE.x, GATE.y, 'hired-hero-3')
    })
  })

  describe('choosing the town', () => {
    test('given a town a red hero could take and one out of reach when blue has no hero then it hires in the one out of reach', async () => {
      const { user } = await setupApp(
        aTownsScenario(
          { heroesForHire: WEAK_ARMY },
          aThreateningRedHero(),
          aBlueTownAt(GATE),
          aBlueTownAt(OTHER_GATE, 'town-2')
        )
      )

      await endTurnAndWaitForComputer(user)

      expectHeroAt(OTHER_GATE.x, OTHER_GATE.y, 'hired-hero-2')
    })

    test('given two towns out of reach when blue hires then the hero comes to the one with more to gather nearby', async () => {
      const { user } = await setupApp(
        aTownsScenario(
          { heroesForHire: WEAK_ARMY },
          aHero().at(RED_HERO.x, RED_HERO.y),
          aBlueTownAt(GATE),
          aBlueTownAt(OTHER_GATE, 'town-2'),
          aPile(1, NEAR_THE_TOWN),
          aPile(2, { x: 47, y: 3 }),
          aPile(3, { x: 48, y: 3 })
        ).withRockAround(RED_HERO.x, RED_HERO.y)
      )

      await endTurnAndWaitForComputer(user)

      expectResourceNotPresent('pile-2')
    })
  })
})
